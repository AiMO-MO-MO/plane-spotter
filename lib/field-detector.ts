import type {Speck} from './distant';
// Angular-size limited fallback. Look only where a clear sky extends above the object.
function silhouette(rgb:Uint8ClampedArray,w:number,h:number,longSide:number):Speck|null{
 const large=longSide>=720;
 const stride=rgb.length===w*h*4?4:3;
 if(w<16||h<32)return null;
 let clear=0,blocks=0;
 const depth=large?24:10;
 for(let x=0;x+10<=w;x+=10){
  let lo=255,hi=0,blue=0;
  for(let y=0;y<depth;y+=2)for(let j=(y*w+x)*stride;j<(y*w+x+10)*stride;j+=stride){
   const v=(rgb[j]+2*rgb[j+1]+rgb[j+2])>>2;
   if(v<lo)lo=v;if(v>hi)hi=v;blue+=rgb[j+2];
  }
  if(hi-lo<=11&&blue>=depth*5*150)clear++;
  blocks++;
 }
 if(clear<blocks*.78)return null;
 const bg=new Float32Array(w),mask=new Uint8Array(w*h);
 for(let x=0;x<w;x++)bg[x]=(rgb[x*stride]+rgb[x*stride+1]*2+rgb[x*stride+2])*.25;
 let end=0,poorRows=0,marked=0;
 const threshold=large?13:8;
 for(let y=1;y<h&&poorRows<4;y++){
  let n=0;
  for(let i=y*w,x=0;x<w;x++,i++){
   const j=i*stride,d=bg[x]-((rgb[j]+2*rgb[j+1]+rgb[j+2])>>2);
   if(d>-threshold&&d<threshold)bg[x]-=.15*d;
   else{mask[i]=d>0?Math.min(127,d):128+Math.min(127,-d);n++;}
  }
  marked+=n;
  if(n>w*.7)poorRows++;else poorRows=0;
  end=(y+1)*w;
 }
 if(marked<3||marked>0.3*w*h)return null;
 // In a cluttered horizon, leave separate edges separate. On cleaner
 // backgrounds allow one-pixel gaps between a rotor and its body.
 const compact=large&&end<w*h&&marked>end*.04;
 const queue=new Int32Array(marked),offsets=[-w-1,-w,-w+1,-1,1,w-1,w,w+1,-2*w,2*w,-2,2];
 let found=null;
 for(let start=w;start<end;start++){
  if(!mask[start])continue;
  let l=w,t=h,r=0,b=0,n=1,dark=0,bright=0,peak=0,energy=0,sx=0,sy=0;
  queue[0]=start;const first=mask[start];mask[start]=0;
  for(let k=0;k<n;k++){
   const i=queue[k],x=i%w,y=(i/w)|0;
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
   for(let a=0;a<(compact?8:12);a++){
    const j=i+offsets[a],d=mask[j];
    if(!d)continue;
    if(d<128){sx+=(j%w)*d;sy+=Math.floor(j/w)*d;dark++;peak=Math.max(peak,d);energy+=d;}else bright++;
    queue[n++]=j;mask[j]=0;
   }
  }
  if(first<128){sx+=(start%w)*first;sy+=Math.floor(start/w)*first;dark++;peak=Math.max(peak,first);energy+=first;}else bright++;
  const width=r-l+1,height=b-t+1,span=Math.max(width,height);
  if(l<3||t<6||r>w-4||b*w>=end-2*w||width<(large?3:2)||height<2||span>longSide*.09||
     width<height*.42||height<width*.10||dark<(large?6:3)||peak<(large?38:18)||energy<60||n<width*height*.13||dark<bright*.55)continue;
  if(large&&width<9&&(peak<40||marked>end*.04)||width*height<=6&&Math.min(l,w-1-r)<w*.08)continue;
  let lo=255,hi=0,sky=true;
  for(let y=t-6;y<=b+1;y++)for(let x=l-1;x<=r+1;x+=y<t||y===b+1?1:width+1){
   const j=(y*w+x)*stride,R=rgb[j],G=rgb[j+1],B=rgb[j+2],Y=(R+2*G+B)>>2;
   if(B<135||B<G-6||G<R-8)sky=false;
   lo=Math.min(lo,Y);hi=Math.max(hi,Y);
  }
  if(!sky||hi-lo>24){
   if(!large||width<10||bright<5||width<height*1.25)continue;
   let ok=0;
   for(let x=l;x<=r;x++){
    const j=((t-5)*w+x)*stride;
    if(rgb[j+2]>160&&rgb[j+2]>=rgb[j+1]&&rgb[j+1]>=rgb[j])ok++;
   }
   if(ok<.95*width)continue;
  }
  if(width<(large?9:4)||height>width){
   if(l<4||t<6||r>w-5||b+4>=h)continue;
   let min=255,max=0;
   for(let y=t-4;y<=b+4;y++)for(let x=l-4;x<=r+4;x+=y<=t-3||y>=b+3?1:width+7){
    const j=(y*w+x)*stride,v=(rgb[j]+2*rgb[j+1]+rgb[j+2])>>2;
    min=Math.min(v,min);max=Math.max(v,max);
   }
   if(max-min>(large?20:12)||large&&width<9&&Math.min(l,w-1-r)<.08*w)continue;
  }
  if(found)return null;
  // A bounding box may stay put for several frames. The weighted center
  // can still move a fraction of a pixel inside it.
  const blend=span<=10 ? .7 : .3;
  const u=(l+r)/2,v=(t+b)/2;
  found={right:(u+blend*(sx/energy-u)+.5-w/2)/longSide,up:(h/2-v-blend*(sy/energy-v)-.5)/longSide,span:span/longSide,pixels:n,faint:true};
 }
 return found;
}

