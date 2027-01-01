import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {giftBase} from '../lib/gifts.ts';

// This file is bundled verbatim. Avoid leaking an accidental address, key or
// other local maker data even when an extra option would be ignored by the UI.
export function publicSettings(edition){
 const allowed=new Set(['id','brand','title','shortName','starterCards','licensedOpenSky']);
 if(!edition||Object.keys(edition).some(k=>!allowed.has(k)))throw Error('Remove unrecognized options from the public edition file.');
 if(typeof edition.id==='string'&&/^(?:preview-)?gift-[0-9a-f]{16}$/.test(edition.id))
  throw Error('An edition cannot reuse a personal gift album ID.');
 return edition;
}

export function editions(root='editions'){
 const ids=new Set(['plane-spotter','workshop']);
 if(!existsSync(root))return [];
 return readdirSync(root,{withFileTypes:true}).filter(entry=>entry.isDirectory()).map(entry=>{
  const file=join(root,entry.name,'edition.json');
  const {id}=publicSettings(JSON.parse(readFileSync(file,'utf8')));
  if(typeof id!=='string'||!/^[a-z0-9][a-z0-9-]{0,47}$/.test(id)||ids.has(id))
   throw Error('Invalid, duplicate or reserved edition ID in '+file);
  ids.add(id);
  return {id,file};
 });
}

function files(dir,prefix=''){
 const items=[];
 for(const f of readdirSync(dir,{withFileTypes:true})){
  if(!prefix&&f.name==='.git')continue;
  const name=prefix+f.name;
  if(f.isSymbolicLink())throw Error('Unexpected symlink in output: '+name);
  if(f.isDirectory())items.push(...files(join(dir,f.name),name+'/'));
  else items.push(name);
 }
 return items;
}
export function audit(out,primary,assets='static'){
 const expected=new Set([...files(assets),'app.js','styles.css','index.html','.nojekyll']);
 if(primary)for(const x of ['request/index.html','request/form.js','request/form.css','request/tour.css'])expected.add(x);
 for(const name of files(out)){
  if(!expected.delete(name)||/(request-key|badge-private|inbox-private|flight-request-|private-gift-list|pilot-reference|plane-album|workshop|\.env|\.pem$|\.key$|^_worker\.js|^functions\/)/i.test(name))
   throw Error('Unexpected file. Review before publishing '+out+'/'+name);
  if(/\.(?:js|mjs|html|css|json)$/i.test(name)){
   const source=readFileSync(join(out,name),'utf8');
   if(/["']?kty["']?\s*:\s*["']EC["']/.test(source)&&/\bd["']?\s*:\s*["'][\w-]{43}["']/.test(source))
    throw Error('Private signing key in output: '+name);
   if(/-----BEGIN [\w ]*PRIVATE KEY-----|["']?kty["']?\s*:\s*["']RSA["']/i.test(source)&&
    /-----BEGIN [\w ]*PRIVATE KEY-----|\b(?:dp|dq|qi)["']?\s*:\s*["'][\w-]{60}/.test(source))
    throw Error('Private key in output: '+name);
  }
 }
 if(expected.size)throw Error('Missing output: '+[...expected].join(', '));
}

export function verifyDetector(out){
 const text=name=>readFileSync(join(out,name),'utf8').replaceAll('\r\n','\n');
 for(const [parent,child] of [['app.js','photo-tools.mjs'],['photo-tools.mjs','vision-core.mjs'],['photo-tools.mjs','vision-index.json']]){
  const version=createHash('sha256').update(text(child)).digest('hex').slice(0,12);
  if(!text(parent).includes('./'+child+'?v='+version))throw Error('Outdated detector reference: '+parent+' to '+child);
 }
}

// Only fixed public paths are requested. Never look up an individual pass.
export const core=['index.html','app.js','styles.css','request/index.html','request/form.js','request/form.css','request/tour.css','vision-core.mjs','photo-tools.mjs','vision-index.json','manifest.webmanifest'];
export function protectedPage(headers,parent){
 const policy=headers.get('permissions-policy')?.split(',').map(rule=>rule.trim())||[];
 const csp=headers.get('content-security-policy')?.split(';').map(rule=>rule.trim())||[];
 return headers.get('x-frame-options')==='DENY'&&headers.get('x-content-type-options')==='nosniff'&&
  csp.includes("frame-ancestors 'none'")&&policy.includes('microphone=()')&&
  ['camera','geolocation','accelerometer','gyroscope','magnetometer'].every(sensor=>policy.includes(sensor+(parent?'=()':'=(self)')));
}
export async function compareLive(load=fetch){
 const mismatch=[];
 const tag=Date.now();
 for(const name of core){
  const url=new URL(name.replace(/index\.html$/,''),giftBase);
  url.searchParams.set('check',String(tag));
  const response=await load(url,{signal:AbortSignal.timeout(10000),redirect:'error',credentials:'omit'});
  if(!response.ok)throw Error('Live check unavailable for '+name+' (HTTP '+response.status+')');
  if(name.endsWith('index.html')&&!protectedPage(response.headers,name.startsWith('request/')))mismatch.push(name+' headers');
  const normalized=s=>s.replaceAll('\r\n','\n');
  if(normalized(await response.text())!==normalized(readFileSync('dist/'+name,'utf8')))mismatch.push(name);
 }
 return mismatch;
}
