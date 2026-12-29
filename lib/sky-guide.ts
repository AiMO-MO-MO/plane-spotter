import type {Contact} from './planes';
import {flyAhead,shutterAltitude} from './projection.mjs';
export type Observer={inTransit?:boolean;lat:number;lon:number;altitude:number|null;accuracy:number;timestamp:number};
export type Vector=[number,number,number];
export type CameraBasis={right:Vector;up:Vector;forward:Vector};
const rad=Math.PI/180,deg=180/Math.PI,R=6371000;
export const wrap=(n:number)=>(n%360+360)%360;
export const signedAngle=(n:number)=>((n+180)%360+360)%360-180;
export const dot=(a:Vector,b:Vector)=>a.reduce((n,v,i)=>n+v*b[i],0);
const mix=(a:Vector,b:Vector,c:number,s:number):Vector=>[a[0]*c+b[0]*s,a[1]*c+b[1]*s,a[2]*c+b[2]*s];
/** W3C Z-X-Y orientation. Rear camera looks down device -Z; screen roll is included. */
export function cameraBasis(alpha:number,beta:number,gamma:number,screenAngle=0):CameraBasis{
 const a=alpha*rad,b=beta*rad,g=gamma*rad,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cg=Math.cos(g),sg=Math.sin(g);
 const right:Vector=[ca*cg-sa*sb*sg,sa*cg+ca*sb*sg,-cb*sg],up:Vector=[-sa*cb,ca*cb,sb],forward:Vector=[-ca*sg-sa*sb*cg,-sa*sg+ca*sb*cg,-cb*cg];
 // Screen angle is the phone's counterclockwise rotation. Undo it for display axes.
 const angle=-screenAngle*rad;return {right:mix(right,up,Math.cos(angle),Math.sin(angle)),up:mix(up,right,Math.cos(angle),-Math.sin(angle)),forward};
}
/** The horizontal projection of device +Y has heading -alpha until the phone tips upright. */
export function compassOffset(alpha:number,beta:number,gamma:number,compass:number,accuracy?:number):number|null{
 if(![alpha,beta,gamma,compass].every(Number.isFinite)||compass<0||compass>=360||Math.abs(beta)>70||Math.abs(gamma)>55||accuracy!=null&&(!Number.isFinite(accuracy)||accuracy<0||accuracy>30))return null;
 return wrap(alpha+compass);
}
/** One camera session. Near vertical, the phone's top edge no longer
 * gives a useful heading. Carry north forward using the gyro as it lifts. */
