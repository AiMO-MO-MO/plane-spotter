import type {GuidePlane} from './texas-guide';
import {jetTour} from './jet-tour';

// Pretend flights. Scene numbers refer to the same illustrated parts as the explorer.
type Scene=[part:number,words:string,view?:'cabin'|'row'|'side'|'wing'];
export type Story={title:string;scenes:Scene[]};
const stories=new Map<string,Story>([
 ['H47',{title:'The snowed-in camp',scenes:[
  [0,'Snow hides the road to camp. Our Chinook can help! Here comes a box of warm socks.','cabin'],
  [1,'Slide it up the ramp. Now we have socks AND mittens!','cabin'],
  [2,'Click, click! Two big Xs keep the boxes snug.','cabin'],
  [3,'Ramp shut. The pilots look out for the snowy hill.','cabin'],
  [0,'Whump, whump! Two rotors turn opposite ways. Here come the warm toes!']
 ]}],
 ['C172',{title:'My first lesson',scenes:[
  [0,'I sit beside my teacher in the Skyhawk. Can you point to my seat?','cabin'],
  [0,'The propeller spins. One blade, two blades. Up we go!'],
  [2,'I peek out the side. The cars below look like toys!','cabin']
 ]}],
 ['C152',{title:'Two for takeoff',scenes:[
  [0,'My teacher and me. That fills every seat!','cabin'],
  [1,'Two yokes! My teacher shows me how to tip the wings.','cabin'],
  [1,'I stretch out my arms like the wings. Can you tip yours too?']
 ]}],
 ['B25',{title:'Twos at the air show',scenes:[
  [0,'Two pilots buckle up for the big show.','cabin'],
  [0,'Two propellers spin. Wait for them to stop in the picture. How many blades on each?'],
  [2,'As the B-25 flies away I spot one more pair. Two tall tail fins!']
 ]}],
 ['R44',{title:'The tiny town',scenes:[
  [1,'Two friends hop into the back of our Raven.','cabin'],
  [0,'Two blades spin over our heads. Up we go!'],
  [2,'Through the big windows we spot a tiny red roof. Is that our house?','cabin']
 ]}],
 ['A388',{title:'Upstairs in the sky',scenes:[
  [0,'I climb the stairs. There is a whole second floor of seats!'],
  [1,'My window is over a wing. Two engines on my side. How many on yours?'],
  [3,'Four engines brought us across the sea. Wheels down for landing!']
 ]}],
 ['C130',{title:'A truck gets a lift',scenes:[
  [0,'Our little truck has no wings. Up the back ramp it goes!'],
  [1,'Four propellers pull us along. The truck is flying too!'],
  [3,'Wheels down. Time for the truck to try its own wheels again.']
 ]}],
 ['C5',{title:'The hungry giant',scenes:[
  [0,'A giant nose opens wide. In goes a whole truck!'],
  [1,'The big nose closes. Four engines carry our truck over the hills.'],
  [2,'Can you find the big T? The truck can come out the back below it!']
 ]}]
]);
export function skyStory(code:string,model?:GuidePlane):Story|undefined{
 const custom=stories.get(code);
 if(custom)return custom;
 if(['EC35','EC45','B429','A139'].includes(code))return {title:'A flying ambulance',scenes:[
  [0,'A friend needs a ride to the hospital. Up spins the big rotor!'],
  [2,'The tail helps turn our nose. We spot our friend!'],
  [1,'A little bed fits inside. Our friend can lie down for the ride.']
 ]};
 if(!model)return;
 const tour=jetTour(model);
 if(tour)return {title:'The window seat',scenes:[
  [0,'We find our row. Can you count all '+tour.row.reduce((a,b)=>a+b)+' seats?','row'],
  [2,model.shape==='rear'?'Whoosh! The engines near the tail push us forward.':'Whoosh! One engine under each wing pushes us forward.','side'],
  [2,'I see a little wing panel move. We tip into a turn!','wing'],
  [2,'My window fills with clouds. What shape do you see in your pretend sky?','row']
 ]};
 if(model.rotors)return {title:'The lost kite',scenes:[
  [0,'Our kite blew away! The '+model.blades+' blades above us spin and lift us up.'],
  [3,'The little rotor at the back helps turn our nose. Where did the kite go?'],
  [2,'Through the front window I see a red dot in a tree. Found it!']
 ]};
 return {title:'Follow the river',scenes:[
  [3,'I look out the front windows. Can we follow the river to the sea?'],
  [0,model.power==='Jet'?(model.engines===1?'Whoosh! One jet engine on top pushes us along.':'Whoosh! Two jet engines near the tail push us along.'):model.engines===2?'A propeller on each wing pulls us along.':'The propeller on the nose pulls us along.'],
  [1,'I spread my arms like wings. We tip around the last bend. Hello, ocean!']
 ]};
}
