import {CompactEncrypt,importJWK} from 'jose';
import recipient from './request-public.json';
import {validName} from './gifts';
import {published} from './gift-address.mjs';
import {labels} from './family-trip';

export type Place={label:string;address:string};
export type RequestData={v:1;reply?:string;name:string;id:string;pilot:string;aircraft:string;places:Place[];photo:string;pilotAI?:true;pilotPhoto?:string;key:string;route:number};
export const requestURL=published.request;
export function checkRequest(r:RequestData){
 if(!r||r.v!==1||(r.reply!==undefined&&(typeof r.reply!=='string'||r.reply.length>160||!/^\S+@[^\s@]+\.[^\s@]+$/.test(r.reply)))||typeof r.name!=='string'||!validName(r.name)||typeof r.id!=='string'||!/^([a-f0-9]{16})$/.test(r.id)
  ||typeof r.pilot!=='string'||!/^[0-4][0-4][0-3][0-3][01]$/.test(r.pilot)||!Number.isInteger(r.route)||r.route<0||r.route>6
  ||typeof r.aircraft!=='string'||!/^[A-Z0-9]{2,9}$/.test(r.aircraft)||typeof r.key!=='string'||!/^[-\w]{43}$/.test(r.key)
  ||!Array.isArray(r.places)||r.places.length>4||r.places.some(p=>!p||!labels.includes(p.label)||typeof p.address!=='string'||!p.address.trim()||p.address.length>180)
  ||((r.pilotAI!==undefined||r.pilotPhoto!==undefined)&&(r.pilotAI!==true||r.photo!==''||
     typeof r.pilotPhoto!=='string'||r.pilotPhoto.length>900000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(r.pilotPhoto)))
  ||typeof r.photo!=='string'||r.photo.length>900000||r.photo&&!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(r.photo))
  throw Error('This request is incomplete.');
 return r;
}
export async function sealRequest(r:RequestData){
 checkRequest(r);
 const key=await importJWK(recipient,'RSA-OAEP-256');
 return new CompactEncrypt(new TextEncoder().encode(JSON.stringify(r)))
  .setProtectedHeader({alg:'RSA-OAEP-256',enc:'A256GCM'}).encrypt(key);
}