type PhoneSample=Pick<DeviceOrientationEvent,'alpha'|'beta'|'gamma'|'absolute'|'type'>&{
 webkitCompassHeading?:number;webkitCompassAccuracy?:number
};
export function cameraAttitude(){
 let reference:{offset:number;error?:number}|undefined;
 let previous=-Infinity,absoluteAt=-Infinity;
 return (e:PhoneSample,angle=0,time=Date.now())=>{
  const {alpha,beta,gamma,webkitCompassHeading:heading,webkitCompassAccuracy:error}=e;
  if(beta==null||gamma==null||!Number.isFinite(beta)||!Number.isFinite(gamma))return;
  if(time-previous>1500||time<previous){reference=undefined;absoluteAt=-Infinity;}
  previous=time;
  const yaw=alpha!=null&&Number.isFinite(alpha)?alpha:undefined;
  let north=yaw!=null&&(e.absolute||e.type==='deviceorientationabsolute')?yaw:undefined;
  let compassError:number|undefined;
  if(heading!=null&&yaw!=null){
   const bad=!(heading>=0&&heading<360)||error!=null&&!(error>=0&&error<=30);
   if(bad)reference=undefined;
   else{
    const offset=compassOffset(yaw,beta,gamma,heading,error);
    if(offset!=null)reference={offset,error};
   }
   north=reference?yaw-reference.offset:undefined;
   if(reference)compassError=Math.max(reference.error??0,error??0);
  }
  // Some Android browsers send both types of event every frame.
  if(north==null&&heading==null&&time-absoluteAt<250)return;
  if(north!=null)absoluteAt=time;
  const basis=cameraBasis(north??0,beta,gamma,angle);
  const [x,y,z]=basis.forward;
  const tilt=Math.asin(Math.min(1,Math.max(-1,z)))*deg;
  const bearing=north==null||Math.hypot(x,y)<.01?undefined:wrap(Math.atan2(x,y)*deg);
  return {basis:north==null?null:basis,direction:{tilt,bearing,compassError,basis,magnetic:heading!=null&&north!=null}};
 };
}
export function positionTime(p:Contact,observedAt:number):number{return Number.isFinite(p.positionAt)?p.positionAt!:observedAt-Math.max(0,p.seen||0);}
/** Short straight-course estimate only; never invent a long path between observations. */
export function projectedPosition(p:Contact,at:number,now:number){
 return flyAhead(p,Math.max(0,Math.min(20,now-at)));
}
export function targetLook(observer:Observer,p:Contact,observedAt:number,now:number){
 const at=positionTime(p,observedAt),age=Math.max(0,now-at),fresh=age<=30&&at<=now+5;
 const seconds=fresh?now-at:0,lat=observer.lat*rad,lon=observer.lon*rad;
 const pos=flyAhead(p,seconds),altitude=shutterAltitude(p,seconds);
 const ecef=(la:number,lo:number,h:number):Vector=>[(R+h)*Math.cos(la*rad)*Math.cos(lo*rad),(R+h)*Math.cos(la*rad)*Math.sin(lo*rad),(R+h)*Math.sin(la*rad)];
 const eye=ecef(observer.lat,observer.lon,observer.altitude??0),plane=ecef(pos.lat,pos.lon,(altitude??0)*.3048),delta=plane.map((v,i)=>v-eye[i]) as Vector;
 const east=dot(delta,[-Math.sin(lon),Math.cos(lon),0]),north=dot(delta,[-Math.sin(lat)*Math.cos(lon),-Math.sin(lat)*Math.sin(lon),Math.cos(lat)]),up=dot(delta,[Math.cos(lat)*Math.cos(lon),Math.cos(lat)*Math.sin(lon),Math.sin(lat)]);
 const range=Math.hypot(east,north,up),direction:Vector=range?[east/range,north/range,up/range]:[0,0,1];
 return {direction,bearing:wrap(Math.atan2(east,north)*deg),elevation:altitude==null?null:Math.atan2(up,Math.hypot(east,north))*deg,rangeKm:range/1000,groundKm:Math.hypot(east,north)/1000,heightKm:Math.max(0,up)/1000,age,estimated:pos.estimated||altitude!==p.altitude,fresh,heightApproximate:observer.altitude==null};
}
// Match the same approximate 64° long-axis lens as the burst matcher.
// CSS cover crops the short axis on tall phones. Keep locks inside the
// centre half of the displayed picture where the detector searches.
function viewOffset(horizontal:number,vertical:number,zoom:number,aspect:number){
 const radius=Math.hypot(horizontal,vertical);
 const scale=radius?zoom*Math.tan(Math.min(89,radius)*rad)/(radius*Math.tan(32*rad)):0;
 const ratio=Number.isFinite(aspect)&&aspect>0?aspect:1;
 return {x:horizontal*scale/Math.min(1,ratio),y:-vertical*scale/Math.min(1,1/ratio)};
}
export function aimAt(direction:Vector,basis:CameraBasis,heightKnown=true,zoom=1,aspect=1){
 // Straight after compass calibration the rear camera faces the floor.
 // Give a single lift cue until the phone is closer to upright.
 if(heightKnown&&basis.forward[2]<-.5&&direction[2]>=0){
  return {horizontal:0,vertical:90,instruction:'Tilt up',aligned:false};
 }
 const right=dot(direction,basis.right),up=dot(direction,basis.up),forward=dot(direction,basis.forward);
 // Resolve angular separation along screen axes. Independent yaw flips by
 // 180 degrees when a high plane passes just above the camera's top axis.
 const radius=Math.hypot(right,up);
 const scale=radius>1e-8?Math.atan2(radius,forward)*deg/radius:0;
 let horizontal=right*scale,vertical=up*scale;
 // For traffic behind us near the horizon, turn around rather than tip over backwards.
 if(forward<0&&(!heightKnown||Math.abs(up)<.5)){
  horizontal=Math.atan2(right,forward)*deg;
  vertical=0;
 }
 const offset=viewOffset(horizontal,vertical,zoom,aspect);
 const turn=Math.abs(horizontal)>12/zoom||Math.abs(offset.x)>.5;
 const tilt=heightKnown&&(Math.abs(vertical)>10/zoom||Math.abs(offset.y)>.5);
 const instruction=tilt&&(!turn||Math.abs(vertical)>Math.abs(horizontal))?(vertical>0?'Tilt up':'Tilt down'):turn?(horizontal>0?'Turn right':'Turn left'):heightKnown?'Look here!':'Look this way';
 return {horizontal,vertical:heightKnown?vertical:0,instruction,aligned:heightKnown&&forward>0&&!turn&&!tilt};
}
export function cardinal(bearing:number){return ['north','northeast','east','southeast','south','southwest','west','northwest'][Math.round(wrap(bearing)/45)%8];}

