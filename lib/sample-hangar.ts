import {guide} from './texas-guide';
import {heritage} from './heritage.mjs';
import {spotlights} from './spotlights.mjs';
import {cardProfile} from './field-guide';
import type {CollectedPlane} from './collection';

// Guide cards never enter the family's sightings or contribute a photo count.
function make(type:string,registration?:string):CollectedPlane{
 const aircraft=cardProfile({name:'',type,registration});
 return {key:'guide:'+(registration||type),title:aircraft.nickname||aircraft.name,aircraft,count:0,
  identity:registration?'aircraft':'type',aliases:[],photo:null,firstSeen:'',lastSeen:'',history:[]};
}
export const museumCards=heritage.map(h=>make(h.type,h.registration));
const first=['B25','B738','R44','C172','C25B','H60','A320','SR22','AS50','B06','P28A','H47'];
const order=(code:string)=>first.includes(code)?first.indexOf(code):first.length;
const codes=new Set([...guide.map(p=>p.code),...spotlights.keys(),'U2','A388','SR71','B744','B24','C130','C17','F16']);
export const sampleCards=[...codes].sort((a,b)=>order(a)-order(b)).map(type=>make(type,type==='B25'?'N9643C':undefined));
// Keep the starter B-25 once when browsing both the aircraft guide and named Texas planes.
const featured=new Set(sampleCards.map(card=>card.key));
export const allCards=[...sampleCards,...museumCards.filter(card=>!featured.has(card.key))];
