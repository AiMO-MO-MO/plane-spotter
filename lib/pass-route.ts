import {base64url,CompactEncrypt,compactDecrypt} from 'jose';
import {checkStops,labels,type Stop} from './family-trip';
export const newRouteKey=()=>base64url.encode(crypto.getRandomValues(new Uint8Array(32)));
export function routeKey(id:string){return 'plane-spotter-pass-'+id;}
export function rememberRouteKey(id:string,key:string){
 try{localStorage.setItem(routeKey(id),key);return true;}catch{return false;}
}
export function savedRouteKey(id:string){
 try{return localStorage.getItem(routeKey(id))||'';}catch{return '';}
}
export async function sealRoute(stops:Stop[],id:string,code:string){
 checkStops(stops);
 const rows=stops.map(s=>[labels.indexOf(s.label),Math.round(s.lat*1e5),Math.round(s.lon*1e5)]);
 // A pair just inside the cutoff can become too close after rounding.
 checkStops(rows.map(([label,x,y])=>({label:labels[label],lat:x/1e5,lon:y/1e5})));
 const body=new TextEncoder().encode(JSON.stringify([id,rows]));
 return new CompactEncrypt(body).setProtectedHeader({alg:'dir',enc:'A256GCM'}).encrypt(base64url.decode(code));
}
export async function openRoute(token:string,id:string,code:string):Promise<Stop[]>{
 if(!/^[\w-]{43}$/.test(code)||token.length>460)throw Error('Check your flight key.');
 const result=await compactDecrypt(token,base64url.decode(code),{keyManagementAlgorithms:['dir'],contentEncryptionAlgorithms:['A256GCM']});
 const [expected,rows]=JSON.parse(new TextDecoder().decode(result.plaintext));
 if(expected!==id||!Array.isArray(rows))throw Error('Wrong pass.');
 const stops=rows.map(([label,x,y])=>({label:labels[label],lat:x/1e5,lon:y/1e5}));
 checkStops(stops);
 return stops;
}
