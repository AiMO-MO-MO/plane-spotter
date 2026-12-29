import {badgeImage} from '../lib/current-edition';
import Pilot from './pilot';
import {useState} from 'react';
export default function GiftPilot({code}:{code:string}){
 const [failed,fail]=useState(false);
 return badgeImage&&!failed?<img className="pilot-badge custom-badge" src={badgeImage} alt="" onError={()=>fail(true)}/>:<Pilot code={code}/>;
}