// Recover compact, low-contrast objects against a smooth local background.
// Compare opposite edges so a horizon or a gradient cannot supply a dot.
function localDot(data:Uint8ClampedArray,w:number,h:number,side:number):Speck|null{
 if(w<32||h<32||side<100||side>512||data.length!==w*h*4)return null;
 const lum=new Uint8Array(w*h);
 let sky=0;
 for(let p=0,j=0;p<lum.length;p++,j+=4){
  lum[p]=(data[j]+2*data[j+1]+data[j+2])>>2;
  if(data[j+2]>=110&&data[j+2]>=data[j+1]-8&&data[j+1]>=data[j]-10)sky++;
 }
 if(sky<lum.length*.75)return null;
 const r=Math.min(14,Math.max(5,Math.round(side*.017))),rw=r*w;
 let peak=0,center=-1,count=0;
 const contrast=10;
 for(let y=r;y<h-r;y++)for(let x=r;x<w-r;x++){
  const i=x+y*w,v=lum[i],a=lum[i-r],b=lum[i+r];
  if(Math.min(a,b)-v<contrast)continue;
  const c=lum[i-rw],d=lum[i+rw];
  const lo=Math.min(a,b,c,d);
  if(lo-v<contrast||Math.max(a,b,c,d)-lo>18)continue;
  if(++count>r*r*3)return null;
  if(center>=0&&Math.hypot(x-center%w,y-Math.floor(center/w))>r*1.7)return null;
  if(lo-v>peak){peak=lo-v;center=i;}
 }
 if(center<0||count<2)return null;
 const x=center%w,y=Math.floor(center/w);
 let low=255,high=0,sum=0;
 for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u+=Math.abs(v)===r?1:2*r){
  const i=center+u+v*w,b=lum[i];
  if(data[i*4+2]<105)return null;
  low=Math.min(low,b);high=Math.max(high,b);sum+=b;
 }
 if(high-low>Math.min(22,peak*.7))return null;
 let energy=0,sx=0,sy=0,l=r,t=r,right=-r,bottom=-r,n=0;
 const cutoff=Math.max(contrast*.65,peak*.27,high-low);
 for(let v=1-r;v<r;v++)for(let u=1-r;u<r;u++){
  const weight=sum/(8*r)-lum[center+u+v*w];
  if(weight<cutoff)continue;
  sx+=weight*u;sy+=weight*v;energy+=weight;n++;
  l=Math.min(l,u);right=Math.max(right,u);t=Math.min(t,v);bottom=Math.max(bottom,v);
 }
 const width=right-l+1,height=bottom-t+1,span=Math.max(width,height);
 if(n<3||energy<42||energy<peak*1.85||width<2||height<2||height>width*1.5||
    span>side*.04||n<width*height*.28)return null;
 return {right:(x+.5+sx/energy-w/2)/side,up:(h/2-y-.5-sy/energy)/side,span:span/side,pixels:n,faint:true};
}

