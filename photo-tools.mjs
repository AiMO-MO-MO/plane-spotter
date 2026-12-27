import exifr from 'https://cdn.jsdelivr.net/npm/exifr@7.1.3/dist/full.esm.mjs';
export async function prepare(file,inspect) {
 let metadata={};try {metadata=await exifr.parse(file)||{};}catch{}
 let blob=file;
 const load=(b)=>new Promise((resolve,reject)=>{const url=URL.createObjectURL(b),img=new Image();img.onload=()=>{URL.revokeObjectURL(url);resolve(img)};img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('Could not open this photo'))};img.src=url;});
 let img;try{img=await load(blob);}catch(error){if(/heic|heif/i.test(file.type+file.name)){const {default:convert}=await import('https://esm.sh/heic2any@0.0.4');blob=await convert({blob:file,toType:'image/jpeg',quality:.85});img=await load(Array.isArray(blob)?blob[0]:blob);}else throw error;}
 const factor=Math.min(1,1000/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.round(img.width*factor);canvas.height=Math.round(img.height*factor);canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
 let date=metadata.DateTimeOriginal||metadata.CreateDate||null;
 const offset=metadata.OffsetTimeOriginal||metadata.OffsetTimeDigitized||metadata.OffsetTime;
 if(date instanceof Date&&typeof offset==='string'&&/^[+-]\d{2}:\d{2}$/.test(offset)){
  const pad=n=>String(n).padStart(2,'0');
  date=new Date(`${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${offset}`).toISOString();
 }
 // Use the 35mm-equivalent lens only when present. Cropped screenshots
 // without a known focal length cannot support an angular-size match.
 const lens=metadata.FocalLengthIn35mmFormat??metadata.FocalLengthIn35mmFilm;
 const zoom=Number.isFinite(lens)&&lens>=14&&lens<=300?lens/28:undefined;
 return {zoom,dot:inspect?.(img),focus:detail(img),photo:canvas.toDataURL('image/jpeg',.8),date,bearing:metadata.GPSImgDirectionRef==='T'&&Number.isFinite(metadata.GPSImgDirection)?metadata.GPSImgDirection:undefined,lat:metadata.latitude,lon:metadata.longitude};
}
import {focusBox,unit,unpack,rank,smallObject,preferScene} from './vision-core.mjs?v=79ae7adc0d76';
let ready;
async function loadVision(){
 const [{CLIPVisionModelWithProjection,Tensor,env},data]=await Promise.all([
  import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1'),
  fetch('./vision-index.json?v=406f27b5d4f4').then(r=>r.json())
 ]);
 env.allowLocalModels=false;env.useBrowserCache=true;env.backends.onnx.wasm.numThreads=1;
 const model=await CLIPVisionModelWithProjection.from_pretrained('Xenova/clip-vit-base-patch32',{device:'wasm',dtype:'q8'});
 return {model,Tensor,bank:unpack(data)};
}
function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingQuality='high';
 return ctx;
}
function detail(img){
 const scale=Math.min(1,512/Math.max(img.width,img.height)),w=Math.round(scale*img.width),h=Math.round(scale*img.height);
 if(Math.min(w,h)<90)return;
 const ctx=canvas(w,h);ctx.drawImage(img,0,0,w,h);
 const box=focusBox(ctx.getImageData(0,0,w,h).data,w,h);if(!box)return;
 const side=Math.round(box.width*img.width),x=Math.min(img.width-side,Math.max(0,Math.round(img.width*box.x-side/2))),y=Math.min(img.height-side,Math.max(0,Math.round(img.height*box.y-side/2)));
 const out=canvas(Math.min(448,side),Math.min(448,side));
 out.drawImage(img,x,y,side,side,0,0,out.canvas.width,out.canvas.height);
 return {crop:out.canvas,size:box.size,isolated:box.isolated};
}
async function embed(net,img,fit){
 const ctx=canvas(224,224),s=224/(fit?Math.max(img.width,img.height):Math.min(img.width,img.height));
 const w=Math.round(img.width*s),h=Math.round(img.height*s),x=Math.floor((224-w)/2),y=Math.floor((224-h)/2);
 ctx.drawImage(img,x,y,w,h);
 const rgb=ctx.getImageData(0,0,224,224).data,arr=new Float32Array(3*224*224);
 const mean=[.48145466,.4578275,.40821073],std=[.26862954,.26130258,.27577711];
 for(let j=0;j<224;j++)for(let i=0;i<224;i++){
  const p=4*(Math.min(y+h-1,Math.max(y,j))*224+Math.min(x+w-1,Math.max(x,i)));
  for(let c=0;c<3;c++)arr[c*50176+j*224+i]=(rgb[p+c]/255-mean[c])/std[c];
 }
 const result=await net.model({pixel_values:new net.Tensor('float32',arr,[1,3,224,224])});
 return unit(result.image_embeds.data);
}
export async function match(photo,family,focus){
 const img=new Image();img.src=photo;await img.decode();
 ready??=loadVision().catch(e=>{ready=undefined;throw e;});
 const net=await ready;
 const zoom=focus||detail(img);
 // Check the patch first. Most sky photos do not need three model passes.
 let candidate;
 if(zoom){
  const vector=await embed(net,zoom.crop,false);
  candidate=smallObject(net.bank,vector,zoom.size,family);
  if(candidate.quality>.2||zoom.isolated&&zoom.size<32)return candidate;
  if(zoom.size>=32){
   const close=rank(net.bank,[vector],family);
   if(close.quality&&(!candidate.quality||candidate.type==='AIR'||candidate.type===family(close.type)))
    candidate={type:family(close.type),quality:.29};
  }
 }
 const views=[await embed(net,img,true)];
 if(Math.abs(img.width/img.height-1)>.08)views.push(await embed(net,img,false));
 const whole=rank(net.bank,views,family);
 if(whole.quality>.7||!zoom)return whole;
 if(preferScene(zoom,candidate,whole,()=>views.map(v=>rank(net.bank,[v],family)),family))return whole;
 if(whole.quality&&(!candidate.quality||candidate.type==='AIR')&&zoom.size<32&&views.length===2){
  // A small feature in the background must not mask a large aircraft.
  const both=views.map(v=>rank(net.bank,[v],family));
  if(both.every(r=>r.quality&&family(r.type)===family(whole.type)))return whole;
 }
 if(candidate.quality&&whole.quality&&candidate.type!==family(whole.type))return {type:'SKY',quality:0};
 if(candidate.quality)return candidate;
 // A distant unresolved blob in a frame of sky is not a reliable family.
 return zoom.size<32?{type:'SKY',quality:0}:whole;
}
window.PlanePhotoTools={prepare,match};
