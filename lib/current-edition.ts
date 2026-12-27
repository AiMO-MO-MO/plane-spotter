import base from '@edition';
import {allCards} from './sample-hangar';
import {parseGift,giftState} from './gifts';

const page=typeof window==='undefined'?new URL('https://localhost/'):new URL(window.location.href);
const tokenFor=(hash:string)=>hash.startsWith('#g=')?hash.slice(3).split('!')[0]:'';
const token=base.id==='plane-spotter'?tokenFor(page.hash):'';
export const gift=token?parseGift(token,new Set(allCards.map(c=>c.key.slice(6)))):null;
export const invalidGift=base.id==='plane-spotter'&&page.hash.startsWith('#g=')&&!gift;
export const preview=page.searchParams.has('preview');
const overrides=gift?giftState(gift,preview):undefined;
const edition={...base,...overrides};
export default edition;
export function shouldWelcome(){
 if(!overrides)return false;
 try{return preview||localStorage.getItem(overrides.seenKey)!=='1';}catch{return true;}
}
export function markWelcomed(){
 if(overrides&&!preview)try{localStorage.setItem(overrides.seenKey,'1');}catch{}
}
const prefix=gift?'g='+token:'';
export const homeURL='./'+(gift?(preview?'?preview':'')+'#'+prefix:'');
export const guideURL='./?explore'+(gift?(preview?'&preview':'')+'#'+prefix:'');
export const guideHash=(view:string)=>prefix?prefix+'!'+view:view;
export const guideView=(hash:string)=>prefix?hash.split('!')[1]||'':hash.slice(1);
export function usePilotIcon(){
 const pilot=document.querySelector('svg.pilot-badge');
 if(!pilot)return;
 const image=new Image();
 image.onload=()=>{
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  ctx.fillStyle='#edf6ff';ctx.fillRect(0,0,512,512);
  ctx.drawImage(image,4,56,504,399);
  for(const icon of document.querySelectorAll<HTMLLinkElement>('link[rel="apple-touch-icon"],link[rel="icon"]'))icon.href=canvas.toDataURL();
 };
 image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(pilot));
}
export function startEdition(){
 if(base.id!=='plane-spotter')return;
 // Switching gifts in one tab must also switch the in-memory album.
 window.addEventListener('hashchange',()=>{
  if(tokenFor(location.hash)!==token)location.reload();
 });
 if(!gift)return;
 document.title=edition.brand+' '+edition.title;
 // A generic start_url would send an installed shortcut back to the demo.
 // Use this document as the shortcut, keeping gift details in the fragment.
 document.querySelector('link[rel="manifest"]')?.remove();
}
