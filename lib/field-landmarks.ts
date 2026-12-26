// Background-only inter-frame translation. Coordinates are in pixels relative to
// the image centre. Fit a small rotation/zoom as well as the two translations,
// since ground texture is frequently concentrated near one edge of the patch.
type Vote={x:number;y:number;dx:number;dy:number};
export function shift(a:Uint8Array,b:Uint8Array,w:number,h:number):{dx:number;dy:number}|undefined {
 if(w<96||h<96||a.length!==w*h||b.length!==w*h)return;
 const r=Math.min(36,Math.max(10,2*Math.floor(w*.020))),tiny=Math.min(w,h)<160;
 const m=r+9, votes:Vote[]=[];
 let textured=0;
 // Track one two-axis corner per cell. One dot near a grid boundary cannot
 // move the camera estimate because consensus also requires wide separation.
 const cols=tiny?6:8,rows=tiny?4:5;
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  if(Math.abs(col+.5-cols/2)<1.05&&Math.abs(row+.5-rows/2)<1.05)continue;
  let peak=0,base=0;
  for(let j=0;j<5;j++)for(let i=0;i<5;i++){
   const x=Math.floor(m+(col+.1+.2*i)*(w-2*m)/cols);
   const y=Math.floor(m+(row+.1+.2*j)*(h-2*m)/rows);
   const p=x+y*w;
   let xx=0,xy=0,yy=0;
   for(let v=-6;v<=6;v+=2)for(let u=-6;u<=6;u+=2){
    const k=p+v*w+u,g=a[k+1]-a[k-1],f=a[k+w]-a[k-w];
    xx+=g*g;xy+=g*f;yy+=f*f;
   }
   const score=(xx*yy-xy*xy)/(xx+yy+1);
   if(score>peak){peak=score;base=p;}
  }
  if(peak<1100)continue;
  textured++;
  // Bound the search. Skip bad offsets as soon as they cannot be competitive.
  let x=0,y=0,best=Infinity,second=Infinity;
  const step=tiny?1:2;
  function search(bx:number,by:number,R:number,s:number){
   for(let j=by-R;j<=by+R;j+=s)for(let i=bx-R;i<=bx+R;i+=s){
    let sum=0;
    const d=i+w*j;
    for(let v=-6;v<=6&&sum<second;v+=2)for(let u=-6;u<=6;u+=2){
     const p=base+v*w+u,e=a[p]-b[p+d];sum+=e*e;
    }
    if(sum<best){second=best;best=sum;x=i;y=j;}
    else if(sum<second)second=sum;
   }
  }
  search(0,0,r,step);
  if(step===2)search(x,y,1,1);
  if(Math.abs(x)>=r||Math.abs(y)>=r||best>49*20**2)continue;
  // Ambiguous periodic texture has another equally good match.
  let rival=Infinity;
  for(let j=-r;j<=r;j+=step)for(let i=-r;i<=r;i+=step){
   if(Math.abs(x-i)<=2&&Math.abs(y-j)<=2)continue;
   let sum=0; const d=i+w*j;
   for(let v=-6;v<=6&&sum<rival;v+=3)for(let u=-6;u<=6;u+=3){
    const p=base+v*w+u,e=a[p]-b[p+d];sum+=e*e;
   }
   if(sum<rival)rival=sum;
  }
  if(rival<best*.59+100)continue;
  // Linearized optical flow around the best integral displacement, using
  // symmetric gradients from both frames to prevent integer-pixel locking.
  const off=x+y*w;
  let xx=0,yy=0,xy=0,xe=0,ye=0;
  for(let v=-6;v<=6;v++)for(let u=-6;u<=6;u++){
   const p=base+v*w+u,q=p+off;
   const gx=a[p+1]-a[p-1]+b[q+1]-b[q-1],gy=a[p+w]-a[p-w]+b[q+w]-b[q-w],e=a[p]-b[q];
   xx+=gx*gx;yy+=gy*gy;xy+=gx*gy;xe+=gx*e;ye+=gy*e;
  }
  const det=xx*yy-xy*xy;
  if(det<=0)continue;
  const fx=4*(xe*yy-ye*xy)/det,fy=4*(ye*xx-xe*xy)/det;
  if(Math.abs(fx)>1||Math.abs(fy)>1)continue;
  votes.push({x:base%w-w/2,y:Math.floor(base/w)-h/2,dx:x+fx,dy:y+fy});
 }
 if(votes.length<4||votes.length<textured*.45)return;
 function fit(v:Vote[]){
  let x=0,y=0,sx=0,sy=0;
  for(const p of v){x+=p.x;y+=p.y;sx+=p.dx;sy+=p.dy;}
  x/=v.length;y/=v.length;sx/=v.length;sy/=v.length;
  let dot=0,cross=0,den=0;
  for(const p of v){
   const u=p.x-x,t=p.y-y;
   den+=u*u+t*t;dot+=u*p.dx+t*p.dy;cross+=u*p.dy-t*p.dx;
  }
  const scale=dot/den,roll=cross/den;
  return {dx:sx-scale*x+roll*y,dy:sy-scale*y-roll*x,scale,roll};
 }
 let max=0,winner:Vote[]=[];
 const tol=tiny ? .55 : 1.15;
 for(let i=0;i<votes.length;i++)for(let j=0;j<i;j++){
  const p=votes[i],q=votes[j];
  if(Math.abs(p.x-q.x)<w*.35&&Math.abs(p.y-q.y)<h*.35)continue;
  const {dx,dy,scale,roll}=fit([p,q]);
  if(Math.abs(roll)>.045||Math.abs(scale)>.02)continue;
  const inliers=votes.filter(v=>(v.dx-dx-scale*v.x+roll*v.y)**2+(v.dy-dy-scale*v.y-roll*v.x)**2<tol**2);
  if(inliers.length>max){max=inliers.length;winner=inliers;}
 }
 if(max<4||max<votes.length*.72)return;
 const xs=winner.map(p=>p.x),ys=winner.map(p=>p.y);
 if(Math.max(...xs)-Math.min(...xs)<w*.4&&Math.max(...ys)-Math.min(...ys)<h*.4)return;
 const {dx,dy}=fit(winner);
 return {dx,dy};
}
