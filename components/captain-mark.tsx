import {gift} from '../lib/current-edition';
import Pilot from './gift-pilot';
export default function CaptainMark({width,height}:{width:number;height:number}){
 return gift?<span aria-hidden="true" className="gift-mark" style={{width,height}}><Pilot code={gift.pilot}/></span>:
  <img src="./captain.webp" alt="" width={width} height={height}/>;
}
