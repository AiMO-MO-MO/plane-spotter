// The phone may resolve a plane that vanishes in the saved JPEG. Inspect a
// central patch at sensor resolution and keep only its position, never its pixels.
export type Speck={right:number;up:number;span:number;pixels:number;faint?:boolean};
export function inspectSky(source:HTMLImageElement|HTMLVideoElement,box?:{x:number;y:number;w:number;h:number},
 observe?:(data:Uint8ClampedArray,w:number,h:number,side:number,dot?:Speck)=>void){
 const {x,y,w,h}=box??{x:0,y:0,w:source.width,h:source.height};
 const width=Math.min(1550,Math.round(w*.52)),height=Math.min(1550,Math.round(h*.52));
 if(Math.min(width,height)<96)return;
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 if(!ctx)return;
 try{
  // Align to sensor pixels. Interpolating a half-pixel crop can turn a
  // four-pixel silhouette into a five-pixel one and skew its estimated size.
  const left=Math.round(x+(w-width)/2),top=Math.round(y+(h-height)/2);
  ctx.drawImage(source,left,top,width,height,0,0,width,height);
  const pixels=ctx.getImageData(0,0,width,height).data;
  const dot=inspectPatch(ctx,pixels,width,height,Math.max(w,h));
  try{observe?.(pixels,width,height,Math.max(w,h),dot);}catch{/* Optional motion analysis. */}
  return dot;
 }catch{return;}finally{canvas.width=canvas.height=0;}
}

// Reuse the field camera's existing sensor read for both passes.
export function inspectPatch(ctx:CanvasRenderingContext2D,pixels:Uint8ClampedArray,width:number,height:number,longSide:number){
  if(Math.min(width,height)<96)return;
  const candidate=skyObject(pixels,width,height,longSide);
  if(candidate)return candidate;
  // A low approach often puts trees or roofs along the bottom. Only retry
  // the aiming ring if there's a substantial foreground edge below it.
  let foreground=0;
  for(let x=0;x<width;x++){
   const i=((height-2)*width+x)*4;
   if(pixels[i+2]<100||pixels[i+2]<pixels[i+1]-8)foreground++;
  }
  if(foreground<width*.2)return;
  const cw=Math.round(width*.6),ch=Math.round(height*.6);
  if(Math.min(cw,ch)<96)return;
  const inner=ctx.getImageData(Math.floor((width-cw)/2),Math.floor((height-ch)/2),cw,ch);
  const centered=skyObject(inner.data,cw,ch,longSide);
  if(centered&&!centered.faint&&Math.hypot(centered.right,centered.up)<.08)return centered;
}

