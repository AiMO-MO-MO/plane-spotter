import {museumPlane} from './heritage.mjs';
import {spotlights} from './spotlights.mjs';
type PlaneIdentity={type?:string;registration?:string;hex?:string;name?:string;nickname?:string;engines?:string};
export type Rarity={tier:'everyday'|'special'|'rare'|'legendary';label:string;stars:number;reason:string};
type Discovery={label:string;icon:'jet'|'prop'|'helicopter'|'vintage'|'military'|'glider'|'unknown';rarity:Rarity|null;nickname?:string;model?:string};
const everyday:Rarity={tier:'everyday',label:'Everyday',stars:1,reason:'A familiar aircraft family in our collector set. Every sighting still counts!'};
const special=(reason:string):Rarity=>({tier:'special',label:'Special',stars:2,reason});
const rare:Rarity={tier:'rare',label:'Rare',stars:3,reason:'A historic aircraft design in our collector set.'};
const legendary=(reason:string):Rarity=>({tier:'legendary',label:'Legendary',stars:4,reason});
const codes=(s:string)=>new Set(s.split(' '));
const airliners=codes('E175 A318 A319 A320 A321 A19N A20N A21N BCS1 BCS3 B731 B732 B733 B734 B735 B736 B737 B738 B739 B37M B38M B39M B3XM B752 B753 E170 E175 E75L E75S E190 E195 E290 E295 E145 E135 CRJ1 CRJ2 CRJ7 CRJ9 CRJX MD80 MD81 MD82 MD83 MD87 MD88 MD90 B712');
const bigJets=codes('A306 A310 A332 A333 A338 A339 A342 A343 A345 A346 A359 A35K B762 B763 B764 B772 B773 B77L B77W B778 B779 B788 B789 B78X MD11 DC10');
const jumbos=codes('B741 B742 B743 B744 B748 B74R B74S A388');
const business=codes('C25A C25B C25C C25M C500 C501 C510 C525 C550 C551 C560 C56X C650 C680 C68A C700 C750 GLF2 GLF3 GLF4 GLF5 GLF6 G150 G200 G280 GA5C GA6C GA7C CL30 CL35 CL60 GLEX GL5T GL7T GL6T F2TH FA10 FA20 FA50 FA7X FA8X FA6X H25B H25C LJ31 LJ35 LJ40 LJ45 LJ55 LJ60 LJ70 LJ75 E50P E55P E550 E545 HDJT SF50 PRM1 BE40 PC24');
const props=codes('SF34 P06T B350 C150 C152 C162 C172 C175 C177 C180 C182 C185 C206 C207 C208 C210 C310 C340 C402 C414 C421 C425 C441 C72R M20P M20T PA18 PA22 PA23 PA24 PA27 PA28 P28A P28B P28R P28T PA30 PA31 PA32 P32R P32T PA34 PA38 PA44 PA46 P46T AA5 DA20 DA40 DA42 DA62 SR20 SR22 S22T BE20 BE30 BE36 BE58 BE60 BE9L BE9T BE10 PC6 PC12 TBM7 TBM8 TBM9 AT43 AT45 AT72 AT75 AT76 DH8A DH8B DH8C DH8D DHC2 DHC3 DHC6 RV6 RV7 RV8 RV9 RV10 RV12');
const helicopters=codes('H47 CH47 H64 UH60 AW169 H125 AS350 H60 AH64 R22 R44 R66 A109 A119 A139 A169 A189 AS50 AS55 AS65 EC20 EC25 EC30 EC35 EC45 EC55 H160 B06 B47 B105 B206 B212 B407 B412 B429 B505 S61 S64 S76 S92');
const historic=codes('P39 NAVI BE18 PT19 FA62 BT13 VALI ST75 J3 SB2C A26 B25 B24 B17 B29 P51 P40 P38 SPIT HURI DC3 C47 T6');
const military=codes('U2 SR71 MIL C130 C30J C17 C5 C5M A400 KC10 K35R KC46 E3TF E6 E8 E2C E2D P8 F15 F16 F18 F22 F35 B52 B1 B2 T38 T6A');
const gliders=codes('GLID ASW20 ASW27 ASW28 AS33 AS34 LS4 LS6 LS8 DG80 DG1T');
const models:Record<string,string>={SF34:'Saab 340 family',A388:'Airbus A380',B744:'Boeing 747-400',B748:'Boeing 747-8',B772:'Boeing 777-200',B77W:'Boeing 777-300ER',A359:'Airbus A350-900',A35K:'Airbus A350-1000',B78X:'Boeing 787-10',B39M:'Boeing 737 MAX 9',C25B:'Cessna Citation CJ3',C56X:'Cessna Citation Excel',C680:'Cessna Citation Sovereign',C68A:'Cessna Citation Latitude',C750:'Cessna Citation X',GLF4:'Gulfstream IV',GLF5:'Gulfstream V',GLF6:'Gulfstream G650',GLEX:'Bombardier Global Express',CL30:'Bombardier Challenger 300',CL35:'Bombardier Challenger 350',E55P:'Embraer Phenom 300',E50P:'Embraer Phenom 100',HDJT:'HondaJet',R44:'Robinson R44',R66:'Robinson R66',B407:'Bell 407',AT76:'ATR 72-600',DH8D:'De Havilland Dash 8-400',B29:'Boeing B-29 Superfortress'};
Object.assign(models,{
 B06:'Bell 206',EC30:'Airbus H130',EC35:'Airbus H135',EC45:'Airbus H145',AS50:'Airbus H125',A139:'Leonardo AW139',A169:'Leonardo AW169',A109:'Agusta A109',B429:'Bell 429',B505:'Bell 505',R22:'Robinson R22',S76:'Sikorsky S-76',S92:'Sikorsky S-92',
 LJ31:'Learjet 31',LJ35:'Learjet 35',LJ40:'Learjet 40',LJ45:'Learjet 45',LJ55:'Learjet 55',LJ60:'Learjet 60',LJ70:'Learjet 70',LJ75:'Learjet 75',C25A:'Cessna Citation CJ2',C25C:'Cessna Citation CJ4',C525:'Cessna Citation CJ1',C560:'Cessna Citation V',C510:'Cessna Citation Mustang',C700:'Cessna Citation Longitude',BE40:'Beechjet 400',SF50:'Cirrus Vision Jet',PC24:'Pilatus PC-24',
 GLF2:'Gulfstream II',GLF3:'Gulfstream III',G150:'Gulfstream G150',G200:'Gulfstream G200',G280:'Gulfstream G280',GA5C:'Gulfstream G500',GA6C:'Gulfstream G600',GA7C:'Gulfstream G700',FA7X:'Dassault Falcon 7X',FA8X:'Dassault Falcon 8X',FA6X:'Dassault Falcon 6X',F2TH:'Dassault Falcon 2000',FA50:'Dassault Falcon 50',CL60:'Bombardier Challenger 600 family',
 E170:'Embraer E170',E75S:'Embraer E175',E190:'Embraer E190',E195:'Embraer E195',E290:'Embraer E190-E2',E295:'Embraer E195-E2',CRJ2:'Bombardier CRJ200',CRJ7:'Bombardier CRJ700',CRJX:'Bombardier CRJ1000',BCS1:'Airbus A220-100',A319:'Airbus A319',A318:'Airbus A318',A332:'Airbus A330-200',A333:'Airbus A330-300',A338:'Airbus A330-800',A339:'Airbus A330-900',B773:'Boeing 777-300',B77L:'Boeing 777-200LR family',B764:'Boeing 767-400',
 C150:'Cessna 150',C152:'Cessna 152',C206:'Cessna 206',C310:'Cessna 310',C414:'Cessna 414',PA46:'Piper PA-46',P46T:'Piper PA-46 turboprop',SR20:'Cirrus SR20',S22T:'Cirrus SR22 Turbo',DA20:'Diamond DA20',DA62:'Diamond DA62',BE36:'Beechcraft Bonanza',BE58:'Beechcraft Baron',BE9L:'Beechcraft King Air 90',TBM8:'Daher TBM 850',TBM9:'Daher TBM 900 family',AT72:'ATR 72',DHC6:'De Havilland Twin Otter'
});


