import type {Aircraft,Fix} from './planes';
import type {Speck} from './distant';
export type Sighting={id:string;title:string;capturedAt:string;createdAt?:string;aircraft:Aircraft;track:Fix[];photo:string|null;place?:{lat:number;lon:number;label:string}};
export type CollectedPlane={key:string;aliases:string[];identity:'aircraft'|'type'|'unknown';title:string;aircraft:Aircraft;photo:string|null;count:number;firstSeen:string;lastSeen:string;history:Sighting[]};
const categories=new Set(['JET','PROP','HELI','MIL','VINTAGE','GLID','AIR','SKY','NONE']);
const devilDogRegistration='N9643C',devilDogHex='ad6dc6';
export function aircraftAliases(p:Aircraft):string[]{
 const reg=(p.registration||'').trim().toUpperCase(),hex=(p.hex||'').trim().toLowerCase();
 // The starter card already links these identifiers. A repeat report can have just one.
 if((reg===devilDogRegistration&&!hex)||(hex===devilDogHex&&!reg))
  return ['reg:'+devilDogRegistration,'hex:'+devilDogHex];
 const keys=[];
 if(/^[A-Z0-9-]{3,12}$/.test(reg)&&!['UNKNOWN','NONE','UNAVAILABLE'].includes(reg))keys.push('reg:'+reg);
 if(/^[a-f0-9]{6}$/.test(hex)&&hex!=='000000')keys.push('hex:'+hex);
 return keys;
}
export function findCollected(collection:CollectedPlane[],p:Aircraft){const keys=aircraftAliases(p);return collection.find(c=>keys.length?c.aliases.some(k=>keys.includes(k)):c.key==='type:'+(p.type||'').toUpperCase());}
/** One card per identified airframe. Type-only suggestions never identify an airframe. */
export function collectPlanes(sightings:Sighting[]):CollectedPlane[]{
 const groups:{aliases:Set<string>;rows:Sighting[]}[]=[];
 for(const row of sightings){
  const exact=aircraftAliases(row.aircraft),type=row.aircraft.type?.trim().toUpperCase();
  const keys=exact.length?exact:[type&&!categories.has(type)?'type:'+type:'unknown:'+row.id];
  const matches=groups.filter(g=>keys.some(k=>g.aliases.has(k)));
  const group=matches[0]||{aliases:new Set<string>(),rows:[]};if(!matches.length)groups.push(group);
  for(const other of matches.slice(1)){other.aliases.forEach(k=>group.aliases.add(k));group.rows.push(...other.rows);groups.splice(groups.indexOf(other),1);}
  keys.forEach(k=>group.aliases.add(k));if(!group.rows.some(r=>r.id===row.id))group.rows.push(row);
 }
 return groups.map(g=>{
  // A second shutter press has its own ID even a fraction of a second later.
  const history=g.rows.sort((a,b)=>Date.parse(b.capturedAt)-Date.parse(a.capturedAt)),latest=history[0];
  const aliases=[...g.aliases].sort(),identity=aliases.some(k=>k.startsWith('hex:')||k.startsWith('reg:'))?'aircraft':aliases[0].startsWith('type:')?'type':'unknown';
  const aircraft=Object.assign({},...history.slice().reverse().map(r=>Object.fromEntries(Object.entries(r.aircraft).filter(([,v])=>v!==''&&v!=null)))) as Aircraft;
  // Evidence belongs to one photograph, never to the whole model.
  delete aircraft.matchNote;
  return {key:aliases[0],aliases,identity,title:aircraft.nickname||aircraft.name,aircraft,photo:history.find(r=>r.photo)?.photo||null,count:history.length,firstSeen:history.at(-1)!.capturedAt,lastSeen:latest.capturedAt,history} as CollectedPlane;
 }).sort((a,b)=>Date.parse(b.lastSeen)-Date.parse(a.lastSeen));
}

// Convert a tap on the letterboxed card to source pixels. A nearby isolated dot
// helps little fingers aim, but never changes a saved report or its identity.
export function sightingCrop(width:number,height:number,viewWidth:number,viewHeight:number,
 dot?:Speck,tap?:{x:number;y:number}){
 const fit=Math.min(viewWidth/width,viewHeight/height);
 const side=Math.max(width,height);
 const dx=(dot?.right??0)*side,dy=-(dot?.up??0)*side;
 const tx=tap?tap.x-viewWidth/2:0,ty=tap?tap.y-viewHeight/2:0;
 const nearDot=dot&&(!tap||Math.hypot(tx-dx*fit,ty-dy*fit)<=36);
 const scale=nearDot?Math.max(4,Math.min(24,32/(dot.span*side*fit))):5;
 const units=Math.min(1/fit/scale,width/viewWidth,height/viewHeight);
 const w=viewWidth*units,h=viewHeight*units;
 const x=Math.max(0,Math.min(width-w,(width-w)/2+(nearDot?dx:tx/fit)));
 const y=Math.max(0,Math.min(height-h,(height-h)/2+(nearDot?dy:ty/fit)));
 return {x,y,w,h};
}

// A model starter yields to the first real card of that type. Named aircraft
// require an exact match. Never give separate airframes a shared type alias.
export function withStarters(cards:CollectedPlane[],starters:CollectedPlane[]):CollectedPlane[]{
 const seen=new Set(cards.flatMap(c=>c.aliases));
 const models=new Set(cards.map(c=>c.aircraft.type?.toUpperCase()));
 const remaining=starters.filter(c=>c.identity==='aircraft'
  ?!c.aliases.some(key=>seen.has(key)):!models.has(c.aircraft.type?.toUpperCase()));
 return remaining.length?[...cards,...remaining]:cards;
}

// Carry a model heart onto the first matching photo without changing its identity.
export function favoriteKeys(cards:CollectedPlane[],card:CollectedPlane){
 const keys=card.aliases.length?card.aliases:[card.key];
 if(card.identity!=='aircraft'||!card.aircraft.type||!card.count)return keys;
 const model='type:'+card.aircraft.type.toUpperCase();
 if(cards.some(c=>c.key===model))return keys;
 const first=cards.filter(c=>c.count&&c.aircraft.type===card.aircraft.type)
  .sort((a,b)=>Date.parse(a.firstSeen)-Date.parse(b.firstSeen))[0];
 return first===card?[...keys,model]:keys;
}
