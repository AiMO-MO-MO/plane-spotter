// Thresholds and true headings from https://www.airnav.com/airport/KAUS and
// https://www.airnav.com/airport/KGTU. Used for educational scenery only.
import edition from './current-edition';
import type {Fix,Contact} from './planes';
export const strips=[
 {name:'Austin',number:'18R',lat:30.213616,lon:-97.679365,course:179,feet:541},
 {name:'Georgetown',number:'18',lat:30.685901,lon:-97.677917,course:184,feet:786}
];
const rad=Math.PI/180;
export function nearRunway(p:Contact){
 if(p.altitude==null||p.heading==null||p.altitude>4800)return false;
 return strips.some(s=>{
  const y=(p.lat-s.lat)*111,x=(p.lon-s.lon)*96;
  const offset=Math.abs(x*Math.cos(s.course*rad)-y*Math.sin(s.course*rad));
  return Math.hypot(x,y)<14&&offset<2.6&&Math.abs(Math.sin((p.heading!-s.course)*rad))<.26;
 });
}
export function approach(kind:string):Fix[]{
 const jet=kind==='jet'||kind==='military',s=strips[jet?0:1];
 const distance=jet?8:4.8,seconds=jet?110:125;
 const path=Array.from({length:81},(_,i)=>{
  const t=i/80,along=(1-t)*distance,side=distance*.20*Math.pow(Math.max(0,1-t/.54),2);
  const east=-along*Math.sin(s.course*rad)+side*Math.cos(s.course*rad);
  const north=-along*Math.cos(s.course*rad)-side*Math.sin(s.course*rad);
  return {lat:s.lat+north/111.195,lon:s.lon+east/(111.195*Math.cos(s.lat*rad)),time:1+t*seconds,
   altitude:Math.round(s.feet+110+along*178),heading:s.course};
 });
 path.forEach((p,i)=>{const q=path[i+1];if(q)p.heading=(360+Math.atan2((q.lon-p.lon)*Math.cos(p.lat*rad),q.lat-p.lat)/rad)%360;});
 return path;
}

// Scenic curves for play only. The four points shape the turns and are never
// passed to the sighting store or used as navigation or live observations.
type Waypoint=[lat:number,lon:number];
export type Scenery='lake'|'ridge'|'city'|'bridge'|'island'|'fields'|'beach'|'runway';
type Trip={name:string;scene:Scenery;ground:number;curve:[Waypoint,Waypoint,Waypoint,Waypoint]};
const trips:Trip[]=[
 {name:'Lake Travis',scene:'lake',ground:1000,curve:[[30.388,-97.955],[30.419,-97.944],[30.397,-97.901],[30.447,-97.896]]},
 {name:'Golden Gate',scene:'bridge',ground:900,curve:[[37.795,-122.424],[37.823,-122.443],[37.81,-122.493],[37.841,-122.53]]},
 {name:'Grand Canyon',scene:'ridge',ground:8000,curve:[[36.065,-112.17],[36.101,-112.124],[36.053,-112.087],[36.095,-112.047]]},
 {name:'Austin skyline',scene:'city',ground:1400,curve:[[30.255,-97.696],[30.234,-97.744],[30.289,-97.751],[30.275,-97.798]]},
 {name:'Oʻahu',scene:'island',ground:1400,curve:[[21.288,-157.858],[21.257,-157.843],[21.231,-157.793],[21.273,-157.76]]},
 {name:'Lake Georgetown',scene:'lake',ground:1100,curve:[[30.702,-97.781],[30.662,-97.771],[30.699,-97.706],[30.655,-97.708]]},
 {name:'Galveston',scene:'beach',ground:500,curve:[[29.25,-94.835],[29.263,-94.77],[29.287,-94.8],[29.305,-94.733]]}
];

// The tab remembers only the last three practice menu indexes, never a location.
const key=edition.id+'-practice-choices';
let previous:number[]=[];
export function lastChoices():number[]{
 try{
  const value=JSON.parse(sessionStorage.getItem(key)??'null');
  if(Array.isArray(value)&&value.length===3&&value.every(Number.isInteger))return value;
 }catch{}
 return previous;
}
export function rememberChoices(choices:Destination[]){
 previous=choices.map(c=>c.index);
 try{sessionStorage.setItem(key,JSON.stringify(previous));}catch{}
}
type Destination={index:number;name:string;scene:Scenery;state:string};
export function destinations(kind:string):Destination[]{
 const states:Partial<Record<Scenery,string>>={bridge:'California',ridge:'Arizona',island:'Hawaii'};
 const menu=trips.map(({name,scene},index)=>({name,scene,index,state:states[scene]??'Texas'}));
 if(kind!=='helicopter'&&kind!=='glider'){
  const strip=strips[kind==='jet'||kind==='military'?0:1];
  menu.push({name:strip.name+' runway',scene:'runway',index:trips.length,state:'Texas'});
 }
 return menu;
}
// One Texas choice and one away guarantee variety, with a third drawn from
// either group. This leaves a fresh out-of-state option for the next shuffle.
export function dealTrips(kind:string,exclude:number[]=[],random=Math.random):Destination[]{
 const deck=destinations(kind);
 const fresh=deck.filter(c=>!exclude.includes(c.index));
 const draw=(cards:Destination[])=>cards[Math.floor(random()*cards.length)];
 const pick=(texas:boolean)=>{
  const fits=(c:Destination)=>(c.state==='Texas')===texas;
  return draw(fresh.filter(fits))??draw(deck.filter(fits));
 };
 const home=pick(true),away=pick(false);
 const other=(c:Destination)=>c.scene!==home.scene&&c.scene!==away.scene;
 const third=draw(fresh.filter(other))??draw(deck.filter(other));
 const hand=[home,away,third];
 for(let i=hand.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));
  [hand[i],hand[j]]=[hand[j],hand[i]];
 }
 return hand;
}
export function practiceTrip(index:number,kind:string,type?:string){
 const fast=kind==='jet'||kind==='military';
 if(index===trips.length){
  const s=strips[fast?0:1];
  return {name:s.name,scene:'runway' as const,floor:s.feet+85,fixes:approach(kind)};
 }
 const {name,scene,ground,curve:[a,b,c,d]}=trips[index]??trips[0];
 const speed=type==='C130'?196:fast?235:kind==='helicopter'?90:kind==='glider'?67:
  type==='J3'||type==='ST75'?79:kind==='vintage'?145:119;
 const base=ground+(fast?2400:kind==='helicopter'?650:1250);
 const fixes:Fix[]=[];
 let time=1;
 for(let i=0;i<=100;i++){
  const t=i/100,u=1-t;
  const value=(k:0|1)=>u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*d[k];
  const slope=(k:0|1)=>u*u*(b[k]-a[k])+2*t*u*(c[k]-b[k])+t*t*(d[k]-c[k]);
  const lat=value(0),lon=value(1),scale=Math.cos(lat*rad);
  const heading=(Math.atan2(slope(1)*scale,slope(0))/rad+360)%360;
  const previous=fixes.at(-1);
  if(previous)time+=Math.hypot(lat-previous.lat,(lon-previous.lon)*scale)*111195/(speed*.44704);
  const altitude=Math.round(base+Math.sin(t*Math.PI)*(fast?440:240));
  fixes.push({time,lat,lon,altitude,heading});
 }
 return {name,scene,floor:ground+180,fixes};
}
