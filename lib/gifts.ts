// Existing v1 passes stay valid. Optional signed badge follows the route.
// Never parse a link as a remote image URL or as raw markup.
import {published} from './gift-address.mjs';
export const giftBase=published.base;
// Numeric slots are printed on previously issued passes. Append, never reorder.
export const routeNames=['Lake Travis','Golden Gate','Grand Canyon','Austin skyline','Oʻahu','Lake Georgetown','Galveston'];
export const skin=['#ffe0c0','#f6bb8a','#cf8651','#985334','#603327'];
export const hair=['#463029','#201f2c','#d8753b','#f3c050','#946038'];
export const colors=['#245ba7','#00847a','#b24457','#7450b6'];
export const styles=['Sweep','Curls','Pigtails','Short'];
export type Gift={id:string;name:string;pilot:string;route:number;cards:string[];tour?:string;badge?:string};
export const flightName=(g:Gift)=>g.tour?'Family flyover':routeNames[g.route];
export function freshId(){
 return Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('');
}
export function validName(text:string){
 return [...text].length<=16&&/^[\p{L}][\p{L}\p{M}’' -]*$/u.test(text)&&text.trim()===text;
}
export function encodeGift(g:Gift){
 const name=btoa(String.fromCharCode(...new TextEncoder().encode(g.name))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 return '1.'+[g.id,name,g.pilot,g.route,g.cards.join('-')].join('.')+(g.tour?'~'+g.tour:'')+(g.badge?':'+g.badge:'');
}
export function parseGift(token:string,allowed:Set<string>):Gift|null{
 if(token.length>2150)return null;
 if(token.includes(':')){
  const [body,badge,...other]=token.split(':');
  if(other.length||!body)return null;
  const gift=parseGift(body,allowed);
  // Allow a truncated copied badge to fall back to the editable cartoon.
  if(gift&&/^[A-Za-z0-9_-]{40,1380}\.[A-Za-z0-9_-]{86}$/.test(badge))gift.badge=badge;
  return gift;
 }
 if(token.includes('~')){
  const [base,tour,...extra]=token.split('~');
  if(extra.length||tour.length>460||!/^[\w-]+\.\.[\w-]+\.[\w-]+\.[\w-]+$/.test(tour))return null;
  const gift=parseGift(base,allowed);
  return gift?{...gift,tour}:null;
 }
 if(token.length>250||!/^[\w.-]+$/.test(token))return null;
 const [version,id,name,pilot,route,codes,...rest]=token.split('.');
 if(version!=='1'||rest.length||!codes||!/^([a-f0-9]{16})$/.test(id)||
  !/^[0-4][0-4][0-3][0-3][01]$/.test(pilot)||!/^\d$/.test(route)||!routeNames[+route])return null;
 const cards=codes.split('-');
 if(cards.length>12||new Set(cards).size!==cards.length||cards.some(k=>!allowed.has(k)))return null;
 try{
  const raw=atob(name.replaceAll('-','+').replaceAll('_','/'));
  const text=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(raw,c=>c.charCodeAt(0)));
  const g={id,name:text,pilot,route:+route,cards};
  return validName(text)&&encodeGift(g)===token?g:null;
 }catch{return null;}
}
export function giftLink(g:Gift,preview=false){
 return giftBase+(preview?'?preview':'')+'#g='+encodeGift(g);
}
export function readPass(input:string,allowed:Set<string>){
 try{
  const url=new URL(input.trim());
  if(!published.accepts(url)||!url.hash.startsWith('#g='))return null;
  return parseGift(url.hash.slice(3).split('!')[0],allowed);
 }catch{return null;}
}
export function giftState(g:Gift,preview:boolean){
 const id=(preview?'preview-':'gift-')+g.id;
 return {id,brand:'Captain '+g.name+'’s',starterCards:g.cards,seenKey:id+'-welcomed'};
}
