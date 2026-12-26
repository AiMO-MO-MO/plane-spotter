import type {GuidePlane} from './texas-guide';

// Typical passenger rows, never the seating manifest or a claim about a
// particular flight. Cargo and first class layouts can be quite different.
// https://www.delta.com/us/en/aircraft/bombardier/crj-900
// https://www.delta.com/us/en/aircraft/airbus/a220-300
// https://www.delta.com/us/en/aircraft/embraer/erj-175
// https://www.aerolopa.com/nh-76p
// https://www.united.com/en/us/fly/company/aircraft/boeing-787-9.html
// https://www.grc.nasa.gov/www/k-12/BGA/Mike/airplane_parts_act.htm
const cabins=new Map<string,number[]>();
for(const [codes,row] of [
 ['B737 B738 B739 B38M B39M A319 A320 A321 A20N A21N',[3,3]],
 ['E75L CRJ2 CRJ7 CRJ9',[2,2]],['BCS3',[2,3]],
 ['B763',[2,3,2]],['B789',[3,3,3]]
] as const)for(const code of codes.split(' '))cabins.set(code,[...row]);

export function jetTour(p:GuidePlane){
 const row=cabins.get(p.code);
 if(!row)return;
 const total=row.reduce((n,v)=>n+v,0),wide=row.length===3;
 const views:[string,string][][]=[
  [
   ['Cockpit','The pilots sit up front. Their big windows help them see the runway.'],
   ['Wheels','The wheels roll on the runway. After takeoff they tuck up inside the plane.'],
   ['Engines',p.shape==='rear'?'One engine on each side of the tail! The other one is hiding on the far side.':'One engine hangs under each wing. Air rushes out the back and pushes the jet forward.'],
   ['Rudder','This piece swings left and right to help point the nose. Try turning your head like that!']
  ],
  [
   ['Seats','Count the seats in this row. A row on this jet can fit '+total+' people!'],
   [wide?'Aisles':'Aisle',wide?'Two paths run between the seats. Can you find the seats in the middle?':'The aisle is a path down the plane. It’s just wide enough for the snack cart.'],
   ['Windows','The little windows have rounded corners. Which seat would you pick to see the clouds?'],
   ['Bins','Look above the seats! The doors close to keep little bags tucked away.']
  ],
  [
   ['Wingspan','About '+Math.round(p.spanFt)+' feet from tip to tip! Air flowing past the wings helps lift the plane.'],
   ['Flaps','Both flaps move down to help the wings lift the plane when it flies slowly.'],
   ['Ailerons','One goes up and the other goes down. Stretch out your arms and tip like the wings!'],
   ['Elevators','These little panels on the tail help tip the nose up and down. Can you nod like that?']
  ]
 ];
 return {row,views};
}