export type FieldDot=Speck & {reflection?:boolean;isolated?:boolean};

// Distant shadows and sunlit wings can both disappear against a hazy
// sky. Compare a compact patch with its own ring, in either polarity.
// A position here is usable only across a burst with matching radar motion.
export function hazeCore(gray:Uint8Array,w:number,h:number,side:number,anchor:Speck):FieldDot|undefined{
 if(side<1000||w<100||h<100||gray.length!==w*h)return;
 // Only search near a previously detected dot. Never initiate a track.
 const r=10,rw=r*w,cx=Math.round(w/2+anchor.right*side),cy=Math.round(h/2-anchor.up*side);
 const extent=Math.min(Math.floor(side*.04),cx-r-1,cy-r-1,w-cx-r-1,h-cy-r-1);
 let best=0,rival=0,index=0,bg=0,sign=1,trials=0;
 // Check every 2x2 block so the result does not depend on pixel parity.
 for(let y=cy-extent;y<cy+extent;y++)for(let x=cx-extent;x<cx+extent;x++){
  const i=y*w+x;
  const center=(gray[i]+gray[i+1]+gray[i+w]+gray[i+w+1])*.25;
  const a=gray[i-r],b=gray[i+r],c=gray[i-rw],d=gray[i+rw];
  if(!(Math.min(a,b,c,d)-center>=12||center-Math.max(a,b,c,d)>=12))continue;
  if(++trials>1800)return;
  let total=0,square=0;
  for(let j=-r;j<r;j+=2){
   const u=gray[i-rw+j],v=gray[i+rw+j],s=gray[i-r+w*j],t=gray[i+r+w*j];
   total+=u+v+s+t;square+=u*u+v*v+s*s+t*t;
  }
  const mean=total/40,noise=Math.sqrt(Math.max(0,square/40-mean*mean));
  if(mean<75||mean>245||noise>9)continue;
  const score=Math.abs(mean-center)/(2+noise);
  if(score<4.2)continue;
  const apart=index&&(Math.abs(index%w-x)>r||Math.abs(Math.floor(index/w)-y)>r);
  if(score>best){
   if(apart)rival=Math.max(best,rival);
   best=score;index=i;bg=mean;sign=Math.sign(mean-center);
  }else if(apart)rival=Math.max(score,rival);
 }
 if(!index||rival>best*.72)return;
 const peak=sign*(bg-(gray[index]+gray[index+1]+gray[index+w]+gray[index+w+1])*.25);
 if(peak<18)return;
 let n=0,sx=0,sy=0,total=0,l=r,t=r,right=-r,bottom=-r;
 const cutoff=Math.max(10,peak*.45);
 for(let y=1-r;y<r;y++)for(let x=1-r;x<r;x++){
  const k=index+y*w+x,v=sign*(bg-gray[k]);
  if(v<cutoff)continue;
  const neighbor=sign>0?Math.min(gray[k-1],gray[k+1],gray[k-w],gray[k+w]):Math.max(gray[k-1],gray[k+1],gray[k-w],gray[k+w]);
  if(sign*(bg-neighbor)<cutoff)continue;
  l=Math.min(l,x);right=Math.max(right,x);t=Math.min(t,y);bottom=Math.max(bottom,y);
  sx+=x*v;sy+=y*v;total+=v;n++;
 }
 const width=right-l+1,height=bottom-t+1,span=Math.max(width,height);
 if(n<4||n>100||width<2||height<2||span>15||width*height>n*3||total<85)return;
 return {right:(index%w+.5+sx/total-w/2)/side,up:(h/2-Math.floor(index/w)-.5-sy/total)/side,
  pixels:n,span:span/side,faint:true,isolated:true};
}
export function candidate(rgb:Uint8ClampedArray,w:number,h:number,longSide:number):FieldDot|null{
 return silhouette(rgb,w,h,longSide)??localDot(rgb,w,h,longSide)??reflectedDot(rgb,w,h,longSide)??cloudDot(rgb,w,h,longSide);
}

