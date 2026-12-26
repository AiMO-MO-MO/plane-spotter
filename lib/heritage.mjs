// Public museum aircraft only. Source IDs are CAF catalog pages at
// https://commemorativeairforce.org/aircraft/{id}. A unit is a caretaker,
// never evidence that an aircraft is airborne or even at the field today.
// Burnet collections: https://www.highlandlakessquadron.com/aircraft
// San Marcos: https://www.centraltexaswing.org/ourfleet
const rows = [
 ['N9643C','B25','Devil Dog','Georgetown',6,'Look for dark blue paint and two tall tails. Volunteers keep this 1945 plane flying.'],
 ['N25YR','B25','Yellow Rose','San Marcos',5,'Look for the rose by the nose. Volunteers spent four years bringing this B-25 back to life.'],
 ['N47TB','C47','That’s All, Brother','San Marcos',165,'This plane led a huge group of planes across the sea on D-Day in 1944.'],
 ['N6968','P39','Miss Connie','San Marcos',19,'Miss Connie once stood on display at a high school in New Mexico. Imagine a plane at your school!'],
 ['N375VU','BE18','Lone Star Lady','San Marcos',164,'Two engines and two tail fins! This little transport belongs to the Twin Beech family.'],
 ['N61BT','BT13','Slow Poke','San Marcos',205,'The teacher sat behind the student. They practiced talking on the radio and using the flaps.'],
 ['N3646G','T6','Red Tail','San Marcos',161,'A flying classroom for advanced pilots. Its big wheels tuck away after takeoff.'],
 ['N5435A','C310','U-3A Administrator','San Marcos',144,'A little twin that carried people and small packages. Its family replaced bigger C-45s.'],
 ['N346AB','C47','Texas Zephyr','Burnet',208,'This museum plane is named for the west wind. It was built in Oklahoma in 1945.'],
 ['N7024C','T6','Navy Texan','Burnet',87,'The Navy called this kind of Texan an SNJ. Its long glass roof covers two seats.'],
 ['N444AC','NAVI','L-17 Navion','Burnet',119,'This little plane helped people carry messages. A big sliding canopy opens over the seats.'],
 ['N6072C','PT19','Cornell','Burnet',70,'Built in Canada as a PT-26 in 1942, it now looks like a PT-19 with open seats.'],
 ['N24927','B24','Diamond Lil','Dallas',3,'Built in 1941, this giant has four propellers and a fin at each end of its tail.'],
 ['N529B','B29','FIFI','Dallas',10,'A round tunnel joins two cabins inside this giant. Crew members could crawl through it!'],
 ['N6253C','T6','Nella','Dallas',160,'Women learned to fly this very plane in Texas. Its name comes from their mascot, Fifinella.'],
 ['N151ZE','C47','Ready 4 Duty','Lancaster',156,'This plane flew all the way to Greenland and Iceland. Can you imagine flying over so much ice?'],
 ['N240P','A26','Night Mission','Fort Worth',14,'Its main wheels fold into the pods behind its two engines. Can you find the little nose wheel?'],
 ['N70GA','BE18','Bucket of Bolts','Fort Worth',146,'This is a cousin of Lone Star Lady. Both have a little wheel under the tail.'],
 ['N92879','SB2C','The Beast','Houston',17,'Its wings fold up so more planes can park together on a ship.'],
 ['N9790Z','T6','Ace in the Hole','Houston',80,'This Texan has a round engine with cylinders arranged like petals on a flower.'],
 ['N211RF','T6','Ole Yeller','San Antonio',162,'An instructor and a student could each steer this plane from their own seat.']
];
export const heritage=rows.map(([registration,type,nickname,town,source,story])=>({
 registration:String(registration),type:String(type),nickname:String(nickname),town:String(town),source:Number(source),story:String(story)
}));
const tails=new Map(heritage.map(h=>[h.registration,h]));
const compatible=new Map([['FA62','PT19'],['VALI','BT13'],['DC3','C47'],['C45','BE18'],['SNJ','T6'],['AT6','T6'],['PT26','PT19'],['L17','NAVI'],['A26B','A26']]);
/** @param {{registration?:string,type?:string,hex?:string}} p */
export function museumPlane(p){
 const reg=(p.registration||'').trim().toUpperCase(),type=(p.type||'').trim().toUpperCase();
 const dog=p.hex?.toLowerCase()==='ad6dc6';
 if(dog&&reg&&reg!=='N9643C')return;
 const record=tails.get(reg||(dog?'N9643C':''));
 if(record&&(!type||type===record.type||compatible.get(type)===record.type))return record;
}