for(const [type,entry] of spotlights)models[type]??=entry.name;
models.FA62='Fairchild Cornell family';models.VALI=models.BT13;
export const radarModelCodes:readonly string[]=Object.keys(models);

/** Collector tiers are curated game ratings, not measured local sighting odds.
 * Use explicit identity/type matches. A callsign, missing type or new tail number
 * cannot establish rarity or prove that an aircraft is a named historic plane.
 */
export function planeDiscovery(plane:PlaneIdentity):Discovery{
 const type=(plane.type||'').trim().toUpperCase();
 const h=museumPlane(plane);
 if(h){
  const model=h.type==='B25'?'North American B-25 Mitchell':h.type==='B24'?'Consolidated B-24 Liberator':models[h.type];
  return {label:'Vintage prop',icon:'vintage',nickname:h.nickname,model,rarity:['N9643C','N25YR','N47TB','N6968','N24927','N529B'].includes(h.registration)?legendary(h.story):rare};
 }
 const model=Object.hasOwn(models,type)?models[type]:undefined;
 if(historic.has(type))return {label:'Vintage prop',icon:'vintage',model,rarity:rare};
 if(jumbos.has(type))return {label:'Jumbo jet',icon:'jet',model,rarity:special('One of the giant aircraft families in our collector set.')};
 if(type==='U2')return {label:'Military plane',icon:'military',model:'Lockheed U-2 Dragon Lady',
  rarity:{...rare,reason:'A distinctive high-altitude aircraft with unusually long wings.'}};
 if(military.has(type))return {label:type==='C130'||type==='C30J'?'Military prop':'Military plane',icon:'military',model,rarity:special('An aircraft family designed for military missions. This does not identify its current operator.')};
 if(type==='VINTAGE')return {label:'Vintage plane',icon:'vintage',rarity:null};
 if(type==='SST')return {label:'Jet plane',icon:'jet',rarity:null};
 if(type==='JET')return {label:'Jet plane',icon:'jet',rarity:null};
 if(type==='PROP')return {label:'Prop plane',icon:'prop',rarity:null};
 if(type==='HELI')return {label:'Helicopter',icon:'helicopter',rarity:null};
 if(['H47','CH47','AH64','H64','H60','UH60'].includes(type))return {label:'Helicopter',icon:'helicopter',model,rarity:special('A distinctive helicopter design.')};
 if(helicopters.has(type))return {label:'Helicopter',icon:'helicopter',model,rarity:everyday};
 if(business.has(type))return {label:'Business jet',icon:'jet',model,rarity:everyday};
 if(airliners.has(type))return {label:'Passenger jet',icon:'jet',model,rarity:everyday};
 if(bigJets.has(type))return {label:'Big jet',icon:'jet',model,rarity:everyday};
 if(props.has(type))return {label:'Prop plane',icon:'prop',model,rarity:everyday};
 if(gliders.has(type))return {label:'Glider',icon:'glider',model,rarity:special('A soaring aircraft family in our collector set.')};
 // Documented engine information can establish a broad kind without guessing
 // from an unfamiliar ICAO code. Unknown kinds keep their rating unset.
 if(/turboprop|piston|radial/i.test(plane.engines||''))return {label:'Prop plane',icon:'prop',model,rarity:null};
 if(/turbofan|turbojet/i.test(plane.engines||''))return {label:'Jet plane',icon:'jet',model,rarity:null};
 if(/turboshaft/i.test(plane.engines||''))return {label:'Helicopter',icon:'helicopter',model,rarity:null};
 return {label:'Mystery plane',icon:'unknown',rarity:null};
}

export function distanceBadge(km:number):{value:string;unit:string;spoken:string}{
 if(!Number.isFinite(km)||km<0)return {value:'?',unit:'miles away',spoken:'Distance unavailable'};
 const miles=km*.621371;
 if(miles<.1)return {value:'< 0.1',unit:'mile away',spoken:'Less than a tenth of a mile away'};
 const value=miles.toFixed(1);return {value,unit:Number(value)===1?'mile away':'miles away',spoken:`${value} ${Number(value)===1?'mile':'miles'} away`};
}
