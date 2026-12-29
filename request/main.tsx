import {useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Camera,Check,ChevronDown,Download,LockKeyhole,MapPin,Plane,Plus,Share,X} from 'lucide-react';
import {freshId,routeNames,validName,colors,skin,hair,styles} from '../lib/gifts';
import {newRouteKey,rememberRouteKey} from '../lib/pass-route';
import {labels} from '../lib/family-trip';
import {sealRequest,type Place} from '../lib/request';
import Pilot from '../components/pilot';
import {pickColor,passPhoto} from './palette';
import './form.css';

const planes=[['N9643C','Devil Dog','b25'],['H47','Chinook','h47'],['A388','Jumbo jet','a388'],['C172','Skyhawk','c172'],['SR71','Blackbird','sr71'],['R44','Helicopter','r44']];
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
 const [name,setName]=useState(''),[plane,pick]=useState(planes[0]),[cap,color]=useState(0),[route,choose]=useState(2);
 const [photo,setPhoto]=useState(''),[busy,work]=useState(false),[error,warn]=useState('');
 const [places,setPlaces]=useState<Place[]>([]),[agree,consent]=useState(false);
 const [file,ready]=useState<File|null>(null),[notice,tell]=useState(''),[cached,remember]=useState(false);
 const [ai,allowAI]=useState(false);
 const [include,includePhoto]=useState(false),[photoError,photoWarn]=useState('');
 const [target,selectTarget]=useState<'Hair'|'Skin'>('Hair');
 const [swatch,suggest]=useState<number|null>(null);
 const [edit,customize]=useState(false);
 const image=useRef<HTMLInputElement>(null);
 const [tone,setTone]=useState(1),[locks,setLocks]=useState(3),[style,setStyle]=useState(0),[glasses,wear]=useState(false);
 const skinNames=['Peach','Honey','Caramel','Chestnut','Umber'],hairNames=['Brown','Black','Auburn','Blond','Hazel'];
 const pilot=[tone,locks,style,cap,Number(glasses)].join('');
 function swatches(title:string,palette:string[],names:string[],value:number,select:(n:number)=>void){
  return <div className="palette" role="group" aria-label={title}><b>{title}</b>
    {palette.map((c,i)=><button key={c} className="color" style={{background:c}} aria-pressed={value===i} aria-label={names[i]} onClick={()=>{suggest(null);select(i);}}>{value===i&&<Check/>}</button>)}
  </div>;
 }
 const valid=validName(name.trim())&&agree&&!busy;
 const actual=places.filter(p=>p.address.trim());
 const change=(i:number,p:Partial<Place>)=>setPlaces(places.map((s,j)=>i===j?{...s,...p}:s));
 async function prepare(){
  if(!valid)return;
  work(true);warn('');tell('');
  try{
   const id=freshId(),key=newRouteKey();
   const data=await sealRequest({id,key,v:1,name:name.trim(),aircraft:plane[0],pilot,photo:passPhoto(photo,include&&!ai),...(ai?{pilotAI:true as const,pilotPhoto:photo}:{}),places:actual,route});
   const packet=new File([data],'Flight-request-'+id.slice(0,6)+'.txt',{type:'text/plain'});
   remember(actual.length>0&&rememberRouteKey(id,key));ready(packet);window.scrollTo(0,0);
  }catch{warn('Couldn’t make the file. Try Safari or Chrome, or remove the photo.');}
  finally{work(false);}
 }
 async function share(){
  if(!file)return;
  try{await navigator.share({files:[file]});tell('Check your message for the attachment. Keep the file until you get the pass.');}
  catch(e){if((e as Error).name!=='AbortError')tell('Use Save file and attach it to a message instead.');}
 }
 function download(){
  if(!file)return;
  const url=URL.createObjectURL(file);
  const a=document.createElement('a');a.href=url;a.download=file.name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  tell('Attach the saved .txt file in your conversation. Saving alone does not send it.');
 }
 return <main><header><Plane/>Plane Spotter <span>For parents</span></header>
 {file?<section className="complete">
   <Pilot code={pilot}/><h1>One last step</h1>
   <p>Send the file to the person who gave you this link. They’ll make Captain {name.trim()}’s flight and send back a boarding pass.</p>
   {typeof navigator.canShare==='function'&&navigator.canShare({files:[file]})&&<button className="go" onClick={share}><Share/>Share request</button>}
   <button className="save" onClick={download}><Download/>Save file</button>
   <small>{file.name} · Encrypted attachment</small>
   <p role="status">{notice||'Nothing has been sent yet. Use Share, or attach the saved file to a message.'}</p>
   {actual.length>0&&<p>{cached?'Open the finished pass in this same browser to unlock the flyover automatically.':'Ask for the separate flight key when your pass arrives.'}</p>}
   <button onClick={()=>{ready(null);consent(false);}}>Edit answers</button>
  </section>:<>
  <div className="intro"><div><h1>Plan a first flight</h1><p>A nickname is enough. Add any extras you’d like.</p></div></div>
  <section>
   <div className="ticket">
    <Pilot code={pilot}/><div><b>First flight</b><h2>Captain {validName(name.trim())?name.trim():'…'}</h2>
    <span>{plane[1]} · {actual.length?actual.length+(actual.length===1?' stop':' stops'):routeNames[route]}</span></div>
   </div>
   <label>Nickname<input autoComplete="off" value={name} onChange={e=>setName(e.target.value)} maxLength={16} placeholder="Sunny"/></label>
   <small>{name&&!validName(name.trim())?'Use letters, spaces, apostrophes or hyphens.':'Anyone with the finished pass can see this. Skip full names.'}</small>
   <button className="fold" aria-expanded={edit} aria-controls="pilot" onClick={()=>customize(!edit)}>
    Customize the pilot{ai?' · AI portrait':''} <ChevronDown/></button>
   <div className="editor" hidden={!edit} id="pilot">
    <input hidden ref={image} type="file" accept="image/*" onChange={async e=>{
     const f=e.target.files?.[0];e.target.value='';if(!f)return;
     work(true);photoWarn('');includePhoto(false);allowAI(false);consent(false);suggest(null);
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
      <button onClick={()=>{setPhoto('');includePhoto(false);allowAI(false);consent(false);suggest(null);photoWarn('');}} aria-label="Remove photo"><X size={16}/>Remove</button>
     </div>
     {swatch===null?<small>Tap the photo to match a {target.toLowerCase()} color or pick a swatch below.</small>:
      <button className="match" onClick={()=>{(target==='Hair'?setLocks:setTone)(swatch);suggest(null);}}>
       <span style={{background:(target==='Hair'?hair:skin)[swatch]}}/>Use {(target==='Hair'?hairNames:skinNames)[swatch]} for {target.toLowerCase()}
      </button>}
     <div className="portrait-choice">
      <label className="consent"><input type="checkbox" checked={ai} onChange={e=>{allowAI(e.target.checked);includePhoto(false);consent(false);}}/>Make a custom AI pilot</label>
      <small>I allow the maker to send this photo to OpenAI to illustrate my child as a pilot. Anyone with the gift link or pass can see the illustration.</small>
     </div>
     {!ai&&<label className="consent"><input type="checkbox" checked={include} onChange={e=>{includePhoto(e.target.checked);consent(false);}}/>Include photo on boarding pass only</label>}
     <small>{ai?'The picture goes to the maker for illustration only. The original stays off the pass.':include?'The maker gets a print copy. The app uses your cartoon.':'The photo stays on this device. The pass and game use the drawing.'}</small>
    </div>:<>
     <button className="photo" disabled={busy} onClick={()=>image.current?.click()}><Camera/>Add a photo · optional</button>
     <small>Optional · Choose a photo for an AI pilot, or build a cartoon below.</small>
     <Pilot code={pilot}/>
    </>}
    {photoError&&<p role="alert">{photoError}</p>}
    {swatches('Cap',colors,['Blue','Teal','Red','Purple'],cap,color)}
    {swatches('Skin',skin,skinNames,tone,setTone)}
    {swatches('Hair',hair,hairNames,locks,setLocks)}
    <div className="looks">{styles.map((label,i)=><button key={label} aria-pressed={style===i} onClick={()=>setStyle(i)}>{label}</button>)}
     <button aria-pressed={glasses} onClick={()=>wear(!glasses)}>Glasses</button></div>
    <button className="wide done" onClick={()=>customize(false)}><Check/>Done</button>
   </div>
  </section>
  <section className="choices">
   <details>
    <summary><Plane/><div>Aircraft & scenery<small>{plane[1]} · {routeNames[route]}</small></div><ChevronDown/></summary>
    <div className="planes">{planes.map(p=><button key={p[0]} aria-pressed={p===plane} onClick={()=>pick(p)}><img src={'../cards/fleet/'+p[2]+'-small.webp'} alt=""/>{p[1]}</button>)}</div>
    <label>Scenic flight<select value={route} onChange={e=>choose(+e.target.value)}>{routeNames.map((r,i)=><option value={i} key={r}>{r}</option>)}</select></label>
   </details>
   <details>
    <summary><MapPin/><div>Fly past familiar places<small>{actual.length?actual.length+' of 4 places added':'Optional · Up to 4 places'}</small></div><ChevronDown/></summary>
    <p>Add a park, landmark or street address in flight order. Distant stops get their own chapters. {routeNames[route]} is the backup.</p>
    {places.map(({address,label},i)=><div className="place" key={i}>
     <div><b>{i+1}</b><select aria-label={'Stop '+(i+1)+' name'} value={label} onChange={e=>change(i,{label:e.target.value})}>{labels.filter(l=>l!=='Airport'||i===0).map(l=><option key={l}>{l}</option>)}</select><button aria-label={'Remove stop '+(i+1)} onClick={()=>setPlaces(places.filter((_,j)=>j!==i))}><X/></button></div>
     <input autoComplete="off" aria-label={'Stop '+(i+1)+' address'} placeholder="Place or address, city, state" maxLength={180} value={address} onChange={e=>change(i,{address:e.target.value})}/>
    </div>)}
    {places.length<4&&<button className="wide" onClick={()=>setPlaces([...places,{label:['Home','Grandparents','Park','Headquarters'][places.length],address:''}])}><Plus/>Add a place</button>}
    {places.length>0&&<small>Only share places you have permission to use. The maker may look them up with Photon or a map service. The game requests map imagery around the route. This browser saves an unlock key for the finished flight.</small>}
   </details>
  </section>
  <div className="privacy"><LockKeyhole/><span>You’ll choose who gets the encrypted file. The maker can see your nickname and pilot choices{ai?', the photo for AI illustration':include?' plus the print photo':''}{actual.length?' and the places you added':''}.</span></div>
  <label className="consent"><input type="checkbox" checked={agree} onChange={e=>consent(e.target.checked)}/>I’m a parent or guardian and agree to share these details with the maker for this gift.</label>
  {error&&<p role="alert">{error}</p>}
  <button disabled={!valid} className="go" onClick={prepare}>{busy?'Preparing…':'Make request file'}</button>
 </>}
 </main>;
}
createRoot(document.getElementById('root')!).render(<Form/>);
