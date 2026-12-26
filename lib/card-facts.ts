import type {Aircraft} from './planes';
export type CardFacts={birthYear?:number;topSpeedMph?:number;ceilingFt?:number;kind:string;number:string;fun:string;photo?:{image:string;imageCredit:string;imageLicense:string;imageSource:string};sources:{label:string;url:string}[]};
const b25Sources=[{label:'Devil Dog · build year and home',url:'https://commemorativeairforce.org/aircraft/6'},{label:'PBJ-1J speed specifications',url:'https://devildogsquadron.com/PBJs'},{label:'B-25J service ceiling',url:'https://www.history.navy.mil/content/history/museums/nnam/explore/collections/aircraft/b/b-25j-mitchell.html'}];
export function cardFacts(plane:Aircraft):CardFacts {
 if(plane.registration==='N9643C')return {birthYear:1945,topSpeedMph:275,ceilingFt:24200,kind:'Vintage bomber',number:'001',fun:'Two propellers. One big roar!',photo:{image:'./cards/devil-dog.jpg',imageCredit:'Alan Wilson',imageLicense:'CC BY-SA 2.0',imageSource:'https://commons.wikimedia.org/wiki/File:North_American_B-25J_Mitchell_%E2%80%983%E2%80%99_%E2%80%9CDevil_dog%E2%80%9D_(N9643C)_(49405449562).jpg'},sources:b25Sources};
 if(plane.registration==='N24927')return {birthYear:1941,kind:'Vintage bomber',number:'002',fun:'Count all four propellers!',sources:[{label:'Diamond Lil · aircraft history',url:'https://commemorativeairforce.org/aircraft/3'}]};
 const hints:Record<string,string>={
  SKY:"Wings lift a plane into the sky. Can you stretch your arms like wings?",
  JET:"A jet pushes air backward. That sends the plane forward!",
  PROP:"The spinning blades in front are called a propeller!",
  C172:"Look for wings above the windows. That’s a high-wing plane!",
  C182:"Its wings sit on top so the pilot can look down at the ground.",
  B738:"Look under the wings. Can you spot both jet engines?",
  U2:"Those long wings let the Dragon Lady glide high above the clouds!",
  A388:"Count the rows of windows. There are two whole floors inside!",
  SST:"This is Concorde. It could fly faster than sound!",
  B38M:"Look for the little fins pointing up and down at the wingtips!",
  A320:"The little wingtip fins help the plane save fuel.",
  SR22:"This plane carries a parachute big enough for the whole plane!",
  R44:"Look for the two long blades spinning over the cabin!",
  H60:"Look for four long blades above the cabin!",
  B25:"Look for two tails and two big propellers!",
  B24:"Can you spot the two tails and four engines?",
 };
 const historic=['B25','B24','B17','P51','DC3','C47','T6'].includes(plane.type||'');
 return {kind:historic?'Vintage plane':/H60|AH64|R22|A169/.test(plane.type||'')?'Helicopter':'Flying machine',number:plane.type||'SKY',fun:hints[plane.type||'']||(historic?'A little piece of flying history.':
  plane.type==='HELI'||plane.engines?.includes('turboshaft')?'A helicopter can hover in one place!':
  plane.engines?.includes('turbofan')?'Jet engines push air backward to move the plane forward!':
  plane.engines?.includes('piston')?'A spinning propeller pulls the plane through the air!':'Look for the tail. What shape is it?'),sources:plane.wiki?[{label:'About this plane type',url:plane.wiki}]:[]};
}