export function skyObject(data:Uint8ClampedArray,w:number,h:number,longSide:number):Speck|undefined{
 const light=new Uint8Array(w*h);
 let sky=0;
 for(let i=0;i<light.length;i++){
  const j=i*4,r=data[j],g=data[j+1],b=data[j+2];
  light[i]=(r+2*g+b)>>2;
  if(b>100&&b>=g-8&&g>=r-14)sky++;
 }
 if(sky<w*h*.76)return;
 // A small target has contrast on opposite sides, unlike the edge of a roof.
 const r=Math.max(6,Math.round(longSide*.006)),dy=r*w;
 let rejectedSeed=0,rejectedPeak=0;
 let discarded=0,fx=w,fy=h,gx=0,gy=0;
 let seed=0,x0=w,y0=h,x1=0,y1=0,hits=0,peak=0;
 const limit=Math.max(14,longSide*.035);
 for(let y=r;y<h-r;y++)for(let x=r;x<w-r;x++){
  const i=y*w+x,l=light[i-r],a=light[i-dy],b=light[i+dy],u=light[i+r];
  const v=light[i],diff=Math.max(Math.min(l,u)-v,v-Math.max(l,u),Math.min(a,b)-v,v-Math.max(a,b));
  // Keep weak evidence only until the first distinct silhouette.
  // That way haze and sensor noise cannot enlarge a strong target.
  if(diff>=25){
   // A lone noisy pixel can spread over several neighbours after JPEG.
   // A 3x3 patch should average ~17 levels of local contrast with
   // substantial support beyond its centre. Stop on heavy clutter.
   const background=(light[i-5]+light[i+5]+light[i-w*5]+light[i+w*5])/4;
   let energy=0;
   for(let k=-w;k<=w;k+=w)energy+=3*background-light[i+k-1]-light[i+k]-light[i+k+1];
   if(Math.abs(energy)<150||Math.abs(energy)<Math.abs(background-v)*1.7){
    if(diff>rejectedPeak){rejectedPeak=diff;rejectedSeed=i;}
    discarded++;
    fx=Math.min(fx,x);fy=Math.min(fy,y);gx=Math.max(gx,x);gy=Math.max(gy,y);
    continue;
   }
  }
  if(diff<5||diff<25&&peak>=25)continue;
  if(diff>=25&&peak<25){x0=w;y0=h;x1=y1=hits=0;}
  if(diff>peak){peak=diff;seed=i;}
  hits++;
  x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
  // Multiple objects, clutter, or a large subject belong to the normal matcher.
  if(discarded>96&&peak>=25&&(gx-fx>limit||gy-fy>limit))return;
  if(peak>=25&&(x1-x0>limit||y1-y0>limit))return;
 }

 // JPEG can leave a short line on an otherwise smooth background.
 // Keep it only as a faint candidate with support beside its peak.
 const compressed=peak<25&&discarded>0;
 if(compressed){
  if(gx-fx>6||gy-fy>6)return;
  seed=rejectedSeed;peak=rejectedPeak;hits=discarded;
  x0=fx;y0=fy;x1=gx;y1=gy;
 }
 const lowContrast=peak<25;
 // If only soft edges were discarded, preserve the original extent.
 const filtered=discarded>0&&(fx<x0-3||fy<y0-3||gx>x1+3||gy>y1+3);
 const scattered=filtered&&(Math.max(x1-x0,y1-y0)<12||Math.max(x1,gx)-Math.min(x0,fx)>limit||Math.max(y1,gy)-Math.min(y0,fy)>limit);
 if(scattered&&discarded>96)return;
 if(discarded&&!scattered){
  x0=Math.min(x0,fx);y0=Math.min(y0,fy);x1=Math.max(x1,gx);y1=Math.max(y1,gy);
 }
 if(!hits)return;
 if(lowContrast&&(x1-x0>=10||y1-y0>=10))return peak>=10?softDot(light,w,h,longSide,r):undefined;
 const strong=peak>=27&&hits>=2;
 if(x0<r*2||y0<r*2||x1>=w-2*r||y1>=h-2*r)return;
 // Recover softer edges around the seed.
 const left=x0-3,right=x1+3,top=y0-3,bottom=y1+3;
 // For a hazy subject, require a quiet surrounding ring and a single
 // polarity. A broad shift in brightness can otherwise imitate a shadow.
 const ring=[-dy,dy,-r,r,-dy-r,-dy+r,dy-r,dy+r].map(k=>light[seed+k]);
 const background=ring.reduce((a,b)=>a+b,0)/ring.length;
 const sign=Math.sign(background-light[seed]);
 const tone=(i:number)=>sign*(background-light[i]);
 const quiet=Math.max(...ring)-Math.min(...ring)<=1;
 const floor=lowContrast?Math.max(3,Math.ceil(peak*(quiet ? .25 : .4))):17;
 if(lowContrast&&(Math.max(...ring)-Math.min(...ring)>4||tone(seed)<peak*.8))return;
 const rows=new Uint8Array(bottom-top+1),cols=new Uint8Array(right-left+1);
 hits=0;
 for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
  const i=y*w+x,l=light[i-r],a=light[i-dy],b=light[i+dy],u=light[i+r],v=light[i];
  if(Math.max(Math.min(l,u)-v,v-Math.max(l,u),Math.min(a,b)-v,v-Math.max(a,b))<floor)continue;
  if(lowContrast&&tone(i)<floor-1){
   // Ignore faint ringing around a JPEG edge, reject opposite features.
   if(!quiet||tone(i)<-peak*.45)return;
   continue;
  }
  rows[y-top]=cols[x-left]=1;
  hits++;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
 }
 // Allow gaps in a strong silhouette, but never between faint specks.
 const maxStep=lowContrast?1:Math.max(4,longSide*.0025);
 function split(axis:Uint8Array){
  let last=-1;
  for(let i=0;i<axis.length;i++)if(axis[i]){
   if(last>=0&&i-last>maxStep)return true;
   last=i;
  }
  return false;
 }
 if(split(rows)||split(cols))return;
 const width=x1-x0+1,height=y1-y0+1,span=Math.max(width,height);
 // A phone preview can shrink a plane to a 2x2 cluster. Require adjacent
 // pixels of matching contrast against clear sky, never a lone noisy pixel.
 const neighbour=Math.max(tone(seed+1),tone(seed-1),tone(seed+w),tone(seed-w));
 // A lone saturated pixel can bleed into a few much weaker neighbours.
 if(span<=3&&neighbour<tone(seed)*.65)return;
 if((scattered||lowContrast)&&span<=3&&peak>=15&&neighbour<tone(seed)*.74)return;
 // A thin fuselage can fail the square neighbourhood test. Require
 // continuous support along both axes to distinguish it from hot pixels.
 if(compressed&&quiet&&span>=4&&span<=10&&span>=1.5*Math.min(width,height)&&
    hits>=span+2&&rows.reduce((n,v)=>n+v,0)===height&&cols.reduce((n,v)=>n+v,0)===width)
  return {right:(x0+x1+1-w)/(2*longSide),up:(h-y0-y1-1)/(2*longSide),span:span/longSide,pixels:hits,faint:true};
 if(compressed&&(!quiet||span>6||neighbour<tone(seed)*.72))return softDot(light,w,h,longSide,r);
 if(lowContrast){
  // A few pixels cannot establish a model from size. Only pass a dense
  // patch with a solid 2x2 core to the stricter two-axis sightline check.
  if(span>10||hits<Math.max(quiet&&peak>=10?4:6,width*height*.5))return;
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const i=y*w+x;
   if(Math.min(tone(i),tone(i+1),tone(i+w),tone(i+w+1))>=floor)
    return {right:(x0+x1+1-w)/(2*longSide),up:(h-y0-y1-1)/(2*longSide),span:span/longSide,pixels:hits,faint:true};
  }
  return;
 }
 if(compressed||!strong||hits<5||span<4||Math.min(width,height)<2){
  if(span>8)return;
  if(Math.max(...ring)-Math.min(...ring)>24)return;
  if(tone(seed)<23)return;
  let support=0,contrast=0;
  for(const k of [-w-1,-w,-w+1,-1,1,w-1,w,w+1]){
   const delta=tone(seed+k);
   if(delta>=13){support++;contrast+=delta;}
  }
  if(support<2||contrast<35)return;
  return {right:(seed%w+.5-w/2)/longSide,up:(h/2-Math.floor(seed/w)-.5)/longSide,
   span:Math.max(2,span)/longSide,pixels:support+1,faint:true};
 }
 if(hits<width*height*.065||scattered&&(span>16||hits<width*height*.25))return;
 return {right:(x0+x1+1-w)/(2*longSide),up:(h-y0-y1-1)/(2*longSide),span:span/longSide,pixels:hits,...(scattered?{faint:true}:{})};
}

