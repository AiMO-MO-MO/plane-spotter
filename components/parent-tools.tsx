"use client";
import {deviceParent} from '../lib/device-album';
import {useRef,useState} from 'react';
import {LockKeyhole,Trash2,X} from 'lucide-react';
import type {Sighting} from '../lib/collection';

type Props={sighting?:Sighting;onRemove?:(id:string)=>void};
export default function ParentTools({sighting,onRemove}:Props){
 const modal=useRef<HTMLDialogElement>(null),run=useRef(0);
 const [step,setStep]=useState<'loading'|'setup'|'ready'|'photo'|'failure'>('loading');
 const [busy,setBusy]=useState(false),[message,say]=useState(''),[pin,setPin]=useState(''),[again,setAgain]=useState('');
 const clear=()=>{setPin('');setAgain('');say('');};
 async function open(){
  clear();setStep('loading');modal.current?.showModal();
  const id=++run.current;
  try{
   const response=await deviceParent();
   if(!response.ok)throw Error();
   const {ready}=await response.json() as {ready:boolean};
   if(run.current===id)setStep(ready?(sighting?'photo':'ready'):'setup');
  }catch{if(run.current===id)setStep('failure');}
 }
 async function submit(){
  if(busy||pin.length!==6)return;
  if(step==='setup'&&pin!==again){say('The two PINs must match.');return;}
  setBusy(true);say('');
  try{
   const response=await deviceParent(step==='setup'?{action:'setup',pin}:{action:'remove',id:sighting?.id,pin});
   clear();
   if(response.status===409){setStep(sighting?'photo':'ready');return;}
   if(!response.ok){say(response.status===403?'That PIN didn’t match.':response.status===429?'Please wait five minutes before trying again.':'Reopen the album and try again.');return;}
   if(step==='setup'){setStep(sighting?'photo':'ready');return;}
   const {removed}=await response.json() as {removed:string};
   if(removed&&removed===sighting?.id){modal.current?.close();onRemove?.(removed);}
  }catch{say('Check the album before trying again.');}
  finally{setBusy(false);}
 }
 function field(label:string,value:string,set:(s:string)=>void){
  return <label>{label}<input type="password" autoComplete="off" inputMode="numeric" maxLength={6} value={value}
   disabled={busy} onChange={e=>set(e.target.value.replace(/\D/g,''))}/></label>;
 }
 const removing=step==='photo';
 return <>
  <button className="grown-link" onClick={open}><LockKeyhole size={15}/>Grown-ups</button>
  <dialog className="grown-sheet" ref={modal} aria-label="Grown-ups" onCancel={e=>{if(busy)e.preventDefault();}} onClose={()=>{run.current++;clear();setStep('loading');}}>
   <header><h2>{removing?'Remove this photo?':step==='setup'?'Set a family PIN':'Grown-ups'}</h2>
    <button aria-label="Close grown-up controls" disabled={busy} onClick={()=>modal.current?.close()}><X/></button></header>
   {step==='loading'?<p>Opening…</p>:step==='failure'?<p>Couldn’t open the album controls.</p>:step==='ready'?<p>Your family PIN is set. Open a saved photo and tap Grown-ups to remove it.</p>:<>
    {removing?<><img src={sighting?.photo||undefined} alt="Photo selected for removal"/>
     <p>This permanently deletes just this image. The card, flight details, spotting place and other photos stay.</p></>:
     <p>Choose six digits for removing photos. Use a new PIN and keep it somewhere safe.</p>}
    {field(removing?'Family PIN':'New family PIN',pin,setPin)}
    {!removing&&field('Repeat family PIN',again,setAgain)}
    {message&&<p role="alert">{message}</p>}
    <div className="grown-actions">
     <button disabled={busy} onClick={()=>modal.current?.close()}>Cancel</button>
     <button className={removing?'danger':''} disabled={busy||pin.length!==6||!removing&&again.length!==6} onClick={submit}>
      {removing&&<Trash2 size={18}/>}{busy?'One moment…':removing?'Remove photo':'Set PIN'}
     </button>
    </div>
   </>}
  </dialog>
 </>;
}
