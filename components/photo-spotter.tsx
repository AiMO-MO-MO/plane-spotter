'use client';
import PhotoArt from './photo-art';
import BurstProgress from './burst-progress';
import type {Speck} from '../lib/distant';
import {useSightline} from '../hooks/use-sightline';
import {radarWords,type SkyKind,type Direction,type Clues} from '../lib/sightline';
import {Camera,X} from 'lucide-react';
import ZoomDial from './zoom-dial';
import type {useSpotCamera} from '../hooks/use-spot-camera';

type Props = {
 camera: ReturnType<typeof useSpotCamera>;
 photo: string;
 busy: boolean;
 retake: boolean|SkyKind;
 onCheck?:()=>void;
 onCamera: () => void;
 onCapture: (photo: string, takenAt: string, dot?: Speck,direction?:Direction,movement?:Pick<Clues,'motion'|'conflict'|'late'>) => void;
 onUpload: () => void;
 onRetake: () => void;
};
export default function PhotoSpotter({retake,onCheck,camera,photo,busy,onCamera,onCapture,onUpload,onRetake}:Props) {
 const aim=useSightline(camera.state==='opening'||camera.state==='ready');
 async function takePicture(){
  const direction=aim.direction(camera.zoom.zoom);
  const shot=await camera.take(aim.reading);
  if(shot)onCapture(shot.photo,shot.takenAt,shot.dot,direction,{motion:shot.motion,conflict:shot.conflict,late:shot.late});
 }
 return <section className="kid-spotter">
  {camera.state==='ready'||camera.state==='opening'?<div className="kid-capture camera-surface">
   <video style={{transform:'scale('+camera.zoom.digital+')'}} ref={camera.attachPreview} playsInline muted autoPlay aria-label="Camera view"/>
   <button className="kid-camera-close" onClick={camera.close} aria-label="Close camera"><X size={25}/></button>
   {camera.state==='ready'&&<>
    <span className="spot-ring" aria-hidden="true"/>
   </>}
   <div className="quick-lens-controls">
   {camera.state==='ready'&&!camera.sampling&&<ZoomDial control={camera.zoom}/>}
   {camera.state==='opening'&&<p role="status">Opening camera…</p>}
   {camera.state==='ready'&&<button className="primary kid-shutter" disabled={camera.sampling} onClick={takePicture}><Camera size={30}/>{camera.sampling?<BurstProgress count={camera.frameCount}/>:'Snap a picture!'}</button>}
   </div>
  </div>:<>
  {camera.state==='failed'&&<div className="try-closer" role="status"><h2>Camera taking a break?</h2><p>Try the phone camera or pick a photo.</p></div>}
  {onCheck&&<div className="try-closer" role="status"><h2>Still have your photo!</h2><button className="primary kid-retake" onClick={onCheck}>Check it again</button></div>}
  {retake&&<div className="try-closer" role="status">
   {typeof retake==='string'?<>
    <h2>Radar saw {radarWords[retake]} that way!</h2>
    <p>Too far to tell. Try zooming in!</p>
   </>:<>
    <h2>Plane too tiny?</h2>
    <p>Zoom in. Put the plane in the ring.</p>
   </>}
  </div>}
  {photo&&<img className="kid-photo-preview" src={photo} alt="Your plane picture"/>}
  {!busy&&<div className="photo-choices" role="group" aria-label="Pick a photo adventure">
   <button className="photo-choice take-photo" onClick={()=>{if(camera.state==='failed'){camera.close();onCamera();return;}if(photo||retake||onCheck)onRetake();void camera.open(aim.start);}}>
    <PhotoArt/><span>{camera.state==='failed'?'Phone camera':'Take a photo'}</span>
   </button>
   <button className="photo-choice choose-photo" onClick={()=>{if(camera.state==='failed')camera.close();onUpload();}}>
    <PhotoArt album/><span>Choose a photo</span>
   </button>
  </div>}
  </>}
 </section>;
}
