import type {Fix} from './planes';
export type Stop={label:string;lat:number;lon:number};
export const labels=['Airport','Old house','Grandparents','Home','Park','School','Favorite place','Headquarters','Lake','Family','Our town'];
const rad=Math.PI/180,unit=111195;
const smooth=(n:number)=>{const u=Math.max(0,Math.min(1,n));return u*u*(3-2*u);};
export function validPoint(lat:number,lon:number){
 return Number.isFinite(lat)&&Math.abs(lat)<=75&&Number.isFinite(lon)&&Math.abs(lon)<=179;
}
// Each chapter has its own tangent plane and clock. Never draw, interpolate
// or request map scenery along the gap between distant places.
export function splitStops(stops:Stop[]):Stop[][]{
 const chapters:Stop[][]=[[]];
 if(!Array.isArray(stops)||!stops.length||stops.length>4)throw Error('Choose one to four places.');
 for(const [i,s] of stops.entries()){
  if(!s||!labels.includes(s.label)||!validPoint(s.lat,s.lon))throw Error('Check each map pin.');
  if(i){
   // v1 passes use the starting latitude. Changing it can invalidate an issued route.
   const p=stops[i-1],m=unit*Math.hypot(s.lat-p.lat,(s.lon-p.lon)*Math.cos(rad*p.lat));
   if(m<350)throw Error('Stops '+i+' and '+(i+1)+' are too close. Choose pins at least 350 m apart.');
   if(m>140000)chapters.push([]);
  }
  chapters.at(-1)!.push(s);
 }
 return chapters;
}
export function checkStops(stops:Stop[]){splitStops(stops);}
export function makeTour(stops:Stop[]){
 const chapters=splitStops(stops).map(localTour);
 return {...chapters[0],chapters};
}
// A fictional sightseeing flight in a local east/north frame. Every flyby
// runs beside the pin. Only short sections around each pass run at real speed.
function localTour(stops:Stop[]){
 const ref=stops[0],east=unit*Math.cos(ref.lat*rad);
 type XY={x:number;y:number};
 const xy=stops.map(p=>({x:(p.lon-ref.lon)*east,y:(p.lat-ref.lat)*unit}));
 const bearing=(a:XY,b:XY)=>Math.atan2(b.x-a.x,b.y-a.y);
 const distance=(a:XY,b:XY)=>Math.hypot(b.x-a.x,b.y-a.y);
 const move=(a:XY,h:number,d:number)=>({x:a.x+Math.sin(h)*d,y:a.y+Math.cos(h)*d});
 const fixes:Fix[]=[],clock:number[]=[],marks:{label:string;at:number;index:number;pin:Stop;radius:number;side:number}[]=[];
 const airport=stops.length>1&&ref.label==='Airport';
 const pass=xy.map((p,i)=>{
  const left=xy[i-1],right=xy[i+1];
  const before=left?bearing(left,p):right?bearing(p,right):Math.PI*.6;
  const after=right?bearing(p,right):before;
  const diff=Math.atan2(Math.sin(after-before),Math.cos(after-before));
  const side=diff<0?-1:1;
  const heading=before+diff/2;
  const radius=Math.min(415,.24*Math.min(left?distance(left,p):Infinity,right?distance(p,right):Infinity));
  const sweep=.8+Math.abs(diff)*.55;
  function arc(u:number){
   const h=heading+side*(u-.5)*sweep;
   return {point:move(p,h-side*Math.PI/2,radius),heading:h};
  }
  return {arc,radius,side};
 });
 const path:XY[]=[];
 const start=airport?1:0;
 const first=pass[start].arc(0);
 const roll=airport?xy[0]:move(first.point,first.heading,-1550);
 const startH=airport?bearing(roll,first.point):first.heading;
 const leg=(a:XY,b:XY,h:number,k:number)=>{
  const d=distance(a,b);
  const reach=Math.min(d*.36,Math.max(1100,d*.22));
  const p=move(a,h,reach),q=move(b,k,-reach);
  const n=Math.max(45,Math.ceil(d/85));
  for(let j=path.length?1:0;j<=n;j++){
   const u=j/n,v=1-u;
   const coord=(key:'x'|'y')=>a[key]*v**3+3*p[key]*v*v*u+3*q[key]*v*u*u+b[key]*u**3;
   path.push({x:coord('x'),y:coord('y')});
  }
 };
 let prev=roll,heading=startH;
 for(let i=start;i<pass.length;i++){
  const {arc,radius}=pass[i],entry=arc(0);
  leg(prev,entry.point,heading,entry.heading);
  for(let j=1;j<=64;j++){
   const point=arc(j/64);
   path.push(point.point);
   if(j===32)marks.push({label:stops[i].label,at:0,index:path.length-1,pin:stops[i],radius,side:pass[i].side});
  }
  prev=arc(1).point;heading=arc(1).heading;
 }
 // After the final wave, turn gently to finish near the last pin.
 const last=xy.at(-1)!,far=move(prev,heading,1250);
 const turn=move(far,heading+Math.PI/2,1050);
 leg(prev,turn,heading,heading+Math.PI*.85);
 leg(turn,last,heading+Math.PI*.85,bearing(turn,last));
 const meters=[0];
 for(let j=1;j<path.length;j++)meters.push(meters[j-1]+distance(path[j-1],path[j]));
 const total=meters.at(-1)!;
 let seconds=0,elapsed=0;
 path.forEach((p,i)=>{
  const d=meters[i],left=total-d;
  const near=Math.min(...marks.map(s=>Math.abs(d-meters[s.index])));
  const up=smooth(d/Math.min(1150,meters[marks[0].index]*.65))*smooth(left/950);
  const high=smooth((near-370)/3300);
  // For closely spaced pins the turn radius shrinks. Ease down enough to
  // see the pin out of the side window without swinging the camera overhead.
  const windowFeet=Math.min(640,...marks.map(mark=>{
   const target=mark.radius*1.9-10;
   return target+Math.max(0,640-target)*smooth(Math.abs(d-meters[mark.index])/1300);
  }));
  const h=(bearing(path[Math.max(i-1,0)],path[Math.min(i+1,path.length-1)])/rad+360)%360;
  if(i){
   const dt=(d-meters[i-1])/(18+37*up+32*up*high);
   const angle=Math.abs((h-fixes[i-1].heading!+540)%360-180);
   // Long rural legs can dwarf the actual flyby. Compress only high cruise,
   // leaving the runway, last approach and time by each house unchanged.
   const cruise=smooth((near-1700)/2600)*smooth((total-36000)/85000);
   const speed=1+Math.min(95,6+total/1800)*(1+.65*cruise)*smooth((near-230)/1250);
   seconds+=Math.max(.001,dt);
   elapsed+=Math.max(.001,angle/18,dt/speed,dt*(1-smooth(near/570)),dt*.21*(1-smooth(Math.min(d,left)/800)));
  }
  fixes.push({time:seconds,lat:ref.lat+p.y/unit,lon:ref.lon+p.x/east,heading:h,altitude:10+up*(windowFeet+1550*high)});
  clock.push(elapsed);
 });
 for(const mark of marks)mark.at=clock[mark.index];
 return {name:'My flight',scene:'fields' as const,fixes,clock,marks,duration:elapsed,floor:0,airport};
}
type Chapter=ReturnType<typeof localTour>;
export type Tour=Chapter&{chapters?:Chapter[]};
export function tourTime(tour:Tour,t:number){
 // Find the bracketing fixes without walking thousands of samples every frame.
 let i=0,end=tour.clock.length;
 while(i<end){
  const mid=(i+end)>>>1;
  if(tour.clock[mid]<t)i=mid+1;
  else end=mid;
 }
 if(i===tour.clock.length)return tour.fixes.at(-1)!.time;
 if(!i)return 0;
 const w=(t-tour.clock[i-1])/(tour.clock[i]-tour.clock[i-1]);
 return tour.fixes[i-1].time*(1-w)+tour.fixes[i].time*w;
}
export function viewAt(tour:Tour,t:number){
 const mark=tour.marks.reduce((a,b)=>Math.abs(a.at-t)<Math.abs(b.at-t)?a:b);
 const i=tour.marks.indexOf(mark);
 const start=Math.max(0,mark.at-8,i?(mark.at+tour.marks[i-1].at)/2:0);
 const end=Math.min(tour.duration,mark.at+8,i+1<tour.marks.length?(mark.at+tour.marks[i+1].at)/2:tour.duration);
 const half=t<mark.at?mark.at-start:end-mark.at;
 const blend=smooth((half-Math.abs(mark.at-t))/(half*.72));
 return {mark,blend,label:blend>.05?mark.label:t<4?(tour.airport?'Airport':'Takeoff'):t>tour.duration-4?'Welcome home!':'First flight'};
}

// Keep a consistent window through the turn. A distant point slipping behind
// the tail must never swing the camera around to the opposite side.
export function tourCamera(tour:Tour,t:number,p:Fix,bearing:number,pitch:number){
 const {mark,blend}=viewAt(tour,t);
 const east=(mark.pin.lon-p.lon)*Math.cos(p.lat*rad),north=mark.pin.lat-p.lat;
 const toward=Math.atan2(east,north)/rad;
 const away=(toward-bearing+540)%360-180;
 const seconds=t-mark.at;
 const lock=1-smooth((Math.abs(seconds)-1.2)/2.2);
 const desired=mark.side*Math.min(114,Math.max(58,90+seconds*6));
 const delta=desired+lock*(mark.side*Math.min(115,Math.max(55,mark.side*away))-desired);
 const angle=-Math.atan2((p.altitude??640)*.3048,unit*Math.hypot(east,north))/rad;
 return {bearing:bearing+blend*delta,pitch:pitch+(Math.max(-34,angle)-pitch)*blend,blend};
}
