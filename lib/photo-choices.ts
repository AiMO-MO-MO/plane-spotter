import {nearSchool} from './central-texas.mjs';
import type {Contact} from './planes';
import type {SkyKind} from './sightline';

export type Visual = {type:string;score:number;confirmedShape?:boolean;needsDirection?:boolean};
export type Guess = {type:string;contact?:Contact;score:number};
export const broadNames:Record<string,string>={MIL:'Military plane',VINTAGE:'Vintage plane',HELI:'Helicopter',JET:'Jet plane',PROP:'Prop plane',SKY:'Mystery plane'};

// Internal evidence score, not a calibrated probability. Never put it in a card or photo.
export function bestGuess(visuals:Visual[],traffic:Contact[],at:number,family:(type:string)=>string,alignment=new Map<string,number>(),alignedKind?:SkyKind|null,aimed=false):Guess {
 const background=Math.max(0,...visuals.filter(v=>v.type==='NONE').map(v=>v.score));
 const [first,next]=visuals.filter(v=>v.type!=='NONE').filter(v=>v.type&&Number.isFinite(v.score)&&v.score>0).sort((a,b)=>b.score-a.score);
 const visual=first?.score>=.055?first:undefined;
 // A nearby flight alone does not establish what is in a photograph.
 const scenery=visuals.reduce((n,v)=>n+(v.type==='NONE'?v.score:0),0);
 if(!visual||background>=visual.score*.78||scenery>.49||(scenery>.28&&visual.score<.14))return {type:'SKY',score:0};
 const group=family(visual.type);
 // An unresolved shape only supports a type when one flight lines up very
 // closely. A second plausible flight, a bird or scenery must never earn a tail.
 if(visual.type==='AIR'){
  const options=traffic.filter(c=>Number.isFinite(c.positionAt)&&Math.abs(c.positionAt!-at)<=20&&
   (alignment.get(c.hex)??0)>=14&&Math.hypot(c.distance,Math.max(0,c.altitude??0)*.0003048)<=12);
  // An unresolved aircraft shape and several tightly aligned, fresh
  // tracks can agree on a category even if the models are different.
  // Check the wider cone for unknown or conflicting traffic as well.
  if(alignedKind&&options.length>1&&options.every(c=>c.type&&family(c.type)===alignedKind)&&
     options.some(c=>(alignment.get(c.hex)??0)>=22&&Math.abs(c.positionAt!-at)<=15))
   return {type:alignedKind,score:18};
  const only=options[0];
  if(options.length!==1||alignedKind!==undefined&&(!alignedKind||alignedKind!==family(only.type))||!only.type||!family(only.type)||(alignment.get(only.hex)??0)<22||
    Math.abs(only.positionAt!-at)>15)return {type:'SKY',score:0};
  return {type:only.type,score:36};
 }
 const clear=visual.score>=.20&&visual.score>=(next?.score??0)*1.8;
 const candidates=traffic.flatMap(contact=>{
  const seconds=Math.abs((contact.positionAt??NaN)-at);
  const range=Math.hypot(contact.distance,Math.max(0,contact.altitude??0)*.0003048);
  if(!contact.type||!Number.isFinite(seconds+range)||seconds>120||range>12)return [];
  const angle=alignment.get(contact.hex)??0;
  if(angle<=-90||seconds>45&&angle<=0)return [];
  const same=visual.type===contact.type;
  const similar=!!group&&group===family(contact.type);
  if(!same&&!similar)return [];
  // A distinctive shape cannot be replaced by an unrelated member of its family.
  if(visual.confirmedShape&&!same)return [];
  if(visual.needsDirection&&(angle<13||seconds>30))return [];
  const proximity=40*Math.max(0,1-range/10);
  const timing=20*Math.max(0,1-seconds/60);
  const evidence=same?(clear?40:26):13;
  return [{contact,range,seconds,same,similar,points:proximity+timing+evidence+angle,angle}];
 }).sort((a,b)=>b.points-a.points);
 const [best,runner]=candidates;
 if(best){
  // An AR selection can break a tie in the score without adding any
  // photographic detail. Keep a shared model or family, never a tail.
  const overlaps=traffic.filter(c=>c.hex!==best.contact.hex&&
   Math.abs((c.positionAt??NaN)-at)<=30&&(alignment.get(c.hex)??0)>=13&&
   Math.hypot(c.distance,Math.max(0,c.altitude??0)*.0003048)<=12&&
   (!c.type||!family(c.type)||family(c.type)===group));
  if(best.angle>=13&&overlaps.length){
   if(visual.needsDirection)return {type:'SKY',score:0};
   if(clear&&visual.type!==group&&best.same)return {type:visual.type,score:40};
   if(overlaps.every(c=>c.type===best.contact.type))return {type:best.contact.type,score:32};
   return group?{type:group,score:25}:{type:'SKY',score:0};
  }
  const margin=runner?best.points-runner.points:100;
  const score=Math.min(99,Math.max(0,Math.round(best.points-Math.max(0,12-margin))));
  if(visual.needsDirection){
   if(margin<12||best.range>10||score<45||runner&&runner.angle>=13)return {type:'SKY',score:0};
   return {type:best.contact.type,score:Math.min(score,55)};
  }
  // Similar nearby planes are evidence for the model, not for a particular tail.
  const supported=clear&&visual.type!==group&&best.same&&score>=72&&best.range<7;
  const directed=best.angle>=13&&score>=65&&best.seconds<=30&&visual.score>=.11&&(best.same||visual.type===group);
  if((supported||directed)&&best.seconds<=45&&margin>=10)
   return {type:best.contact.type,contact:best.contact,score};
  // A published fleet can support a model for a clearly seen category just
  // outside the 6 km cutoff. Never give it a tail or bypass a weak-image gate.
  if(aimed&&!runner&&clear&&visual.type===group&&best.range>=6&&best.range<7&&best.angle>=10&&best.angle<13&&
     best.seconds<=10&&best.points>=45&&nearSchool(best.contact)&&
     !traffic.some(c=>c.hex!==best.contact.hex&&Math.abs((c.positionAt??NaN)-at)<=30&&c.distance<=12&&(alignment.get(c.hex)??0)>=0))
   return {type:best.contact.type,score:Math.min(45,score)};
  if(best.points>=39&&(best.range<6||best.angle>=13&&best.range<10&&best.seconds<=25)&&(best.same||visual.type===group||!clear||group==='VINTAGE')){
   const type=best.contact.type;
   if(margin<10&&runner&&runner.contact.type!==type){
    if(family(type)===family(runner.contact.type)&&family(type))return {type:family(type),score};
    return {type:'SKY',score:0};
   }else return {type,score};
  }
 }
 // Rotorcraft silhouettes rarely distinguish a particular model on their own.
 if(visual.needsDirection)return {type:'SKY',score:0};
 if(group==='HELI'&&!visual.confirmedShape)return {type:'HELI',score:30};
 if(clear)return {type:visual.type,score:Math.round(40+20*Math.min(1,visual.score))};
 if(group&&(visual.score>=.1||next&&family(next.type)===group))return {type:group,score:25};
 return {type:'SKY',score:0};
}

