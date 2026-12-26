import type {Direction} from './sightline';
import type {CameraBasis,Vector} from './sky-guide';
import grid from './north-grid.json';

// Offline NOAA WMM2025, https://www.ncei.noaa.gov/products/world-magnetic-model
// Every 5 degrees at sea level, 60 S to 65 N. Each pair is declination
// in tenths of a degree for 2025.0 and 2030.0. No location requests here.
export function declination(lat:number,lon:number,timeMs:number){
 const start=Date.UTC(2025,0),end=Date.UTC(2030,0);
 if(!(timeMs>=start&&timeMs<end&&lat>=-60&&lat<=65&&Math.abs(lon)<=180))return;
 const t=(timeMs-start)/(end-start),x=(lon+180)/5,y=(lat+60)/5;
 const i=Math.floor(x),j=Math.min(grid.length-2,Math.floor(y));
 const lerp=(a:number,b:number,f:number)=>a+(b-a)*f;
 const value=(a:number,b:number)=>{
  const k=a%72*2;
  return lerp(grid[b][k],grid[b][k+1],t)/10;
 };
 const south=lerp(value(i,j),value(i+1,j),x-i);
 const north=lerp(value(i,j+1),value(i+1,j+1),x-i);
 return lerp(south,north,y-j);
}

export function trueDirection(d:Direction,origin:{lat:number;lon:number}|null,timeMs:number):Direction{
 if(!d.magnetic||d.bearing==null)return d;
 const angle=origin&&declination(origin.lat,origin.lon,timeMs);
 if(angle==null)return {...d,bearing:undefined};
 const rad=angle*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
 const rotate=([east,north,z]:Vector):Vector=>[east*c+north*s,north*c-east*s,z];
 const b=d.basis;
 const basis:CameraBasis|undefined=b&&{right:rotate(b.right),up:rotate(b.up),forward:rotate(b.forward)};
 return {...d,bearing:(d.bearing+angle+360)%360,basis,magnetic:false};
}
