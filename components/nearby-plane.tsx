"use client";
import {Fan,Helicopter,Plane,PlaneTakeoff,Shield,Wind,Sparkles} from 'lucide-react';
import {typeName,type Contact} from '../lib/planes';
import {distanceBadge,planeDiscovery} from '../lib/plane-discovery';
export default function NearbyPlane({plane,onOpen,photoMatch=false}:{plane:Contact;onOpen:()=>void;photoMatch?:boolean}){
 const discovery=planeDiscovery(plane),distance=distanceBadge(plane.distance);
 const Icon=discovery.icon==='prop'?Fan:discovery.icon==='vintage'?PlaneTakeoff:discovery.icon==='helicopter'?Helicopter:discovery.icon==='military'?Shield:discovery.icon==='glider'?Wind:Plane;
 const model=discovery.model||typeName(plane.type);
 return <button className="contact-row kid-contact discovery-row" onClick={onOpen}>
  <span className="discovery-icon" aria-hidden="true"><Icon size={29}/></span>
  <span className="discovery-details">
   <strong>{discovery.label}</strong>
   <span className="discovery-model">{discovery.nickname||model}</span>
   {discovery.nickname&&<span className="discovery-airframe">{model}</span>}
   {photoMatch&&<small className="discovery-photo-match">Photo match</small>}
  </span>
  <span className="discovery-distance" aria-label={distance.spoken}><Sparkles size={15} aria-hidden="true"/><strong>{distance.value}</strong><span>{distance.unit}</span></span>
 </button>;
}
