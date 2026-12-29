export const clampZoom=(value:number)=>Number.isFinite(value)?Math.max(1,Math.min(4,value)):1;

// An overshoot cannot be cropped back out. Round down to a supported
// lens step, then let the centered digital crop cover the remainder.
export function lensStep(request:number,range?:{min:number;max:number;step?:number}){
 if(!range||!(range.min>0&&range.min<=1&&range.max>1&&Number.isFinite(range.max)))return;
 const step=range.step??.01;
 if(!(step>0&&Number.isFinite(step)))return;
 const cap=Math.min(clampZoom(request),range.max);
 const steps=Math.floor((cap-range.min)/step+1e-8);
 const value=range.min+steps*step;
 return Math.max(1,Math.min(cap,value));
}

// CSS object-fit:cover, center origin. A camera lens zoom is already in the stream.
export function frameCrop(width:number,height:number,viewWidth:number,viewHeight:number,digital:number){
 const scale=Math.max(viewWidth/width,viewHeight/height)*clampZoom(digital);
 const w=viewWidth/scale,h=viewHeight/scale;
 return {x:(width-w)/2,y:(height-h)/2,w,h};
}

export function snapshot(video:HTMLVideoElement,digital:number,inspect?:(box:ReturnType<typeof frameCrop>)=>void){
 if(!video.videoWidth||!video.videoHeight||!video.clientWidth||!video.clientHeight)return;
 const box=frameCrop(video.videoWidth,video.videoHeight,video.clientWidth,video.clientHeight,digital);
 const scale=Math.min(1,1200/Math.max(box.w,box.h));
 const canvas=document.createElement('canvas');
 canvas.width=Math.round(box.w*scale);canvas.height=Math.round(box.h*scale);
 const context=canvas.getContext('2d');
 if(!context)return;
 context.drawImage(video,box.x,box.y,box.w,box.h,0,0,canvas.width,canvas.height);
 inspect?.(box);
 for(const quality of [.9,.78,.62,.46]){
  const jpeg=canvas.toDataURL('image/jpeg',quality);
  if(jpeg.length<840000)return jpeg;
 }
 return canvas.toDataURL('image/jpeg',.35);
}