// Near the zenith a tiny position change can reverse a compass hint.
export function skyHint(bearing:number,elevation:number|null){
 if(elevation==null||!Number.isFinite(bearing)||!(elevation>0&&elevation<=90))return '';
 if(elevation>=75)return 'Look overhead';
 return 'Look '+cardinal(bearing);
}

/** Approximate search-area overlay, not a detected object or calibrated lens. */
export function skyMarker(aim:ReturnType<typeof aimAt>,zoom=1,aspect=1){
 const {x,y}=viewOffset(aim.horizontal,aim.vertical,zoom,aspect);
 const inView=Math.abs(x)<=1&&Math.abs(y)<=1;
 const scale=Math.max(1,Math.abs(x),Math.abs(y));
 return {inView,left:50+36*x/scale,top:50+34*y/scale,rotation:Math.atan2(aim.horizontal,aim.vertical)*deg};
}

export type SkySpottingState={code:'ready'|'far'|'low'|'stale'|'lost'|'location'|'height'|'invalid';guide:boolean;title:string;message:string};
/** Conservative family spotting windows, not a measured visibility limit. */
export function spottingLimitMiles(kind:string):number{
 if(['Passenger jet','Big jet','Jumbo jet','Military plane'].includes(kind))return 5;
 if(['Business jet','Vintage prop','Military prop'].includes(kind))return 3;
 return 2;
}
/** Every directional cue must use this gate, including text compass hints. */
export function skySpotting(look:ReturnType<typeof targetLook>|null,locationReady:boolean,lost:boolean,limitMiles:number,exploreHigh=false):SkySpottingState{
 const blocked=(code:SkySpottingState['code'],title:string,message:string):SkySpottingState=>({code,guide:false,title,message});
 if(lost)return blocked('lost','Plane signal lost','Let’s try another plane.');
 if(!locationReady||!look)return blocked('location','Finding your spot','Distance and arrows are waiting.');
 if(!look.fresh)return blocked('stale','Position is too old','Waiting for a fresh plane signal.');
 if(![look.rangeKm,look.bearing,look.age,limitMiles].every(Number.isFinite)||look.rangeKm<0||limitMiles<=0)return blocked('invalid','Checking this plane','Distance and arrows are waiting.');
 if(look.elevation==null||!Number.isFinite(look.elevation))return blocked('height','Height is not known','Let’s try another plane.');
 if(look.elevation<=3)return blocked('low','Low on the horizon','Trees and buildings may hide it.');
 if(exploreHigh&&highOverhead(look))return {code:'ready',guide:true,title:'Way up high!',message:'It might be too tiny to see!'};
 if(look.rangeKm*.621371>limitMiles)return blocked('far','Far away','A closer plane will be easier!');
 return {code:'ready',guide:true,title:'Let’s look!',message:look.rangeKm*.621371>limitMiles*.65?'It may look like a tiny speck.':'Look for the real plane.'};
}

