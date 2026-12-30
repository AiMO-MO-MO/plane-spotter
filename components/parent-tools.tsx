"use client";
import {deviceParent,canForgetRoute,canTransfer} from '../lib/device-album';
import {transferCode,backupLimit} from '../lib/album-transfer';
import {useEffect,useRef,useState} from 'react';
import {Download,Upload,LockKeyhole,Trash2,X} from 'lucide-react';
import type {Sighting} from '../lib/collection';

import {gift} from '../lib/current-edition';

function totals(sightings:number,photos:number,favorites:number){
 return [sightings+' sighting',photos+' photo',favorites+' favorite'].map(t=>t.startsWith('1 ')?t:t+'s').join(' · ');
}

type Props={sighting?:Sighting;onRemove?:(id:string)=>void};
export default function ParentTools({sighting,onRemove}:Props){
 const modal=useRef<HTMLDialogElement>(null),run=useRef(0);
 const [step,setStep]=useState<'loading'|'setup'|'ready'|'photo'|'clear'|'forget'|'failure'|'backup'|'restore'|'review'|'download'|'restored'>('loading');
 const [summary,describe]=useState('');
 const [busy,setBusy]=useState(false),[message,say]=useState(''),[pin,setPin]=useState(''),[again,setAgain]=useState('');
 const clear=()=>{setPin('');setAgain('');say('');};
 const [code,setCode]=useState(''),[file,setFile]=useState<File>(),[url,setUrl]=useState('');
 useEffect(()=>()=>{if(url)URL.revokeObjectURL(url);},[url]);
 function reset(){run.current++;clear();setStep('loading');setCode('');setFile(undefined);setUrl('');}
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
   const transfer=step==='backup'?transferCode():code.trim();
   const response=await deviceParent(step==='backup'||step==='restore'||step==='review'?{action:step==='restore'?'inspect':step==='review'?'restore':'backup',pin,code:transfer,file}:
    step==='setup'?{action:'setup',pin}:{action:step==='clear'||step==='forget'?step:'remove',id:sighting?.id,pin});
   if(step==='restore'&&response.ok){
    const {sightings,photos,favorites,skipped}=await response.json();
    describe(totals(sightings,photos,favorites)+(skipped?' · '+skipped+' already here':''));
    setStep('review');return;
   }
   clear();
   if(step==='review'&&!response.ok)setStep('restore');
   if(response.status===409){setStep(step==='setup'?(sighting?'photo':'ready'):'setup');return;}
   if(response.status===404){say('Save a sighting or favorite first.');return;}
   if(response.status===413){say('This album is larger than the 32 MB backup limit. The originals are still here.');return;}
   if(response.status===422){say('Check the file, transfer code and gift link. Nothing was added.');return;}
   if(!response.ok){say(response.status===403?'That PIN didn’t match.':response.status===429?'Please wait five minutes before trying again.':'Reopen the album and try again.');return;}
   if(step==='setup'){setStep(sighting?'photo':'ready');return;}
   if(step==='backup'){
    describe(totals(Number(response.headers.get('x-sightings')),Number(response.headers.get('x-photos')),Number(response.headers.get('x-favorites'))));
    setUrl(URL.createObjectURL(await response.blob()));setCode(transfer);setStep('download');return;
   }
   if(step==='review'){
    const {added,retryHearts}=await response.json();
    setCode('');setFile(undefined);setStep('restored');
    say(added+' new sighting'+(added===1?'':'s')+' added. '+(retryHearts?'Favorites couldn’t be saved. Free space and restore again.':'Favorites merged. Existing sightings kept.'));
    return;
   }
   if(step==='clear'||step==='forget'){window.location.reload();return;}
   const {removed}=await response.json() as {removed:string};
   if(removed&&removed===sighting?.id){modal.current?.close();onRemove?.(removed);}
  }catch{if(step==='review'){clear();setStep('restore');}say('Check the album before trying again.');}
  finally{setBusy(false);}
 }
 function field(label:string,value:string,set:(s:string)=>void){
  return <label>{label}<input type="password" autoComplete="off" inputMode="numeric" maxLength={6} value={value}
   disabled={busy} onChange={e=>set(e.target.value.replace(/\D/g,''))}/></label>;
 }
 const removing=step==='photo',clearing=step==='clear',forgetting=step==='forget';
 const destructive=removing||clearing||forgetting;
 const moving=step==='backup'||step==='restore';
 return <>
  <button className="grown-link" onClick={open}><LockKeyhole size={15}/>Grown-ups</button>
  <dialog className="grown-sheet" ref={modal} aria-label="Grown-ups" onCancel={e=>{if(busy)e.preventDefault();}} onClose={()=>{if(step==='restored')window.location.reload();else reset();}}>
   <header><h2>{clearing?'Clear this album?':forgetting?'Forget flight key?':removing?'Remove this photo?':step==='setup'?'Set a family PIN':'Grown-ups'}</h2>
    <button aria-label="Close grown-up controls" disabled={busy} onClick={()=>modal.current?.close()}><X/></button></header>
   {step==='loading'?<p>Opening…</p>:step==='failure'?<p>Couldn’t open the album controls.</p>:step==='ready'?<>
    <p>Open a saved photo to remove just that picture.</p>
    {canTransfer()&&<>
     <button onClick={()=>{clear();setStep('backup');}}><Download size={18}/>Back up album</button>
     <button onClick={()=>{clear();setStep('restore');}}><Upload size={18}/>Restore album</button>
    </>}
    {canForgetRoute()&&<button onClick={()=>{clear();setStep('forget');}}>Forget family flight key</button>}
    <button onClick={()=>{clear();setStep('clear');}}>Clear sightings in this album</button>
   </>:step==='download'?<>
    <p><b>{summary}</b></p>
    <p>Keep this code separate from the file. You’ll need both.</p>
    <input className="transfer-code" aria-label="Transfer code to keep" readOnly value={code} onFocus={e=>e.target.select()}/>
    <button onClick={async()=>{try{await navigator.clipboard.writeText(code);say('Code copied. Save it in a safe place.');}catch{say('Press and hold the code to copy it.');}}}>Copy code</button>
    {message&&<p role="status">{message}</p>}
    <a className="album-save" href={url} download={'Plane-album-'+gift?.id.slice(0,6)+'-'+new Date().toISOString().slice(0,10)+'.bin'}><Download size={18}/>Save encrypted file</a>
    <p>On the new phone, open this same gift. Go to Our cards → Grown-ups → Restore album. Keep both the file and code private.</p>
   </>:step==='review'?<>
    <h3>Add to {gift?.name}’s album?</h3>
    <p>{summary}</p>
    <p>Existing sightings stay as they are. A backup can bring back sightings you cleared.</p>
    <div className="grown-actions">
     <button disabled={busy} onClick={()=>{clear();setStep('restore');}}>Back</button>
     <button disabled={busy} onClick={submit}>{busy?'One moment…':'Merge album'}</button>
    </div>
   </>:step==='restored'?<>
    <p role="status">{message}</p>
    <button onClick={()=>modal.current?.close()}>Done</button>
   </>:<>
    {step==='backup'?<p>Make a private file with sightings, photos, approximate spotting places, flight tracks and favorites. Your PIN and family flight key stay here. Keep the separate transfer code.</p>:
     step==='restore'?<>
      <p>Use a backup from this gift. Add missing sightings and favorites only. Existing cards and removed photos stay as they are.</p>
      <label>Album file<input className="transfer-file" type="file" disabled={busy} onChange={e=>{
       const f=e.target.files?.[0];const large=f&&f.size>backupLimit;
       setFile(large?undefined:f);say(large?'Choose a backup up to 32 MB.':'');
      }}/></label>
      <label>Transfer code<input className="transfer-code" disabled={busy} autoComplete="off" autoCapitalize="none" spellCheck={false} value={code} onChange={e=>setCode(e.target.value.trim())}/></label>
     </>:clearing?<p>This permanently removes every saved sighting, photo, spotting place, track and favorite in this album on this browser. Starter cards and other albums stay. Enter your PIN to confirm.</p>:
     forgetting?<p>This browser will need the flight key to reopen this family route. Keep a separate copy first. Photos and cards stay.</p>:
     removing?<><img src={sighting?.photo||undefined} alt="Photo selected for removal"/>
     <p>This permanently deletes just this image. The card, flight details, spotting place and other photos stay.</p></>:
     <p>Choose six digits for album controls on this browser. Use a new PIN and keep it somewhere safe.</p>}
    {field(moving?'PIN on this device':destructive?'Family PIN':'New family PIN',pin,setPin)}
    {step==='setup'&&field('Repeat family PIN',again,setAgain)}
    {message&&<p role="alert">{message}</p>}
    <div className="grown-actions">
     <button disabled={busy} onClick={()=>modal.current?.close()}>Cancel</button>
     <button className={destructive?'danger':''} disabled={busy||pin.length!==6||step==='setup'&&again.length!==6||step==='restore'&&(!file||!code)} onClick={submit}>
      {destructive&&<Trash2 size={18}/>}{busy?'One moment…':step==='backup'?'Prepare backup':step==='restore'?'Check backup':clearing?'Delete sightings':forgetting?'Forget key':removing?'Remove photo':'Set PIN'}
     </button>
    </div>
   </>}
  </dialog>
 </>;
}
