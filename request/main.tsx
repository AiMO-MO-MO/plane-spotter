import {Welcome,Privacy} from './welcome';
import {sendPacket} from './delivery';
import {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Camera,Check,ChevronDown,Download,LockKeyhole,MapPin,Plane,Plus,ArrowUp,Share,X,Palette,ArrowRight,Paperclip,RotateCcw} from 'lucide-react';
import {freshId,routeNames,validName,colors,skin,hair,styles} from '../lib/gifts';
import {newRouteKey,rememberRouteKey} from '../lib/pass-route';
import {labels} from '../lib/family-trip';
import {sealRequest,type Place,type RequestData} from '../lib/request';
import Pilot from '../components/pilot';
import {pickColor,passPhoto} from './palette';
import './form.css';

const planes=[['N9643C','Devil Dog','b25'],['H47','Chinook','h47'],['A388','Jumbo jet','a388'],['C172','Skyhawk','c172'],['SR71','Blackbird','sr71'],['R44','Helicopter','r44']];

type PhotoChoice='local'|'print'|'ai';
type Answers={name:string;reply?:string;pilot:string;plane:string;route:number;photo:string;choice:PhotoChoice;places:Place[]};

// Project only the information that the parent chose to send.
export function prepareAnswers({name,reply,pilot,plane,route,photo,choice,places}:Answers):RequestData{
 const stops=places.filter(p=>p.address.trim()).map(p=>({label:p.label,address:p.address.trim()}));
 return {id:freshId(),key:newRouteKey(),v:1,name:name.trim(),...(reply?.trim()?{reply:reply.trim()}:{}),aircraft:plane,pilot,route,places:stops,
  photo:passPhoto(photo,choice==='print'),
  ...(photo&&choice==='ai'?{pilotAI:true as const,pilotPhoto:photo}:{})};
}

export function earlier(stops:Place[],index:number){
 if(!Number.isInteger(index)||index<1||index>=stops.length||stops[index-1].label==='Airport')return stops;
 const copy=stops.slice();
 [copy[index-1],copy[index]]=[copy[index],copy[index-1]];
 return copy;
}
export function stopIssue(places:Place[]){
 const filled=places.map((p,n)=>({...p,n:n+1})).filter(p=>p.address.trim());
 const norm=(s:string)=>s.toLowerCase().replace(/[\s,]+/g,' ').trim();
 const i=filled.findIndex((p,n)=>n>0&&norm(p.address)===norm(filled[n-1].address));
 return i<0?'':'Stops '+filled[i-1].n+' and '+filled[i].n+' have the same address. Change or remove one.';
}
export function supportsFileShare(file:File,nav:Pick<Navigator,'share'|'canShare'>){
 try{return typeof nav.share==='function'&&typeof nav.canShare==='function'&&nav.canShare({files:[file]});}
 catch{return false;}
}