// Measure a small white or shaded target against the sky on opposite
// sides. Red is especially useful for distinguishing white from blue.
export function reflectedDot(data:Uint8ClampedArray,w:number,h:number,side:number){
 if(w<32||h<32||data.length!==w*h*4)return null;
 const r=Math.max(6,Math.min(32,Math.ceil(side*.04))),rw=r*w;
 if(w<=2*r||h<=2*r)return null;
 const l=new Uint8Array(w*h);
 let sky=0;
 for(let i=0,j=0;i<l.length;i++,j+=4){
  l[i]=(data[j]*2+data[j+1]+data[j+2])>>2;
  if(data[j+2]>=108&&data[j+2]>=data[j+1]-5&&data[j+1]>=data[j]-7)sky++;
 }
 if(sky<l.length*.88)return null;
 let center=-1,peak=0,other=0;
 const min=side<400?6:11;
 for(let y=r;y<h-r;y++)for(let i=y*w+r;i<(y+1)*w-r;i++){
  const v=l[i],a=l[i-r],b=l[i+r];
  if(Math.abs(v*2-a-b)<2*min)continue;
  const c=l[i-rw],d=l[i+rw];
  const hi=Math.max(a,b,c,d),lo=Math.min(a,b,c,d);
  if(hi-lo>16)continue;
  const diff=Math.abs(v-(a+b+c+d)*.25)-.4*(hi-lo);
  if(diff<min)continue;
  const bg=(a+b+c+d)*.25;
  if(v<bg&&diff>32)continue;
  if(center>=0&&(Math.abs(i%w-center%w)>r||Math.abs(i-center)>rw)){
   other=Math.max(other,Math.min(diff,peak));
  }
  if(diff>peak){peak=diff;center=i;}
 }
 if(center<0||other>peak*.5)return null;
 const x=center%w,y=Math.floor(center/w);
 // Fit the gradient on the surrounding sky, ignoring the object itself.
 let L=0,R=0,T=0,B=0;
 for(let j=-r;j<=r;j++){
  L+=l[center+j*w-r];R+=l[center+j*w+r];T+=l[center-rw+j];B+=l[center+rw+j];
 }
 const diameter=2*r+1;
 const mean=(L+R+T+B)/(4*diameter),dx=(R-L)/(2*r*diameter),dy=(B-T)/(2*r*diameter);
 let noise=0;
 for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u+=Math.abs(v)===r?1:2*r){
  const i=center+u+v*w;
  if(data[i*4+2]<105||data[i*4+2]<data[i*4]-7)return null;
  noise+=(l[i]-mean-dx*u-dy*v)**2;
 }
 noise=Math.sqrt(noise/(8*r));
 if(noise>6||peak<noise*3.3)return null;
 // Collect glints and the shaded pixels right next to them. Reject
 // scattered noise, single hot pixels and shapes without bright support.
 const cutoff=Math.max(3,peak*.16,noise*2.4);
 let bright=0,sx=0,sy=0,n=0,left=r,top=r,right=-r,bottom=-r,energy=0;
 for(let v=1-r;v<r;v++)for(let u=1-r;u<r;u++){
  const t=Math.abs(l[center+u+v*w]-mean-dx*u-dy*v);
  if(t<cutoff)continue;
  if(Math.abs(u)+Math.abs(v)>2){
   let neighbors=0;
   const index=center+u+v*w,local=mean+dx*u+dy*v;
   for(let a=-w;a<=w;a+=w)for(let b=-1;b<=1;b++)if(Math.abs(l[index+a+b]-local)>=cutoff)neighbors++;
   if(neighbors<4)continue;
  }
  if(l[center+u+v*w]>mean+dx*u+dy*v)bright+=t;
  sx+=t*u;sy+=t*v;energy+=t;n++;
  left=Math.min(left,u);right=Math.max(right,u);top=Math.min(top,v);bottom=Math.max(bottom,v);
 }
 const width=right-left+1,height=bottom-top+1,span=Math.max(width,height);
 if(bright<energy*.35||n<3||energy<20||energy<peak*1.6||width<2||width<height*.65||
    span>side*.04||n<width*height*.2)return null;
 return {right:(x+.5+sx/energy-w/2)/side,up:(h/2-y-.5-sy/energy)/side,span:span/side,pixels:n,faint:true,reflection:true};
}

