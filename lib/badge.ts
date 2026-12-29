import publicKey from './badge-public.json';
import {base64url} from 'jose';

// Each gift may carry one small, maker-signed WebP icon. No remote URL,
// HTML, full-size portrait or reference photo is accepted as artwork.
export const badgePattern=/^[A-Za-z0-9_-]{40,1380}\.[A-Za-z0-9_-]{86}$/;
export const signature={name:'ECDSA',hash:'SHA-256'};
export const curve={name:'ECDSA',namedCurve:'P-256'};
export const badgeMessage=(id:string,data:string)=>new TextEncoder().encode('pilot-v1/'+id+'/'+data);
export function squareIcon(bytes:Uint8Array){
 if(bytes.length<30||bytes.length>1035)return false;
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const w=v.getUint16(26,true),h=v.getUint16(28,true);
 return v.getUint32(0)===0x52494646&&v.getUint32(4,true)===bytes.length-8&&
  v.getUint32(8)===0x57454250&&v.getUint32(12)===0x56503820&&
  w===h&&w>=40&&w<=144;
}
export async function verifyBadge(g:{id:string;badge?:string}){
 if(!g.badge||!badgePattern.test(g.badge))return '';
 try{
  const [data,sig]=g.badge.split('.');
  const key=await crypto.subtle.importKey('jwk',publicKey,curve,false,['verify']);
  if(!await crypto.subtle.verify(signature,key,new Uint8Array(base64url.decode(sig)),badgeMessage(g.id,data)))return '';
  const bytes=base64url.decode(data);
  return squareIcon(bytes)?'data:image/webp;base64,'+btoa(String.fromCharCode(...bytes)):'';
 }catch{return '';}
}
