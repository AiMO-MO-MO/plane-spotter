// Position references are airport centers from OurAirports (public domain)
// https://davidmegginson.github.io/ourairports-data/airports.csv and AirNav (ILE, 2TX).
// "fleet" is deliberately narrower than the educational examples. Only published
// training and parachute operator types are eligible for the weak photo hint.
const data = [
 ['GTU','Georgetown Executive Airport','Georgetown',30.678,-97.679,'Flight school','Piper students start with one propeller. Then they learn to fly with two!','P28A PA44','P28A PA44'],
 ['2TX','Salado Airport','Salado',30.922,-97.540,'Grass runway','This runway is made of grass. A Super Cub is an example of a plane that can land on grass.','PA18',''],
 ['T74','Taylor Municipal Airport','Taylor',30.573,-97.443,'Helicopter school','A little R22 has two seats. Can you find its bigger cousin with four seats?','R22 R44','R22 R44'],
 ['ILE','Skylark Field Airport','Skylark Field',31.086,-97.687,'Killeen skydiving','A Skylane can carry skydivers up. Parachutes help them float back down.','C182','C182'],
 ['GRK','Killeen Regional Airport','Killeen Regional',31.067,-97.829,'Airline flights','A little passenger jet can take people from Killeen to Dallas–Fort Worth.','E75L',''],
 ['HLR','Yoakum-Defrenn Army Heliport','Fort Hood',31.139,-97.714,'Army helicopters','Try counting the big rotors. Can you find the helicopter with one at each end?','H47 H60 H64',''],
 ['TPL','Draughon-Miller Central Texas Regional Airport','Temple',31.153,-97.408,'Flying lessons','Both of these school planes have high wings. Can you find the one with two engines?','C172 P06T','C172 P06T'],
 ['BMQ','Burnet Municipal Airport','Burnet',30.739,-98.239,'Museum','The Bluebonnet Airshow has listed Yellow Rose as a visitor. Texas Zephyr is a museum plane here.','',''],
 ['RYW','Lago Vista – Rusty Allen Airport','Lago Vista',30.499,-97.969,'Hill Country school','A Cherokee has wings below the windows. The pilot can look out over the wings.','P28A','P28A'],
 ['EDC','Austin Executive Airport','Austin Executive',30.398,-97.567,'Flying lessons','A Skyhawk is a flying classroom. The teacher can steer from the right seat.','C172','C172'],
 ['AUS','Austin–Bergstrom International Airport','Austin–Bergstrom',30.198,-97.662,'Airline flights','Look for short jets and long ones. Which has little teeth on the backs of the engines?','B738 A321 B789 BCS3',''],
 ['PWG','McGregor Executive Airport','McGregor',31.485,-97.316,'Seen here','Skyhawks have flown here. Sometimes a plane takes off and lands right back at the same airport.','C172',''],
 ['ACT','Waco Regional Airport','Waco Regional',31.611,-97.230,'Airline flights','The E175 can hop from Waco to Dallas–Fort Worth. Its two engines hang under the wings.','E75L',''],
 ['CNW','TSTC Waco Airport','TSTC Waco',31.641,-97.073,'College flight school','Students fly the Piper Pilot 100i. It belongs to the PA-28 family, like this Cherokee.','P28A','P28A'],
 ['HYI','San Marcos Regional Airport','San Marcos',29.893,-97.863,'Museum','The Central Texas Wing looks after seven airplanes. Can you find the one named after a flower?','',''],
 ['BAZ','New Braunfels National Airport','New Braunfels',29.705,-98.042,'Seen here','A Skyhawk has visited here. Look for the long bars that help hold up the wings.','C172','']
];
const codes=s=>String(s).split(' ').filter(Boolean);
export const fields=data.map(([id,airport,town,lat,lon,label,story,examples,fleet])=>({
 id:String(id),airport:String(airport),town:String(town),lat:Number(lat),lon:Number(lon),label:String(label),story:String(story),
 examples:codes(examples),fleet:codes(fleet)
}));
/** @param {import('./planes').Contact} p */
export function nearSchool(p){
 if(p.altitude==null||p.altitude<300||p.altitude>3500||p.speed==null||p.speed<30||p.speed>165)return false;
 return fields.some(f=>f.fleet.includes(p.type)&&Math.hypot((p.lat-f.lat)*111,(p.lon-f.lon)*96)<4);
}
