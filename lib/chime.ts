let audio:AudioContext|undefined;
export function armChime(){
 try{
  const Audio=window.AudioContext||(window as any).webkitAudioContext;
  if(!audio&&Audio)audio=new Audio();
  if(audio?.state==='suspended')void audio.resume().catch(()=>{});
 }catch{/* Visual feedback works without sound. */}
}
export function chime(caught=false){
 const a=audio;
 if(!a||a.state!=='running')return;
 try{
  (caught?[523,659,784,1047]:[740,988]).forEach((hz,i)=>{
   const t=a.currentTime+i*.085,n=a.createOscillator(),gain=a.createGain();
   n.type='sine';n.frequency.value=hz;gain.gain.setValueAtTime(.0001,t);
   gain.gain.exponentialRampToValueAtTime(.048,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+.21);
   n.connect(gain).connect(a.destination);n.start(t);n.stop(t+.22);
  });
 }catch{}
}