// Only relax the distance limit for a real, fresh high pass well above the horizon.
function highOverhead(look:ReturnType<typeof targetLook>){
 return look.fresh&&look.elevation!=null&&look.elevation>=28&&look.heightKm>=3&&look.rangeKm<=26;
}
export function heightWords(altitude:number|null,ground:number|null){
 if(altitude==null||!Number.isFinite(altitude))return '';
 const feet=altitude-(ground??0)/.3048;
 if(feet<500)return '';
 const distance=feet>=5280?Math.round(feet/5280*10)/10:Math.round(feet/100)*100;
 const unit=feet>=5280?(distance===1?'mile':'miles'):'feet';
 return 'About '+distance.toLocaleString('en-US')+' '+unit+(ground==null?' above sea level':' above you');
}

/** Order once per sky check, so a late compass reading never moves a button mid-tap. */
export function skyChoices(contacts:Contact[],observer:Observer,observedAt:number,now:number,kind:(p:Contact)=>string){
 return contacts.map(p=>{
  const look=targetLook(observer,p,observedAt,now);
  const ready=skySpotting(look,true,false,spottingLimitMiles(kind(p))).guide;
  const distance=look.elevation==null?look.groundKm:look.rangeKm;
  return {radar:look.fresh&&look.elevation!=null&&look.elevation>0,bearing:look.bearing, elevation:look.elevation,ready,high:!ready&&highOverhead(look),height:heightWords(p.altitude,observer.altitude),plane:{...p,distance}};
 }).sort((a,b)=>Number(b.ready)-Number(a.ready)||a.plane.distance-b.plane.distance);
}

// All live radar picks can use arrows. Reserve a lock for the normal viewing
// window. Even a very distant or low pass can teach which way to look.
export function radarGuide(look:ReturnType<typeof targetLook>|null,located:boolean,lost:boolean,limit:number){
 const state=skySpotting(look,located,lost,limit,true);
 const approximate=!!look&&look.elevation!=null&&look.elevation>0&&
  (state.code==='far'||state.code==='low');
 return {...state,guide:state.guide||approximate,approximate,high:!!look&&state.guide&&highOverhead(look)};
}

export function radarChoices(choices:ReturnType<typeof skyChoices>,selected?:string){
 const dots=choices.filter(c=>c.radar);
 const feature=dots.find(c=>c.plane.hex===selected)??dots.find(c=>c.ready)??dots.find(c=>c.high)??dots[0]??null;
 return {feature,dots};
}

type SkyTarget={contact:Contact;observedAt:number;missing:boolean};
/** A valid empty report pauses tracking. A cached position from before that
 * report cannot restore it, even when a newer feed snapshot includes it. */
export function advanceSkyTarget(previous:SkyTarget,report:{contact?:Contact|null;observedAt?:number},now:number):SkyTarget{
 const {contact,observedAt}=report;
 if(observedAt==null||!Number.isFinite(observedAt)||observedAt<previous.observedAt||observedAt>now+5)return previous;
 if(contact===null)return {...previous,observedAt,missing:true};
 if(!contact||contact.hex!==previous.contact.hex)return previous;
 if(previous.contact.registration&&contact.registration&&previous.contact.registration!==contact.registration)
  return {...previous,observedAt,missing:true};
 const at=positionTime(contact,observedAt);
 if(!Number.isFinite(at)||at>now+5||at<positionTime(previous.contact,previous.observedAt)||
    previous.missing&&at<=previous.observedAt)return previous;
 return {observedAt,missing:false,contact:{...contact,type:contact.type||previous.contact.type,
  registration:contact.registration||previous.contact.registration}};
}
