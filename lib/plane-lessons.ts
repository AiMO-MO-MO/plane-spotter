import type {Aircraft} from './planes';


type Lesson=[string,string,string];
// These describe a design, never the mission flown by the aircraft in a photo.
const models:Record<string,Lesson>={
 U2:['The Dragon Lady carries cameras high above the clouds.','Look for long, skinny wings and a little bubble over the pilot.','Those long wings help it glide. A pilot in a car helps the flying pilot judge how close the wheels are to the ground.'],
 A388:['The A380 carries people across oceans. Stairs join its two floors.','Look for two rows of windows and two big engines under each wing.','Its wide wings make lift as air flows past. Flaps slide out to help it slow down for landing.'],
 SST:['Concorde was a passenger plane that flew faster than sound.','See the pointy nose and the big triangle made by its wings?','Concorde could tilt its nose down so the pilots could see the runway.'],
 H60:['A Black Hawk can take a rescue team to someone who needs help. Its big doors slide open.',
 'Look for two wheels near the front and a little wheel way back by the tail.',
 'The big rotor lifts the helicopter. The little rotor on the tail keeps the cabin from spinning around!'],
 B25:['B-25s first flew long ago. Today you can see some at air shows.',
 'Find the two tail fins. They look like bookends, one on each end of the tail.',
 'The wings lift the airplane as it moves through the air. Little panels on the wings help it turn.'],
 B24:['This big plane could carry heavy loads over long stretches of ocean.',
 'Count the engines. There are two on each wing and two tall fins at the back.',
 'Its long wings help lift a heavy airplane into the sky.'],
 B738:['A 737 takes travelers from city to city. Their bags ride in a room under their feet.',
 'Follow the little windows from the pointy nose all the way back to the tail.',
 'Look at a picture of a landing jet. Panels called flaps slide out to help the airplane fly slowly.'],
 A320:['A whole crowd can fly together in an A320. One aisle runs between the seats.',
 'Look for the rounded nose and the black cockpit windows above it. Can you find the front wheel?',
 'The pilot moves a small stick beside the seat. Computers send the message to moving parts on the wings and tail.'],
 C172:['Lots of pilots learn to fly in a Skyhawk. A teacher can sit right beside the new pilot.',
 'Look for a slanted bar under each wing. It helps hold the wing up.',
 'The propeller pulls the plane along. With the wings overhead, the pilot can look down at the ground.'],
 C25B:['This little jet takes a small group of people on trips. It can fly high above many clouds.',
 'Look near the tail for two round engines. The wings have no engines hanging underneath!',
 'Air shoots out the back of the engines and pushes the jet forward. Look for a big T at the top of the tail.'],
 SR22:['A small group can fly together in this little propeller plane.',
 'The wings sit below the windows. Look for smooth covers around the wheels.',
 'A big parachute inside the plane can help the whole airplane float down.'],
 R44:['People ride in these helicopters to see the world from above. The big windows give a wide view.',
 'Look for a round glass nose, a skinny tail and two long runners called skids.',
 'The pilot can tilt the rotor to fly forward, backward or even sideways.'],
 AS50:['Mountain rescue crews use these helicopters to reach people far from roads.',
 'Look for three blades on top. When they spin fast they look like one big circle.',
 'The rotor can lift the helicopter straight up. One even landed on Mount Everest, the tallest mountain above sea level!'],
 B06:['The JetRanger can carry a pilot and a few passengers on a sightseeing trip.',
 'Look for two long blades on top and a pair of skids like sled runners underneath.',
 'A small engine spins the rotor above the seats. Those spinning wings hold the helicopter up, even when it stays in one spot.']
};
const families:Record<string,Lesson>={
 jet:['Jets can carry people or cargo over long distances.','Look for round engine openings below the wings or near the tail.','Jet engines push air backward. That sends the airplane forward.'],
 prop:['Small prop planes can help pilots learn to fly or get to little airports.','Can you see a spinning circle in front of the engine?','A propeller is like a little set of wings that spin to move the airplane.'],
 helicopter:['Helicopters can reach places with no runway.','Look for the long blades above the cabin. Together they make a rotor.','The rotor pushes air down. That lifts the helicopter and lets it hover.'],
 vintage:['People restore old airplanes so we can see how flying has changed.','Look at the wings and tail. How many propellers can you count?','The turning propellers pull the airplane through the air so its wings can lift it.'],
 military:['Some military planes carry supplies. Others help search for people.','Look at the tail fins and the shape of the wings.','Moving parts on the wings let the pilot tip the airplane into a turn.'],
 glider:['A glider can travel a long way on rising air.','Look for very long, narrow wings.','Warm air rises like an elevator. The pilot can circle in that air to climb.'],
 unknown:['Pilots use the shape of an aircraft to recognize it from far away.','Start at the nose and look all the way back to the tail. Can you find the windows?','Wings make lift as air moves past them. On helicopters, the wings spin!']
};
export function lessonFor(plane:Aircraft,family:string):Lesson {
 const code=plane.registration==='N9643C'?'B25':plane.registration==='N24927'?'B24':plane.type||'';
 const lesson=Object.hasOwn(models,code)?models[code]:Object.hasOwn(families,family)?families[family]:families.unknown;
 if(plane.registration==='N9643C')return ['Devil Dog lives in Georgetown, Texas. Volunteers care for this 1945 airplane and fly it at air shows.',lesson[1],lesson[2]];
 return lesson;
}