// A cloud may fill the whole frame. Look for a small, enclosed dark
// shape with clear air immediately around it, well inside the aiming ring.
// Only the multi-frame detector can use this result.
export function cloudDot(data:Uint8ClampedArray,w:number,h:number,side:number):Speck|null{
 if(w<96||h<96||data.length!==w*h*4)return null;
 const r=Math.min(Math.floor(Math.min(w,h)*.46),Math.round(side*.13));
 const cx=w>>1,cy=h>>1;
 const light=(i:number)=>(data[4*i]+2*data[4*i+1]+data[4*i+2])>>2;
 let sky=0,total=0,marked=0;
 const mask=new Uint8Array(4*r*r);
 for(let y=cy-r;y<cy+r;y++)for(let x=cx-r;x<cx+r;x++){
  const i=y*w+x,v=light(i);
  if(v>=76&&data[i*4+2]>=data[i*4+1]-10)sky++;
  total+=v;
 }
 if(sky<mask.length*.90)return null;
 const limit=Math.min(side>=720?105:72,total/mask.length-(side>=720?40:38));
 for(let y=0;y<2*r;y++)for(let x=0;x<2*r;x++){
  if(light((y+cy-r)*w+x+cx-r)<limit){mask[y*2*r+x]=1;marked++;}
 }
 if(marked<8||marked>mask.length*.07)return null;
 const queue=new Int32Array(marked),stride=2*r;
 let result=null;
 const moves=[-stride-1,-stride,-stride+1,-1,1,stride-1,stride,stride+1];
 for(let start=0;start<mask.length;start++){
  if(mask[start]!==1)continue;
  let left=stride,right=0,top=stride,bottom=0,n=1;
  queue[0]=start;mask[start]=0;
  for(let j=0;j<n;j++){
   const p=queue[j],x=p%stride,y=Math.floor(p/stride);
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
   for(const a of moves){
    const next=p+a;
    if(mask[next]===1&&Math.abs(next%stride-x)<=1){queue[n++]=next;mask[next]=0;}
   }
  }
  const width=right-left+1,height=bottom-top+1,span=Math.max(width,height);
  if(n<8||span<4||span>side*.04||height<2||width<height*.75||n<width*height*.1||
    left<4||top<4||right>=stride-4||bottom>=stride-4)continue;
  const x0=left+cx-r,y0=top+cy-r;
  let lo=255,hi=0;
  for(let y=-3;y<=height+2;y++)for(let x=-3;x<=width+2;x+=y===-3||y===height+2?1:width+5){
   const v=light((y0+y)*w+x0+x);
   lo=Math.min(lo,v);hi=Math.max(hi,v);
  }
  if(lo<limit+10||hi-lo>52)continue;
  if(result)return null;
  result={right:(x0+width/2-w/2)/side,up:(h/2-y0-height/2)/side,span:span/side,pixels:n,faint:true};
 }
 return result;
}

