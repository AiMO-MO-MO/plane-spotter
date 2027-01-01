import {renderToStaticMarkup as render} from 'react-dom/server';
import SkyDiscovery from '../components/sky-discovery';
import PhotoSpotter from '../components/photo-spotter';
import AircraftCard from '../components/aircraft-card';
import {sampleCards} from '../lib/sample-hangar';
import {PilotPanel,RouteSketch,instruments} from '../components/instruments';
import FlightControls from '../components/flight-controls';
import {practiceTrip} from '../lib/airfields';

const sample=sampleCards.find(c=>c.aircraft.type==='C172');
const dots=[['C172',49,6,32],['B738',114,29,275],['R44',218,12,155],['A320',310,33,78],['B25',267,23,202],['SR22',165,18,322],['C25B',8,29,140]]
 .map(([type,bearing,distance,heading],index)=>({
  plane:{...sampleCards.find(c=>c.aircraft.type===type).aircraft,hex:'demo'+index,distance,heading},
  ready:index===0,elevation:17,bearing,height:'2,400 ft'
 }));
const route=practiceTrip(1,'prop','C172');
const p=route.fixes[38],path={fixes:route.fixes,p,practice:true,mode:'cockpit',kind:'prop'};
const shot='./cards/fleet/c172.webp';
export const shots={
 snap:render(<div className="app quick-camera-app"><PhotoSpotter camera={{state:'ready',zoom:{digital:1,zoom:2}}}/></div>)
  .replace(/<video[^>]*><\/video>/,'<img class="sample-plane" src="'+shot+'" alt=""/>'),
 radar:render(<SkyDiscovery feature={dots[0]} dots={dots} wait={0}/>),
 collect:render(<AircraftCard plane={sample.aircraft} photo={shot} saved={true}/>).replace(/<p class="card-wow"[\s\S]*?<\/article>/,'</article>').split('</article>')[0]+'</article></div>',
 fly:render(<div className="flight-adventure"><div className="flight-window piloting">
  <RouteSketch {...path} scenery={route.scene}/><PilotPanel stats={instruments(route.fixes,p)} p={p} kind="prop"/><RouteSketch {...path} inset/>
 </div><FlightControls kind="Yoke"/></div>)
};
