import {useEffect,useRef,useState} from 'react';
import {AudioLines,Square} from 'lucide-react';
import type {GuidePlane} from '../lib/texas-guide';

type Motor='rotor'|'propeller'|'jet'|'turboprop';
export function motorFor(model?:GuidePlane,heli=false,engines=''):Motor|undefined{
 if(model?.rotors||heli)return 'rotor';
 const power=model?.power??engines;
 if(/turboprop/i.test(power))return 'turboprop';
 if(/jet|turbofan/i.test(power))return 'jet';
 if(/piston/i.test(power))return 'propeller';
}

// Original sound effects illustrating the different rhythms. No recordings,
// audio files, microphone access or continuous background audio.
const rate=22050;
export function motorEffect(kind:Motor){
 const frames=new Float32Array(rate*2);
 let seed=739,rumble=0,air=0,phase=0;
 const rotor=kind==='rotor',jet=kind==='jet',turbo=kind==='turboprop';
 const hz=rotor?13:jet?440:turbo?113:76;
 for(let i=0;i<frames.length;i++){
  const t=i/rate;
  const fade=Math.min(1,t/.18,(frames.length-1-i)/rate/.45);
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const noise=seed/2147483648-1;
  air+=.4*(noise-air);rumble+=.063*(noise-rumble);
  phase+=2*Math.PI*hz*(.93+.16*Math.sin(t*1.55))/rate;
  const pulse=Math.pow((Math.cos(phase)+1)/2,5);
  const wash=1.8*rumble+.31*air;
  const signal=rotor?(.35+2.4*pulse)*wash+.34*Math.sin(phase*9)*pulse
    :jet?wash+.5*air+.1*Math.sin(phase*1.9)
    :(.8+pulse)*wash+.22*Math.sin(phase)+.25*Math.sin(2*phase)+.14*Math.sin(3*phase)+(turbo?.1*Math.sin(6*phase):0);
  frames[i]=fade*.17*Math.tanh(signal);
 }
 return frames;
}

export default function MotorButton({kind}:{kind:Motor}){
 const context=useRef<AudioContext|null>(null);
 const [playing,setPlaying]=useState(false);
 const [available,setAvailable]=useState(true);
 const stop=()=>{
  const old=context.current;
  context.current=null;
  if(old)void old.close().catch(()=>{});
 };
 useEffect(()=>{
  function hidden(){if(document.hidden){stop();setPlaying(false);}}
  document.addEventListener('visibilitychange',hidden);
  return ()=>{document.removeEventListener('visibilitychange',hidden);stop();};
 },[]);
 async function toggle(){
  if(context.current){stop();setPlaying(false);return;}
  let audio:AudioContext|undefined;
  try{
   const Audio=window.AudioContext||(window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
   audio=new Audio();
   context.current=audio;
   setPlaying(true);
   if(audio.state!=='running')await audio.resume();
   if(context.current!==audio)return;
   const samples=motorEffect(kind);
   const sound=audio.createBuffer(1,samples.length,rate);
   sound.getChannelData(0).set(samples);
   const source=audio.createBufferSource();
   source.buffer=sound;source.connect(audio.destination);
   source.onended=()=>{if(context.current===audio){stop();setPlaying(false);}};
   source.start();
  }catch{
   if(audio&&context.current!==audio)return;
   stop();setAvailable(false);
  }
 }
 return available?<button className="motor-button" onClick={toggle} aria-label={playing?'Stop sound':'Play a '+kind+' sound effect'}>
  {playing?<Square size={18} fill="currentColor"/>:<AudioLines size={22}/>}{playing?'Stop':'Sound'}
 </button>:null;
}
