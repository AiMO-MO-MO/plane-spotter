import base from '@edition';
import {allCards} from './sample-hangar';
import {parseGift,giftState,colors,type Gift} from './gifts';

const page=typeof window==='undefined'?new URL('https://localhost/'):new URL(window.location.href);
const tokenFor=(hash:string)=>hash.startsWith('#g=')?hash.slice(3).split('!')[0]:'';
const token=base.id==='plane-spotter'?tokenFor(page.hash):'';
export const gift=token?parseGift(token,new Set(allCards.map(c=>c.key.slice(6)))):null;
export const invalidGift=base.id==='plane-spotter'&&page.hash.startsWith('#g=')&&!gift;
export let badgeImage='';
export async function prepareBadge(){
 if(!gift?.badge)return;
 const {verifyBadge}=await import('./badge');
 badgeImage=await verifyBadge(gift);
}
export const preview=page.searchParams.has('preview');
const overrides=gift?giftState(gift,preview):undefined;
const edition={...base,...overrides};
export default edition;
// The shared demo gets a first flight too. Never create a synthetic gift
// or another album for a demo visitor. Standalone editions retain their own entry.
export const introduction:Gift|null=gift??(base.id==='plane-spotter'&&!invalidGift?
 {id:base.id,name:'',pilot:'13000',route:5,cards:base.starterCards}:null);
const seenKey=overrides?.seenKey??base.id+'-welcomed';
let dismissed=false;
export function shouldWelcome(){
 if(!introduction||dismissed)return false;
 try{return preview||localStorage.getItem(seenKey)!=='1';}catch{return true;}
}
// Only a deliberate trip Home or reaching the final destination dismisses
// the card. Back, reload, a slow map and an interrupted takeoff do not.
export function markWelcomed(){
 if(!introduction)return;
 dismissed=true;
 if(!preview)try{localStorage.setItem(seenKey,'1');}catch{}
}
const prefix=gift?'g='+token:'';
export const homeURL='./'+(gift?(preview?'?preview':'')+'#'+prefix:'');
export const guideURL='./?explore'+(gift?(preview?'&preview':'')+'#'+prefix:'');
export const guideHash=(view:string)=>prefix?prefix+'!'+view:view;
export const guideView=(hash:string)=>prefix?hash.split('!')[1]||'':hash.slice(1);
export function usePilotIcon(){
 const pilot=document.querySelector('svg.pilot-badge');
 if((!badgeImage&&!pilot)||!gift)return;
 const image=new Image();
 image.onload=()=>{
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const sky=ctx.createLinearGradient(0,0,0,512);
  sky.addColorStop(0,colors[Number(gift!.pilot[3])]);sky.addColorStop(1,'#122f52');
  ctx.fillStyle=sky;ctx.fillRect(0,0,512,512);
  ctx.fillStyle='#ffcd58';
  for(const x of [58,454]){
   ctx.beginPath();ctx.moveTo(x,64);ctx.lineTo(x+8,86);ctx.lineTo(x+28,94);
   ctx.lineTo(x+8,102);ctx.lineTo(x,124);ctx.lineTo(x-8,102);ctx.lineTo(x-28,94);ctx.lineTo(x-8,86);ctx.fill();
  }
  if(badgeImage)ctx.drawImage(image,0,0,512,512);
  else ctx.drawImage(image,-30,21,572,453);
  for(const icon of document.querySelectorAll<HTMLLinkElement>('link[rel="apple-touch-icon"],link[rel="icon"]'))icon.href=canvas.toDataURL();
 };
 image.src=badgeImage||'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(pilot!));
}
export function startEdition(){
 if(base.id!=='plane-spotter')return;
 // Switching gifts in one tab must also switch the in-memory album.
 window.addEventListener('hashchange',()=>{
  if(tokenFor(location.hash)!==token)location.reload();
 });
 if(!gift)return;
 document.title=edition.brand+' '+edition.title;
 const title=document.createElement('meta');
 title.name='apple-mobile-web-app-title';title.content='Captain '+gift.name;
 document.head.append(title);
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',colors[Number(gift.pilot[3])]);
 // A generic start_url would send an installed shortcut back to the demo.
 // Use this document as the shortcut, keeping gift details in the fragment.
 document.querySelector('link[rel="manifest"]')?.remove();
}
