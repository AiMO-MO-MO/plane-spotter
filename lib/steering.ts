import type {Fix} from './planes';
export type Stick={x:number;y:number};
export type Drift=Stick & {vx:number;vy:number;idle:number};
export const centered:Drift={x:0,y:0,vx:0,vy:0,idle:0};

// Each axis commands a rate. A gentle input keeps moving the aircraft,
// even after a big turn. Only ease off when approaching the outside wall.
function axis(p:number,v:number,command:number,idle:number,dt:number){
 const remaining=1-Math.sign(command)*p;
 const limit=Math.sqrt(Math.max(0,Math.min(1,remaining/.42)));
 const returning=idle>1.8;
 const target=returning?-Math.tanh(3*p)*.115:command*.155*limit;
 const decay=returning?1.8:command?3.5:2.4;
 const next=v+(target-v)*-Math.expm1(-dt*decay);
 const pos=p+dt*(next+v)/2;
 if(Math.abs(pos)>=1&&pos*next>0)return [Math.sign(pos),0];
 if(!command&&Math.abs(pos)<.001&&Math.abs(next)<.001)return [0,0];
 return [Math.max(-1,Math.min(1,pos)),next];
}

export function steer(state:Drift,input:Stick,elapsed:number):Drift{
 if(!Number.isFinite(elapsed)||elapsed<=0)return state;
 const held=!!(input.x||input.y);
 if(!held&&state===centered)return centered;
 const norm=Math.max(1,Math.hypot(input.x,input.y));
 let {x,y,vx,vy,idle}=state;
 // Small substeps keep the soft stops consistent on slower phones.
 const count=Math.ceil(elapsed*120),dt=elapsed/count;
 for(let i=0;i<count;i++){
  idle=held?0:idle+dt;
  [x,vx]=axis(x,vx,input.x/norm,idle,dt);
  [y,vy]=axis(y,vy,input.y/norm,idle,dt);
 }
 return x||y||vx||vy?{x,y,vx,vy,idle}:centered;
}

// Only the pilot's virtual position moves. Route fixes, time and sightings
// stay intact. Use one speed for the whole corridor so noisy fixes can't
// suddenly throw the plane sideways. Ease into the runway at the finish.
export function flyBeside(p:Fix,bearing:number,d:Drift,progress:number,mph:number|null=null,floor=0,duration=120){
 const end=Math.min(1,Math.max(0,(1-progress)*Math.max(duration,12)/6));
 const envelope=end*end*(3-2*end);
 if(!envelope||d===centered)return {point:p,pitch:0,roll:0,lateral:0,shift:0};
 const rad=Math.PI/180,angle=bearing*rad;
 const scale=Math.max(1,Math.min(3,(mph??100)/100));
 const lateral=280*scale*d.x*envelope;
 const down=p.altitude==null?0:Math.max(0,p.altitude-floor);
 const range=420*scale;
 const shift=(d.y<0?Math.min(down,range):range)*d.y*envelope;
 const lat=Math.max(-89.99999,Math.min(89.99999,p.lat-lateral*Math.sin(angle)/111195));
 const lon=(p.lon+lateral*Math.cos(angle)/(111195*Math.max(.01,Math.cos(p.lat*rad)))+540)%360-180;
 const yaw=43*d.vx/.155*envelope;
 const pitch=14*d.vy/.155*envelope*(d.vy<0&&d.y<0?Math.min(1,down/150):1);
 const roll=24*d.vx/.155*envelope;
 return {point:{...p,lat,lon,altitude:p.altitude==null?null:p.altitude+shift,heading:(bearing+yaw+360)%360},pitch,roll,lateral,shift};
}
