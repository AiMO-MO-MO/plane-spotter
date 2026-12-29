// An eyedropper. Only inspect a small patch that the parent picked.
export function closestSwatch(bytes:Uint8ClampedArray,palette:string[]){
 if(!bytes.length||bytes.length%4||!palette.length)return null;
 const sample=[0,1,2].map(channel=>{
  const values=[];
  for(let i=channel;i<bytes.length;i+=4)values.push(bytes[i]);
  return values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
 });
 let best=Infinity,index=0;
 palette.forEach((hex,i)=>{
  const [dr,dg,db]=sample.map((n,j)=>n-parseInt(hex.slice(j*2+1,j*2+3),16));
  const d=2*dr**2+4*dg**2+3*db**2;
  if(d<best){index=i;best=d;}
 });
 return index;
}

export function pickColor(img:HTMLImageElement,x:number,y:number,palette:string[]){
 const rect=img.getBoundingClientRect();
 const sx=Math.floor((x-rect.left)*img.naturalWidth/rect.width);
 const sy=Math.floor((y-rect.top)*img.naturalHeight/rect.height);
 if(!(sx>=0&&sy>=0&&sx<img.naturalWidth&&sy<img.naturalHeight))return null;
 const w=Math.min(7,img.naturalWidth),h=Math.min(7,img.naturalHeight);
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');
 if(!ctx)return null;
 ctx.drawImage(img,Math.max(0,Math.min(img.naturalWidth-w,sx-3)),Math.max(0,Math.min(img.naturalHeight-h,sy-3)),w,h,0,0,w,h);
 return closestSwatch(ctx.getImageData(0,0,w,h).data,palette);
}

export function passPhoto(photo:string,include=false){
 return include?photo:'';
}
