import type {GuidePlane} from './texas-guide';
// Educational illustrations of a control's main effect, not operating instructions.
// https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/aircraft-rotations/
// https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/helicopter_flying_handbook/hfh_ch03.pdf
export type Lesson=[string,string];
export function cockpitLessons(p:GuidePlane):Lesson[]{
 return [
  ['Airspeed','The needle shows how fast we’re moving through the air.'],
  ['Horizon','Blue is sky. Brown is land. The tiny wings show if we’re tipping.'],
  ['Height','The altimeter tells the pilot how high we are above sea level.'],
  ['Pedals',p.rotors===2?'The pedals help the two big rotors work together to turn the nose.':
   p.rotors?'The pedals change how the little tail rotor pushes. That turns the nose.':
   p.shape==='vision'?'The pedals move panels on the V-tail to point the nose left or right.':
   'The pilot’s feet move the rudder on the tail. That points the nose left or right.']
 ];
}
export type Motion='lift'|'slide'|'turn'|'tilt'|'roll'|'pitch'|'yaw'|'flaps';
export type Move={mode:Motion;word:string;ends:[string,string];hint:string;effect:string};
export function flightLessons(p:GuidePlane):Move[]{
 const tandem=p.rotors===2,vee=p.shape==='vision';
 return p.rotors?[
  {mode:'lift',word:'Lift',ends:['Down','Up'],hint:'Move the lever. Can you fly higher?',effect:'The lift lever tips the blades. More lift takes us up!'},
  {mode:'slide',word:'Slide',ends:['Left','Right'],hint:'Try sliding sideways like a helicopter.',effect:tandem?'Both rotors pull to the same side. We slide that way!':'The rotor tips a little. Now it pulls sideways, too!'},
  {mode:'turn',word:'Turn',ends:['Left','Right'],hint:'Try the pedals. Watch the nose from above.',effect:tandem?'The rotors push sideways in opposite directions to turn the nose.':'The tail rotor changes its push to turn the nose.'},
  {mode:'tilt',word:'Tilt',ends:['Back','Ahead'],hint:'Can you tilt the nose toward the ground?',effect:tandem?'One rotor lifts its end higher. Watch the nose tip!':'The stick tilts the rotor’s lift. That helps us move forward or back.'}
 ]:[
  {mode:'roll',word:'Roll',ends:['Left','Right'],hint:'Try tipping the wings. Watch the gold panels!',effect:'One aileron goes up. The other goes down. See the wings tip?'},
  {mode:'pitch',word:'Pitch',ends:['Down','Up'],hint:'Lift the nose. Now point it down like a nod.',effect:vee?'Panels on the V-tail move together to tip the nose.':'The elevator on the tail helps the nose tip up and down.'},
  {mode:'yaw',word:'Yaw',ends:['Left','Right'],hint:'Try the pedals. Can you point the nose to one side?',effect:vee?'The V-tail panels help point the nose left or right.':'The rudder pushes the tail sideways. The nose turns the other way.'},
  {mode:'flaps',word:'Flaps',ends:['In','Out'],hint:'Look at a wing from the side. Slide out the gold flap.',effect:'Flaps help the wing lift the plane when it flies slowly.'}
 ];
}