// In a noisy preview, scattered faint pixels can hide a single coherent dot.
// Look for one small island of contrast surrounded by locally even sky.
function softDot(light:Uint8Array,w:number,h:number,longSide:number,r:number):Speck|undefined{
 let x0=w,x1=0,y0=h,y1=0,peak=0,hits=0,sign=0,seed=0,localSky=0,top=0;
 const dy=w*r;
 for(let y=r;y<h-r;y++)for(let x=r;x<w-r;x++){
  const i=y*w+x,v=light[i];
  if(Math.abs(4*v-light[i-r]-light[i+r]-light[i-dy]-light[i+dy])<32)continue;
  let lo=255,hi=0,total=0;
  for(let yy=-dy;yy<=dy;yy+=dy)for(let xx=-r;xx<=r;xx+=r){
   if(!xx&&!yy)continue;
   const level=light[i+yy+xx];
   lo=Math.min(lo,level);hi=Math.max(hi,level);total+=level;
  }
  if(hi-lo>11)continue;
  const bg=total/8;
  const polarity=Math.sign(bg-v);
  let sum=0;
  for(let j=-w;j<=w;j+=w)sum+=3*bg-light[i+j-1]-light[i+j]-light[i+j+1];
  if(sum*polarity<49||Math.abs(bg-v)<8)continue;
  if(sign&&sign!==polarity)return;
  sign=polarity;
  x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
  if(x1-x0>=10||y1-y0>=10)return;
  if(Math.abs(bg-v)>top){top=Math.abs(bg-v);seed=i;localSky=bg;}
  if(Math.abs(sum)>peak){peak=Math.abs(sum);}
  hits++;
 }
 const span=Math.max(x1-x0,y1-y0)+1;
 const tone=(k:number)=>sign*(localSky-light[seed+k]);
 if(span===4&&Math.max(tone(-1),tone(1),tone(-w),tone(w))<top*.65)return;
 if(span<=3){
  if(hits<4||peak<65||top<12)return;
  // A single blurred sensor impulse typically falls away on all sides.
  // Require a second near-peak pixel and an off-centre shoulder.
  if(![-1,1,-w,w].some(k=>tone(k)>=top*.8&&tone(k)-tone(-k)>=top*.35))return;
 }else if(peak<100||hits<6)return;
 if(x1===x0||y1===y0||hits<(x1-x0+1)*(y1-y0+1)*.3)return;
 return {right:(x0+x1+1-w)/(2*longSide),up:(h-y0-y1-1)/(2*longSide),span:span/longSide,pixels:hits,faint:true};
}