// A scene classifier can call the same tiny patch AIR or give a weak
// category. It must not bypass a missing or ambiguous shutter-time match.
export function resolveSighting(initial:Guess,distant:Guess|undefined,visual:{type:string;quality:number}|null,
 tiny:boolean,family:(type:string)=>string):Guess{
 const kind=(type:string)=>Object.hasOwn(broadNames,type)?type:family(type);
 const unclear=!visual||visual.type==='SKY'||visual.type==='AIR';
 const compatible=unclear||!!distant&&!!kind(distant.type)&&kind(distant.type)===kind(visual.type);
 if(tiny&&(unclear||visual.quality<.16)){
  return distant&&compatible?distant:{type:'SKY',score:0};
 }
 if(initial.type==='SKY'&&distant&&compatible&&(unclear||visual.quality<.16))return distant;
 if(tiny&&visual){
  // Proximity alone can never upgrade a category to a specific model.
  if(distant&&compatible&&Object.hasOwn(broadNames,visual.type))return distant;
  if(visual.quality>=.8)return {type:visual.type,score:initial.score};
  const group=kind(visual.type);
  if(visual.quality>=.2&&group&&Object.hasOwn(broadNames,group))
   return {type:group,score:25};
  return {type:'SKY',score:0};
 }
 return initial;
}
