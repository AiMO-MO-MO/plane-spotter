// Typical model configurations. A report identifies a type, not its equipment or modifications.
// FAA ACD October 2024, columns P/Q (prefer equipped span), R, G and F. Last item = sheet row.
// https://www.faa.gov/airports/engineering/aircraft_char_database
// Regional selection uses public airport movement summaries for KAUS, KGTU, KEDC, KGRK,
// KTPL (https://map.flights/airport/KAUS etc.), local training, rescue and heritage fleets.
// Non-ACD references for dimensions and rotor layouts:
// B25 https://www.devildogsquadron.com/PBJs
// P06T https://tecnam.com/wp-content/uploads/2020/06/P2006T-EU-200623-P.pdf#page=6
// H60 https://www.lockheedmartin.com/content/dam/lockheed-martin/rms/documents/black-hawk/26-09010_UH-60M_Brochure_10.6.26.pdf#page=8
// H64 https://rdl.train.army.mil/catalog-ws/view/100.ATSC/9132D7F5-95A6-4723-A29E-B1D4B6F8E3CE-1456490341914/tc3_01x80.pdf#page=154
// H47 https://rdl.train.army.mil/catalog-ws/view/100.ATSC/9132D7F5-95A6-4723-A29E-B1D4B6F8E3CE-1456490341914/tc3_01x80.pdf#page=159
// A169 https://www.easa.europa.eu/en/downloads/18869/en#page=6
// AS50 https://www.airbus.com/sites/default/files/2025-01/master-ground-rescue-booklet-h125.pdf#page=3
// B06 https://firewebext.ffm.vic.gov.au/BurnsToday/sau/SAU_External/documents/Aircraft%20Identification%20Reference%20%28updated%202014%29.pdf#page=10
// R44 https://www.helis.com/database/model/R44-Raven/
// B407 https://data.ntsb.gov/Docket/Document/docBLOB?FileExtension=pdf&FileName=OPSHPFactual_Formatted_9-Rel.pdf&ID=8668223#page=8
// https://www.si.edu/object/north-american-b-25j-20-nc-tb-25n-mitchell-carol-jean%3Anasm_A19860003000
// https://cessna.txtav.com/en/piston/cessna-skyhawk
type Shape='liner'|'rear'|'vision'|'mitchell'|'twin'|'twinHigh'|'low'|'high'|'heli'|'tandem';
type Power='Piston'|'Jet'|'Turboprop'|'Turboshaft';
type Row=[code:string,name:string,shape:Shape,spanFt:number,lengthFt:number,engines:number,power:Power,clue:string,blades:number,faaRow:number];
// For rotorcraft the span is the diameter of one main rotor, and length is unused.
const entries:Row[]=[
 ["B738","Boeing 737-800","liner",117.4,129.5,2,"Jet","Look under the wings for two engines with slightly flat bottoms.",0,76],
 ["B38M","Boeing 737 MAX 8","liner",117.8,129.7,2,"Jet","Look at the tips of the wings. Each one splits into an up fin and a down fin!",0,61],
 ["B737","Boeing 737-700","liner",117.4,110.3,2,"Jet","This is a short 737. It has one little exit over each wing.",0,75],
 ["E75L","Embraer E175","liner",101.7,106,2,"Jet","Look for the little wings that bend up at the ends of the big wings.",0,237],
 ["A319","Airbus A319","liner",117.5,111,2,"Jet","The A319 has a short body and a round nose. Its wings reach farther than its nose and tail!",0,11],
 ["A320","Airbus A320","liner",117.5,123.3,2,"Jet","One aisle runs down the cabin. Most rows have three seats on each side.",0,12],
 ["A321","Airbus A321","liner",117.5,146,2,"Jet","This long Airbus has room for more rows of seats than an A320.",0,13],
 ["A21N","Airbus A321neo","liner",117.5,146,2,"Jet","Look for the long body and the tall fins that sweep up at the wingtips.",0,6],
 ["B739","Boeing 737-900","liner",117.4,138.2,2,"Jet","Follow the row of windows. This is the longest member of the older 737 Next Generation family.",0,77],
 ["A20N","Airbus A320neo","liner",117.5,123.3,2,"Jet","The word neo means this A320 design has a newer choice of engines.",0,5],
 ["B39M","Boeing 737 MAX 9","liner",117.8,138.3,2,"Jet","The MAX 9 is longer than the MAX 8. Both have split wingtips.",0,62],
 ["BCS3","Airbus A220-300","liner",115.1,127,2,"Jet","On a typical ride, two seats sit on one side of the aisle and three on the other.",0,99],
 ["CRJ9","Bombardier CRJ900","rear",81.5,118.8,2,"Jet","Look by the tail for the engines. This regional jet has a long, slender body.",0,198],
 ["CRJ2","Bombardier CRJ200","rear",68.7,87.8,2,"Jet","This short regional jet tucks an engine on each side of the tail.",0,196],
 ["CRJ7","Bombardier CRJ700","rear",76.3,106.6,2,"Jet","Look for a high tail shaped like a T, just above the engines.",0,197],
 ["B763","Boeing 767-300","liner",167,180.3,2,"Jet","This big wide jet can carry rows of passengers or boxes full of packages.",0,86],
 ["B789","Boeing 787-9 Dreamliner","liner",197.3,206.1,2,"Jet","Look at the back edge of each engine cover. The little points help make the jet quieter.",0,95],
 ["P28A","Piper PA-28 Cherokee","low",35,23.8,1,"Piston","The wings sit under the windows. The wheels stay out while it flies.",0,318],
 ["C172","Cessna 172 Skyhawk","high",36.1,27.2,1,"Piston","Look for a slanted bar under each wing. It helps hold the wing up.",0,137],
 ["SR20","Cirrus SR20","low",38.3,26,1,"Piston","The pilot steers with a little handle beside the seat.",0,371],
 ["SR22","Cirrus SR22","low",38.3,26,1,"Piston","This little plane carries a parachute big enough for the whole airplane.",0,372],
 ["C182","Cessna 182 Skylane","high",36,29,1,"Piston","Look up above the windows for the wings. The pilot has a clear view of the ground.",0,141],
 ["P28R","Piper PA-28 Arrow","low",35.4,24.7,1,"Piston","The Arrow can fold its wheels away after takeoff.",0,320],
 ["PA44","Piper PA-44 Seminole","twin",38.6,27.6,2,"Piston","Pilots use this trainer to learn how to fly with a propeller on each wing.",0,346],
 ["C152","Cessna 152","high",33.2,24.1,1,"Piston","There are just two seats, side by side. An instructor can sit beside a new pilot.",0,132],
 ["C208","Cessna 208 Caravan","high",52.1,37.6,1,"Turboprop","This big prop plane can carry packages to small airports.",0,147],
 ["DA42","Diamond DA42 Twin Star","twin",44.5,28.1,2,"Piston","Look for two propellers and a tall tail shaped like a T.",0,204],
 ["PA38","Piper PA-38 Tomahawk","low",34,23.1,1,"Piston","The little wing on the tail sits right at the top. It looks like a T!",0,345],
 ["C72R","Cessna 172RG Cutlass","high",36.1,27.2,1,"Piston","It looks like a Skyhawk, but it can tuck its wheels inside.",0,181],
 ["S22T","Cirrus SR22 Turbo","low",38.3,26,1,"Piston","A turbo helps its engine breathe when the air gets thinner up high.",0,362],
 ["P06T","Tecnam P2006T","twinHigh",37.4,28.5,2,"Piston","Can you find the two engines up high beside the cabin?",0,0],
 ["C56X","Cessna Citation Excel","rear",56.3,51.8,2,"Jet","The engines sit near the tail, leaving the wings clear.",0,176],
 ["PC12","Pilatus PC-12","low",53.3,47.3,1,"Turboprop","Look for a single propeller in front and a big cargo door on the left.",0,353],
 ["C25A","Cessna Citation CJ2","rear",49.8,47.7,2,"Jet","This little jet has straight wings and two engines way in the back.",0,151],
 ["SF50","Cirrus Vision Jet","vision",38.7,30.7,1,"Jet","Look on top for just one jet engine and a tail shaped like a V!",0,368],
 ["E55P","Embraer Phenom 300","rear",52.2,51.3,2,"Jet","Look for swept wings with little fins at the tips.",0,236],
 ["C25B","Cessna Citation CJ3","rear",53.3,51.2,2,"Jet","Look for two round engines near the tail and a big T above them.",0,152],
 ["C68A","Cessna Citation Latitude","rear",72.3,62.3,2,"Jet","Its wide cabin has a flat floor. People can stand up inside.",0,179],
 ["CL35","Bombardier Challenger 350","rear",68.9,68.6,2,"Jet","Look for a tall T-shaped tail and wings that sweep back.",0,188],
 ["BE20","Beechcraft King Air 200","twin",54.5,43.8,2,"Turboprop","Two turbine engines turn the propellers. Can you spot one on each wing?",0,103],
 ["B350","Beechcraft King Air 350","twin",57.9,46.7,2,"Turboprop","Look for the upturned wingtips and a row of round windows.",0,58],
 ["B25","North American B-25 Mitchell","mitchell",67,52.9,2,"Piston","Look for two tall fins on the tail and two big propellers.",0,0],
 ["H60","Sikorsky H-60 Black Hawk","heli",53.67,0,2,"Turboshaft","Look for a wheel under the tail and two more near the front.",4,0],
 ["H64","Boeing AH-64 Apache","heli",48,0,2,"Turboshaft","Its two crew members sit one behind the other. The back seat is higher.",4,0],
 ["H47","Boeing CH-47 Chinook","tandem",60,0,2,"Turboshaft","Two big rotors turn in opposite directions. It has no little tail rotor!",3,0],
 ["A169","Leonardo AW169","heli",39.76,0,2,"Turboshaft","Crews in Central Texas use this kind of helicopter as a flying ambulance.",5,0],
 ["AS50","Airbus AS350 / H125","heli",35.07,0,1,"Turboshaft","Look for three blades on top and two skids below the cabin.",3,0],
 ["B06","Bell 206 JetRanger","heli",33.3,0,1,"Turboshaft","It lands on two long runners called skids, like a sled.",2,0],
 ["R44","Robinson R44","heli",33,0,1,"Piston","Can you find the big round windows and the long, skinny tail?",2,0],
 ["B407","Bell 407","heli",35,0,1,"Turboshaft","Count the four main rotor blades. A single engine turns them all.",4,0],
];
export const guide=entries.map(([code,name,shape,spanFt,lengthFt,engines,power,clue,blades,faaRow])=>({
 code,name,shape,spanFt,lengthFt,engines,power,clue,blades,faaRow,
 engineText:engines+' '+(power==='Jet'?'turbofan':power==='Piston'?'piston engine':power.toLowerCase())+(engines===1?'':'s'),
 rotors:shape==='tandem'?2:shape==='heli'?1:0
}));
export type GuidePlane=typeof guide[number];
const lookup=new Map(guide.map(p=>[p.code,p]));
// Only equivalent designators. Broad guesses like HELI, PROP and JET stay broad.
const aliases=new Map(Object.entries({AH64:'H64',CH47:'H47',UH60:'H60',B206:'B06',E175:'E75L',P2006T:'P06T',H125:'AS50',AS350:'AS50',AW169:'A169'}));
export function guidePlane(type?:string){
 const key=type?.trim().toUpperCase()||'';
 return lookup.get(aliases.get(key)??key);
}
export function partLessons(p:GuidePlane):[string,string][]{
 const span='About '+Math.round(p.spanFt)+' feet';
 if(p.rotors){
  const tandem=p.rotors===2;
  return [
   [tandem?'Rotors':'Rotor',tandem?'Two big rotors, each with '+p.blades+' blades. They spin in opposite directions!':'Count the '+p.blades+' blades on top. They spin to lift the helicopter.'],
   ['Size',span+' across! That’s how wide the circle of spinning blades is.'],
   [tandem?'Cabin':'Cockpit',tandem?'The long cabin has room for people and big loads. A ramp opens at the back.':p.code==='H64'?'The crew sits in a line. The back seat is high so both people can see.':'The pilot looks through the front windows to find a clear place to land.'],
   [tandem?'Ramp':'Tail boom',tandem?'The back opens like a big door. Cargo can roll up the ramp.':'The long tail holds the little rotor far behind the big one. It helps point the nose.']
  ];
 }
 const jet=p.power==='Jet',twin=p.engines===2;
 const drive=jet?p.shape==='vision'?'One jet engine sits on top. Air shoots out the back to move the plane forward.':
  p.shape==='rear'?'Two engines sit beside the tail. Find one on each side.':'Two engines hang under the wings. Air goes in the front and rushes out the back.':
  p.shape==='mitchell'?'Two propellers with three blades each. Can you count all six blades?':
  twin?'One propeller on each wing pulls the plane through the air.':
  p.code==='C172'?'This Skyhawk has two blades on its nose. They spin to pull the plane forward.':'One propeller on the nose pulls the plane through the air.';
 return [
  [jet?(twin?'Engines':'Engine'):(twin?'Props':'Propeller'),drive],
  ['Wings',span+' from tip to tip. '+(p.shape==='high'||p.shape==='twinHigh'?'The wings sit above the windows!':p.shape==='liner'?'The wings sweep back toward the tail.':'Air flowing past the wings helps lift the plane.')],
  [p.shape==='mitchell'?'Twin tails':p.shape==='vision'?'V-tail':'Tail',p.shape==='mitchell'?'Two tall fins help the nose stay pointed straight ahead.':p.shape==='vision'?'The two sloping fins make a V. They help the pilot steer up, down and sideways.':'The tail helps the plane stay steady. The pilot can move parts of it to steer.'],
  ['Cockpit',p.shape==='mitchell'?'Two pilots can sit side by side behind these windows.':'The pilot looks through the front windows. Can you find the cockpit?']
 ];
}