function Ticket({pilot,caption,name,aircraft,trip}:{pilot:string;caption:string;name:string;aircraft:string;trip:string}){
 return <div className="ticket">
  <Pilot code={pilot}/>
  <div><b>{caption}</b><h2>{name?'Captain '+name:'Your pilot'}</h2>
   <span>{aircraft} · {trip}</span>
  </div>
  <svg className="trail" viewBox="0 0 135 44" aria-hidden="true">
   <path d="M3 14 C35 49 79 -5 59 5 C32 22 78 54 112 15" stroke="#1b6598" fill="none" strokeWidth="2" strokeDasharray="4 5" strokeLinecap="round"/>
   <g transform="translate(117 13) rotate(52)" fill="#ffcb47" stroke="#173854" strokeWidth="1.8" strokeLinejoin="round">
    <path d="M-3-6Q0-19 3-6V-2L14 6V9L3 5V11L7 14V16L0 14L-7 16V14L-3 11V5L-14 9V6L-3-2Z"/>
   </g>
  </svg>
 </div>;
}
async function makePortrait(file:File){
 if(file.size>22*1024*1024)throw Error();
 const src=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=src;await img.decode();
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,800/Math.max(img.naturalWidth,img.naturalHeight));
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const clean=canvas.toDataURL('image/jpeg',.82);
  if(clean.length>900000)throw Error();
  return clean;
 }finally{URL.revokeObjectURL(src);}
}
function Form(){
 const [intro,showIntro]=useState(true),[reply,setReply]=useState('');
 const [direct,online]=useState(false),[receipt,confirmReceipt]=useState('');
 const sending=useRef(false);
 useEffect(()=>{
  const c=new AbortController();
  fetch('/api/inbox',{signal:c.signal,credentials:'omit',cache:'no-store',redirect:'error'})
   .then(r=>r.ok?r.json():null).then(v=>{if(!c.signal.aborted)online(v?.inbox===1);}).catch(()=>{});
  return ()=>c.abort();
 },[]);
 const emailOK=!reply.trim()||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reply.trim());
 const [name,setName]=useState(''),[plane,pick]=useState(planes[0]),[cap,color]=useState(0),[route,choose]=useState(2);
 const [photo,setPhoto]=useState(''),[busy,work]=useState(false),[error,warn]=useState('');
 const [places,setPlaces]=useState<Place[]>([]),[agree,consent]=useState(false);
 const [file,ready]=useState<File|null>(null),[notice,tell]=useState(''),[cached,remember]=useState(false);

 const [choice,setChoice]=useState<PhotoChoice>('local');
 const [photoError,photoWarn]=useState('');
 const [sharing,waitShare]=useState(false);
 const [target,selectTarget]=useState<'Hair'|'Skin'>('Hair');
 const [swatch,suggest]=useState<number|null>(null);
 const editor=useRef<HTMLDetailsElement>(null);
 const image=useRef<HTMLInputElement>(null);
 const [tone,setTone]=useState(1),[locks,setLocks]=useState(3),[style,setStyle]=useState(0),[glasses,wear]=useState(false);
 const skinNames=['Peach','Honey','Caramel','Chestnut','Umber'],hairNames=['Brown','Black','Auburn','Blond','Hazel'];
 const pilot=[tone,locks,style,cap,Number(glasses)].join('');
 function swatches(title:string,palette:string[],names:string[],value:number,select:(n:number)=>void){
  return <div className="palette" role="group" aria-label={title}><b>{title}</b>
    {palette.map((c,i)=><button key={c} className="color" style={{background:c}} aria-pressed={value===i} aria-label={names[i]} onClick={()=>{consent(false);suggest(null);select(i);}}>{value===i&&<Check/>}</button>)}
  </div>;
 }

 const issue=stopIssue(places);
 const valid=emailOK&&validName(name.trim())&&agree&&!busy&&!issue;
 const actual=places.filter(p=>p.address.trim());
 const change=(i:number,p:Partial<Place>)=>setPlaces(places.map((s,j)=>i===j?{...s,...p}:s));
 const ai=!!photo&&choice==='ai',print=!!photo&&choice==='print';
 const trip=actual.length?actual.length+(actual.length===1?' stop':' stops'):routeNames[route];
 const pilotLabel=ai?'AI illustration requested':print?'Photo on printed pass':'Cartoon pilot';
 const canShare=file&&supportsFileShare(file,navigator);
 function resetPhoto(){setPhoto('');setChoice('local');consent(false);suggest(null);photoWarn('');}
 async function deliver(packet:File){
  try{confirmReceipt(await sendPacket(packet));}
  catch{warn('We couldn’t confirm delivery. Retry this same request or send the file privately.');}
 }
 async function prepare(){
  if(!valid||sending.current)return;
  sending.current=true;
  work(true);warn('');tell('');
  try{
   const request=prepareAnswers({name,reply,pilot,plane:plane[0],route,places,photo,choice});
   const data=await sealRequest(request);
   const packet=new File([data],'Flight-request-'+request.id.slice(0,6)+'.txt',{type:'text/plain'});
   remember(request.places.length>0&&rememberRouteKey(request.id,request.key));
   if(direct)await deliver(packet);
   ready(packet);window.scrollTo(0,0);
  }catch{warn('Couldn’t make the file. Try Safari or Chrome, or remove the photo.');}
  finally{work(false);sending.current=false;}
 }
 async function share(){
  if(!file||sharing)return;
  waitShare(true);
  try{await navigator.share({files:[file]});tell('Check that your message includes the file. Keep a copy until your pass arrives.');}
  catch(e){tell((e as Error).name==='AbortError'?'Sharing canceled. You can try again.':'Save the file below and attach it in Messages or email.');}
  finally{waitShare(false);}
 }
 function download(){
  if(!file)return;
  const url=URL.createObjectURL(file);
  const a=document.createElement('a');a.href=url;a.download=file.name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  tell('Attach the saved .txt file in your conversation. Saving alone does not send it.');
 }

 function jump(first:boolean){showIntro(first);window.scrollTo(0,0);}
 const another=<button className="edit" onClick={()=>window.location.reload()}>Start a new request</button>;
 const keyHint=actual.length>0&&<p>{cached?'Open your pass in this browser to unlock the flight. Keep this browser’s data until then.':'Ask for the separate flight key when your pass arrives.'}</p>;
 return <main><header><Plane aria-hidden="true"/>Plane Spotter <span>For parents</span></header>
  {intro?<Welcome begin={()=>jump(false)}/>:receipt?<section className="complete">
   <Ticket pilot={pilot} name={name.trim()} caption="Request received" aircraft={plane[1]} trip={trip}/>
   <h1>Request received!</h1>
   <p>The person who invited you will review the flight and make a boarding pass.</p>
   <p className="receipt">Your reference <b>{receipt}</b></p>
   {reply.trim()?<p>Look for your pass at <b>{reply.trim()}</b> after review.</p>:<>
    <p>Text this reference to the person who invited you so they know where to send your pass.</p>
    <button className="go" onClick={async()=>{try{await navigator.clipboard.writeText('My Plane Spotter request is '+receipt+'. Please send my pass here.');tell('Copied. Paste it in your private chat.');}catch{tell('Use the reference shown above.');}}}>Copy message</button>
    {notice&&<p role="status">{notice}</p>}
   </>}
   {keyHint}
   <small>When your pass arrives, tap it to see the first flight card. You can replay it later from Home.</small>
   {another}
  </section>:file?<section className="complete">
   <Ticket pilot={pilot} name={name.trim()} caption="Flight request" aircraft={plane[1]} trip={trip}/>
   <h1>{error?'Check delivery':'Send your request'}</h1>
   {error&&<><p role="alert">{error}</p>
    <button className="go" disabled={sharing} onClick={async()=>{if(sending.current)return;sending.current=true;waitShare(true);tell('');try{await deliver(file);}finally{sending.current=false;waitShare(false);}}}>{sharing?'Please wait…':'Retry delivery'}</button></>}
   <p>Send this file privately to the person who gave you the link. They’ll make the flight and send back a boarding pass.</p>
   <div className="packet"><Paperclip/><div><b>{file.name}</b><small>Encrypted · {pilotLabel}</small></div></div>
   {canShare&&<button className="go" disabled={sharing} onClick={share}><Share/>Share request</button>}
   <button className={canShare?'save':'go'} disabled={sharing} onClick={download}><Download/>Save file</button>
   <p role="status">{notice||(canShare?'Choose Messages or Mail, then select the recipient and send.':'Save the file, then attach it in Messages or email.')}</p>
   {keyHint}
   <button className="edit" disabled={sharing} onClick={()=>{ready(null);warn('');consent(false);window.scrollTo(0,0);}}><RotateCcw size={18}/>Edit answers</button>{another}
  </section>:<>
  <div className="intro"><button className="back" disabled={busy} onClick={()=>jump(true)}>← About the app</button><h1>Plan a first flight</h1></div>
  <fieldset className="fields" disabled={busy} onChange={()=>consent(false)}>
   <section>
   <Ticket pilot={pilot} name={validName(name.trim())?name.trim():''} caption="First flight" aircraft={plane[1]} trip={trip}/>
   <label>Nickname<input autoComplete="off" value={name} onChange={e=>setName(e.target.value)} maxLength={16} placeholder="Sunny" aria-describedby="name-tip"/></label>
   <small id="name-tip">{name&&!validName(name.trim())?'Use letters, spaces, apostrophes or hyphens.':'This appears on the pass and in the app. Skip full names.'}</small>
  </section>
  <section className="choices">
   <details className="customize"><summary><Palette/>Personalize the gift<ChevronDown/></summary>
   <small>Optional · Pilot, plane and favorite places</small>
   <details ref={editor}>
    <summary><Palette/><div>Design the pilot<small>{ai||print?pilotLabel:photo?'Photo stays on this device':'Cartoon or optional photo'}</small></div><ChevronDown/></summary>
    <div className="editor">
    <input hidden ref={image} type="file" accept="image/*" aria-label="Pilot photo" onChange={async e=>{
     const f=e.target.files?.[0];e.target.value='';if(!f)return;
     work(true);resetPhoto();
     try{setPhoto(await makePortrait(f));}catch{photoWarn('Try a smaller JPEG or PNG. You can skip the photo.');}
     finally{work(false);}
    }}/>
    {photo?<div className="reference">
     <div className="pair">
      <img src={photo} alt="Color reference" onClick={e=>{
       try{suggest(pickColor(e.currentTarget,e.clientX,e.clientY,target==='Hair'?hair:skin));}
       catch{photoWarn('Pick a color from the swatches below.');}
      }}/>
      <Pilot code={pilot}/>
     </div>
     <div className="looks">{(['Hair','Skin'] as const).map(t=><button key={t} aria-pressed={t===target} onClick={()=>{selectTarget(t);suggest(null);}}>{t}</button>)}
      <button onClick={resetPhoto} aria-label="Remove photo"><X size={16}/>Remove</button>
     </div>
     {swatch===null?<small>Tap the photo to match a {target.toLowerCase()} color or pick a swatch below.</small>:
      <button className="match" onClick={()=>{(target==='Hair'?setLocks:setTone)(swatch);consent(false);suggest(null);}}>
       <span style={{background:(target==='Hair'?hair:skin)[swatch]}}/>Use {(target==='Hair'?hairNames:skinNames)[swatch]} for {target.toLowerCase()}
      </button>}
     <fieldset className="portrait-choice">
      <legend>How should we use this photo?</legend>
      <label><input name="photoUse" type="radio" checked={choice==='local'} onChange={()=>setChoice('local')}/><span>Keep on this device<small>Only the cartoon goes in the request.</small></span></label>
      <label><input name="photoUse" type="radio" checked={print} onChange={()=>setChoice('print')}/><span>Include photo on boarding pass only<small>The maker receives a copy. The app uses the cartoon.</small></span></label>
      <label><input name="photoUse" type="radio" checked={ai} onChange={()=>setChoice('ai')}/><span>Make a custom AI pilot<small>I allow the maker to send the photo to OpenAI for illustration. Anyone with the pass or link can see the drawing.</small></span></label>
     </fieldset>
    </div>:<>
     <button className="photo" disabled={busy} onClick={()=>image.current?.click()}><Camera/>Add a photo · optional</button>
     <small>Choose a photo for an AI illustration or customize the cartoon below.</small>
     <Pilot code={pilot}/>
    </>}
    {photoError&&<p role="alert">{photoError}</p>}
    {swatches('Cap',colors,['Blue','Teal','Red','Purple'],cap,color)}
    {swatches('Skin',skin,skinNames,tone,setTone)}
    {swatches('Hair',hair,hairNames,locks,setLocks)}
    <div className="looks">{styles.map((label,i)=><button key={label} aria-pressed={style===i} onClick={()=>{setStyle(i);consent(false);}}>{label}</button>)}
     <button aria-pressed={glasses} onClick={()=>{wear(!glasses);consent(false);}}>Glasses</button></div>

    <button className="wide done" onClick={()=>{if(editor.current){editor.current.open=false;editor.current.querySelector('summary')?.focus();}}}><Check/>Done</button>
    </div>
   </details>
   <details>
    <summary><Plane/><div>Aircraft &amp; scenery<small>{plane[1]} · {routeNames[route]}</small></div><ChevronDown/></summary>
    <div className="planes">{planes.map(p=><button key={p[0]} aria-pressed={p===plane} onClick={()=>{pick(p);consent(false);}}><img src={'../cards/fleet/'+p[2]+'-small.webp'} alt=""/>{p[1]}</button>)}</div>
    <label>Scenic flight<select value={route} onChange={e=>choose(+e.target.value)}>{routeNames.map((r,i)=><option value={i} key={r}>{r}</option>)}</select></label>
   </details>
   <details>
    <summary><MapPin/><div>Fly over a favorite place<small>{actual.length?actual.length+' of 4 places added':'Optional · Up to four stops'}</small></div><ChevronDown/></summary>
    <p>Add stops in order. A park or landmark works well. We’ll use {routeNames[route]} if a location isn’t clear. Distant stops get separate flights.</p>
    {places.map(({address,label},i)=><div className="place" key={i}>
     <div><b>{i+1}</b><select aria-label={'Stop '+(i+1)+' name'} value={label} onChange={e=>change(i,{label:e.target.value})}>{labels.filter(l=>l!=='Airport'||i===0).map(l=><option key={l}>{l}</option>)}</select><button aria-label={'Remove stop '+(i+1)} onClick={()=>{consent(false);setPlaces(places.filter((_,j)=>j!==i));}}><X/></button></div>
     {i>0&&places[i-1].label!=='Airport'&&<button className="move-up" aria-label={'Move stop '+(i+1)+' earlier'} onClick={()=>{consent(false);setPlaces(earlier(places,i));}}><ArrowUp size={16}/>Move earlier</button>}
     <input autoComplete="off" aria-label={'Stop '+(i+1)+' address'} placeholder="Place or address, city, state" maxLength={180} value={address} onChange={e=>change(i,{address:e.target.value})}/>
    </div>)}
    {places.length<4&&<button className="wide" onClick={()=>setPlaces([...places,{label:['Park','Home','Grandparents','Headquarters'][places.length],address:''}])}><Plus/>Add a place</button>}
    {places.length>0&&<small>Use places you have permission to share. The maker may look up addresses with Photon or a map service. The app loads map imagery along the flight. Your browser can save the flight key.</small>}
    {actual.length>0&&<small>Flight order · {actual.map(p=>p.label).join(' → ')}</small>}
   </details>
   </details>
  </section>
  <label>Parent email <span className="optional">(optional)</span><input autoComplete="off" type="email" inputMode="email" autoCapitalize="none" value={reply} maxLength={160} onChange={e=>setReply(e.target.value)} placeholder="Where to send the boarding pass"/></label>
  <small>{!emailOK?'Check the email address or leave it blank.':direct?'Leave blank to text your reference to the person who invited you instead.':'You’ll send a file in your private chat.'}</small>
  </fieldset>
  {issue&&<p role="alert">{issue}</p>}
  <div className="privacy"><LockKeyhole size={18}/><span>Your encrypted request includes the nickname and flight choices{reply.trim()?', your email':''}{ai?', the photo for AI illustration':print?', the photo for the printed pass':''}{actual.length?' and your stops':''}. {direct?'The maker can read it. It expires from the inbox after 14 days.':'Only share it with the maker.'}</span></div>
  <label className="consent"><input type="checkbox" disabled={busy} checked={agree} onChange={e=>consent(e.target.checked)}/>I’m a parent or guardian and agree to share these details with the maker for this gift.</label>
  {error&&<p role="alert">{error}</p>}
  <button disabled={!valid} className="go" onClick={prepare}>{busy?'Please wait…':direct?'Send request':'Prepare request file'}<ArrowRight/></button>
  <small className="next">{!validName(name.trim())?'Enter a nickname above to start.':!agree?'Check the parent box to continue.':direct?'Your inviter will review it before sending a pass.':'Next, choose how to send the file.'}</small>
  <Privacy/>
 </>}
 </main>;
}
if(typeof document!=='undefined')createRoot(document.getElementById('root')!).render(<Form/>);
