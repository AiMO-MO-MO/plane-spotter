import {museumPlane} from './heritage.mjs';
import {spotlights} from './spotlights.mjs';
import {referencePhoto} from './aircraft-reference';
import {planeDiscovery} from './plane-discovery';
import {guidePlane} from './texas-guide';
import {TYPES,type Aircraft} from './planes';

// Representative variants. Cruise specifications are separate from observed ground speeds.
type Spec={name:string;mph:number;feet?:number;seats?:number;engines:number;source:string};
export const examples:Record<string,Spec>={
 C172:{name:'Cessna Skyhawk',mph:143,feet:14000,seats:4,engines:1,source:'https://cessna.txtav.com/en/piston/cessna-skyhawk?values=Skyhawk'},
 B738:{name:'Boeing 737-800',mph:525,seats:189,engines:2,source:'https://www.delta.com/ca/en/aircraft/boeing/737-800'},
 A320:{name:'Airbus A320',mph:525,seats:180,engines:2,source:'https://www.delta.com/ca/en/aircraft/airbus/a320'},
 R44:{name:'Robinson R44 Raven II',mph:125,feet:14000,seats:4,engines:1,source:'https://www.robinsonheli.com/helicopters/r44-raven-ii-clipper-ii'},
 H60:{name:'UH-60M Black Hawk',mph:171,engines:2,source:'https://www.lockheedmartin.com/content/dam/lockheed-martin/rms/documents/black-hawk/26-09010_UH-60M_Brochure_10.6.26.pdf#page=8'},
 AS50:{name:'Airbus H125',mph:157,seats:7,engines:1,source:'https://mediaassets.airbus.com/pm_38_379_379543-7neugrgrhp.pdf#page=2'},
 B06:{name:'Bell 206B JetRanger III',mph:132,seats:5,engines:1,source:'https://rotorair.ch/uploads/1/4/9/4/149427595/bell_206-3_daten_prospekt.pdf#page=8'},
 SR22:{name:'Cirrus SR22',mph:211,feet:17500,engines:1,source:'https://cirrusaircraft.com/wp-content/uploads/2024/01/2025-Show-Brochure.pdf#page=2'},
 C25B:{name:'Citation CJ3 Gen3',mph:479,feet:45000,engines:2,source:'https://cessna.txtav.com/-/media/cessna/files/product-cards/citation/citation_cj3_gen3_product_card.ashx#page=2'},
};
// Seating for airline examples is configuration dependent.
export const seatSources=['https://www.boeing.com/commercial/737ng','https://www.airbus.com/en/products-services/commercial-aircraft/passenger-aircraft/a320-family'];

// Titles and educational copy come from the local guide, including for older saved cards.
export function cardProfile(p:Aircraft):Aircraft{
 const d=planeDiscovery(p);
 const h=museumPlane(p);
 const raw=h?.type||(p.type||'').trim().toUpperCase();
 const model=guidePlane(raw),type=model?.code??(raw==='VALI'?'BT13':raw);
 const extra=spotlights.get(type);
 const spec=Object.hasOwn(TYPES,type)?TYPES[type]:undefined;
 return {...p,type,name:model?.name||extra?.name||spec?.name||d.model||d.label,nickname:d.nickname,
  engines:model?.engineText||extra?.engines||spec?.engines||(type==="B744"?"4 turbofans":undefined),era:spec?.era,
  story:undefined,description:undefined,manufacturer:undefined};
}

// These coordinates are percentages of the full guide photo. The detail
// teaches a part in that picture, without assigning its model to a sighting.
const pictureClues:Record<string,{photo:string;x:number;y:number;find:string;fact:string}>={
 JET:{photo:'B738',x:39,y:46,find:'Find the jet engine.',fact:'It pushes air back to move the jet forward.'},
 PROP:{photo:'C172',x:85,y:60,find:'Find the propeller.',fact:'It spins to pull this plane along.'},
 HELI:{photo:'R44',x:37,y:26,find:'Find the rotor.',fact:'Its spinning blades lift the helicopter.'},
 VINTAGE:{photo:'B25',x:60,y:59,find:'Find the wheel.',fact:'It rolls along the runway at takeoff.'},
 MIL:{photo:'F16',x:31,y:45,find:'Find the cockpit.',fact:'That’s where the pilot sits.'},
 GLID:{photo:'GLID',x:40,y:68,find:'Find the long wing.',fact:'Stretch out your arms and glide!'},
 SKY:{photo:'C172',x:12,y:36,find:'Find the tail.',fact:'The tall fin helps the plane fly straight.'}
};

export function fieldGuide(plane:Aircraft,failed=''){
 const code=plane.type||'';
 const kind=planeDiscovery(plane);
 const example=kind.label==='Business jet'?'C25B':kind.label==='Jumbo jet'?'B744':
  kind.label==='Big jet'?'B789':kind.label==='Military prop'?'C130':
  ({jet:'B738',helicopter:'R44',prop:'C172',glider:'GLID',military:'F16',vintage:'B25',unknown:'C172'} as const)[kind.icon];
 const h=museumPlane(plane);
 const portrait=h&&referencePhoto(h.registration);
 const specific=portrait||referencePhoto(code==='FA62'?'PT19':code==='DC3'?'C47':code);
 const exact=specific&&specific.image!==failed?specific:referencePhoto(example);

 const picture=exact?.image===failed?undefined:exact;
 const info=Object.hasOwn(examples,code)?examples[code]:undefined;
 const clue=Object.hasOwn(pictureClues,code)?pictureClues[code]:undefined;
 const detail=clue&&picture&&referencePhoto(clue.photo)===picture?clue:undefined;
 return {image:picture,info,detail,example:!specific||specific.image===failed||code==='SST'};
}