// Last resort for a small silhouette above a cluttered horizon. Compare
// a compact core with its own surroundings, not the whole frame. This is
// a burst measurement only. There is no single-frame path to a card.
export function isolatedCore(gray:Uint8Array,w:number,h:number,side:number):FieldDot|undefined{
 if(side<360||w<96||h<96||gray.length!==w*h)return;
 const r=Math.min(16,Math.max(7,Math.round(side*.009)));
 const rw=r*w,limit=Math.min(side*.19,Math.min(w,h)/2-2*r-1);
 const cx=w>>1,cy=h>>1,extent=Math.floor(limit);
 let best=0,score=0,other=0,trials=0,background=0,noiseAtBest=0;
 for(let y=cy-extent;y<cy+extent;y++)for(let x=cx-extent;x<cx+extent;x++){
  const i=y*w+x,v=gray[i];
  const low=Math.min(gray[i-r],gray[i+r],gray[i-rw],gray[i+rw]);
  if(low-v<23||low<77)continue;
  const avg=(4*v+gray[i-1]+gray[i+1]+gray[i-w]+gray[i+w])/8;
  if(low-avg<18)continue;
  if(++trials>7200)return;
  let sum=0,sq=0;
  for(let j=-r;j<r;j+=2){
   const a=gray[i+j-rw],b=gray[i+j+rw],c=gray[i-r+j*w],d=gray[i+r+j*w];
   sum+=a+b+c+d;sq+=a*a+b*b+c*c+d*d;
  }
  const bg=sum/(4*r),noise=Math.sqrt(Math.max(0,sq/(4*r)-bg*bg));
  if(noise>10||bg-avg<Math.max(22,noise*5))continue;
  // Reject a compact piece of a much larger edge (roof, ridge, tree).
  let ceiling=0;
  for(let k=-2;k<=2;k++){
   const above=i-2*rw+k*r;
   if(above>=0&&above<gray.length&&Math.abs(gray[above]-bg)<18)ceiling++;
  }
  if(ceiling<3)continue;
  let busy=0;
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
   const j=i+a*rw+b*r;
   if(j>=0&&j<gray.length&&(a||b)&&Math.abs(gray[j]-bg)>18)busy++;
  }
  if(busy>5)continue;
  const strength=(bg-avg)/(4+noise);
  const separate=best&&(Math.abs(best%w-x)>r||Math.abs(Math.floor(best/w)-y)>r);
  if(strength>score){
   if(separate)other=score;
   score=strength;best=i;background=bg;noiseAtBest=noise;
  }else if(separate)other=Math.max(other,strength);
 }
 const contrast=background-gray[best],faint=contrast<60;
 if(!best||contrast<30||score<4.5||other>score*.92)return;
 // A small faded silhouette needs a smooth, bright surround and a
 // clear lead over other specks. This remains a burst measurement only.
 if(faint&&(noiseAtBest>3||other>score*.5||background<115))return;
 const cutoff=Math.max(faint?10:18,contrast*.26);
 let l=r,t=r,right=-r,bottom=-r,n=0,sx=0,sy=0,total=0;
 for(let y=1-r;y<r;y++)for(let x=1-r;x<r;x++){
  const v=background-gray[best+x+y*w];
  if(v<cutoff)continue;
  const k=best+x+y*w;
  if(background-Math.min(gray[k-1],gray[k+1],gray[k-w],gray[k+w])<cutoff*.75)continue;
  l=Math.min(l,x);right=Math.max(right,x);t=Math.min(t,y);bottom=Math.max(bottom,y);
  sx+=v*x;sy+=v*y;total+=v;n++;
 }
 const width=right-l+1,height=bottom-t+1,span=Math.max(width,height);
 if(faint&&(n<5||span>8||total<86||n<width*height*.4))return;
 if(background>242||n<=2*r&&score<5||n>r*r||n<3||n<width*height*.14||height<2||width<2||span>side*.04||span>=2*r-2)return;
 return {right:(best%w+.5+sx/total-w/2)/side,up:(h/2-Math.floor(best/w)-.5-sy/total)/side,
  pixels:n,span:span/side,faint:true,isolated:true};
}
