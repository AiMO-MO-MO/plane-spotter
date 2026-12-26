// These are roles the design can fill, not a claim about a flight or the aircraft depicted.
// https://www.airbus.com/en/newsroom/press-releases/2020-12-oamtc-air-rescue-starts-fleet-modernization-with-five-airbus-h135
// https://www.bellflight.com/missions/hems-helicopters
// https://www.pilatus-aircraft.com/en/pc-24-air-ambulance
// https://www.af.mil/About-Us/Fact-Sheets/Display/Article/104558/modular-airborne-fire-fighting-system/
// https://www.af.mil/About-Us/Fact-Sheets/Display/Article/1529726/c-17-globemaster-iii/
// https://www.airbus.com/en/products-services/commercial-aircraft/passenger-aircraft/a380
export const adventures=[
 {id:'heroes',name:'Everyday Heroes',cover:'ec45',cards:[
  ['EC45','Flying ambulance','Big back doors let helpers slide a stretcher inside.'],
  ['C130','Fire helper','With a special tank, it can drop a red line of liquid to help slow a fire.'],
  ['A139','Sea rescue','A crew can lower a cable to lift a swimmer out of the sea.'],
  ['PC24','Flying doctor','In Australia, doctors can fly this jet to people far from a hospital.'],
  ['EC35','Mountain rescue','A rescue team can fly right over the snowy hills to help a skier.'],
  ['B429','Hospital hop','A medical team can take a patient from one hospital to another.']
 ]},
 {id:'giants',name:'Giants of the Sky',cover:'a388',cards:[
  ['A388','Two floors','Can you spot two long rows of windows? There are stairs inside!'],
  ['C5','Giant mouth','The nose opens up. A truck can go in the front and out the back!'],
  ['B748','Upstairs pilots','See the bump on top? That’s where the pilots sit.'],
  ['C17','Big ramp','The back opens into a ramp so trucks can drive up into the plane.'],
  ['A359','Curly wings','Trace the long wings to their tips. See how they curve up?'],
  ['B744','Four engines','Count the engines on one wing. Now look for the other two.']
 ]}
] as const;
export type Adventure=typeof adventures[number];
