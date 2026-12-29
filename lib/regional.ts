// Workshop only. Broad editorial themes, never live airport inventories or
// evidence for the identifier. Return catalog IDs only, never place data.
type Point={lat:number;lon:number};
const themes={
 hub:['B789','E75L','A321','B738'],
 coast:['DHC6','A139','C208','AS50'],
 mountain:['EC35','PC12','C182','PA18'],
 history:['P51','C47','T6','ST75'],
 training:['C172','P28A','R44','DA42'],
 texas:['N9643C','PA44','R22','H47'],
 cargo:['B763','B748','C208','C130'],
 islands:['DHC6','B789','AS50','C208'],
 water:['DHC2','C206','B738','B407'],
};
// Approximate metro centers for choosing activities, never navigation.
const regions:[string,number,number,keyof typeof themes][]=[
 ['Central Texas',30.65,-97.66,'texas'],['Dallas–Fort Worth',32.9,-97,'hub'],
 ['Houston',29.8,-95.35,'coast'],['San Antonio',29.42,-98.49,'history'],
 ['New York',40.73,-73.95,'hub'],['Boston',42.36,-71.06,'coast'],
 ['Philadelphia',39.95,-75.17,'hub'],['Washington',38.9,-77.04,'history'],
 ['Atlanta',33.75,-84.39,'hub'],['Miami',25.76,-80.19,'coast'],
 ['Orlando',28.54,-81.38,'training'],['Tampa',27.95,-82.46,'coast'],
 ['Nashville',36.16,-86.78,'training'],['Memphis',35.15,-90.05,'cargo'],
 ['Louisville',38.25,-85.76,'cargo'],['Chicago',41.88,-87.63,'hub'],
 ['Minneapolis',44.98,-93.27,'water'],['Detroit',42.33,-83.05,'hub'],
 ['St. Louis',38.63,-90.2,'history'],['Kansas City',39.1,-94.58,'training'],
 ['Denver',39.74,-104.99,'mountain'],['Salt Lake City',40.76,-111.89,'mountain'],
 ['Seattle',47.61,-122.33,'water'],['Anchorage',61.22,-149.9,'water'],
 ['Portland',45.52,-122.68,'mountain'],['Bay Area',37.65,-122.23,'hub'],
 ['Los Angeles',34.05,-118.24,'hub'],['San Diego',32.72,-117.16,'coast'],
 ['Phoenix',33.45,-112.07,'training'],['Las Vegas',36.17,-115.14,'mountain'],
 ['Oʻahu',21.38,-157.95,'islands'],['Maui',20.8,-156.33,'islands'],
];
function nearby(stops:Point[]){
 const found=new Set<typeof regions[number]>();
 for(const p of stops){
  let best=105,match;
  for(const region of regions){
   const km=111.195*Math.hypot(p.lat-region[1],(p.lon-region[2])*Math.cos(p.lat*Math.PI/180));
   if(km<best){best=km;match=region;}
  }
  if(match)found.add(match);
 }
 return [...found];
}
export function localPacks(stops:Point[]){return nearby(stops).map(([name])=>name);}
export function localCards(stops:Point[],existing:string[]):string[]{
 const packs=nearby(stops).map(r=>themes[r[3]]);
 if(!packs.length||!existing.length)return [...existing];
 const cards=new Set([existing[0]]);
 // Round-robin so a four-stop trip gets a plane from each region.
 for(let i=0;i<4;i++)for(const pack of packs)cards.add(pack[i]);
 return [...new Set([...cards,...existing])].slice(0,12);
}
