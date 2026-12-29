import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';

const result=buildSync({entryPoints:['request/main.tsx'],outdir:'memory',bundle:true,write:false,
 platform:'node',format:'cjs',jsx:'automatic',external:['*.woff2']});
const js=result.outputFiles.find(f=>f.path.endsWith('.js')).text;
const m={exports:{}};
new Function('module','require',js)(m,createRequire(import.meta.url));
const {prepareAnswers,supportsFileShare}=m.exports;
const photo='data:image/jpeg;base64,ZmFrZQ==';
const base={name:' Sunny ',pilot:'13000',plane:'C172',route:2,places:[],photo:'',choice:'local'};

test('a nickname-only request excludes unused inputs and keeps each gift separate',()=>{
 const a=prepareAnswers({...base,extra:'never serialize',places:[{label:'Home',address:' '}]});
 const b=prepareAnswers(base);
 assert.equal(a.name,'Sunny');
 assert.equal(a.photo,'');
 assert.deepEqual(a.places,[]);
 assert.ok(!('extra' in a)&&!('pilotPhoto' in a)&&!('pilotAI' in a));
 assert.notEqual(a.id,b.id);
 assert.notEqual(a.key,b.key);
});
test('editing photo choices cannot include a reference without explicit consent',()=>{
 const local=prepareAnswers({...base,photo});
 assert(!JSON.stringify(local).includes(photo));
 const print=prepareAnswers({...base,choice:'print',photo});
 assert.equal(print.photo,photo);
 assert(!('pilotAI' in print||'pilotPhoto' in print));
 const ai=prepareAnswers({...base,choice:'ai',photo});
 assert.equal(ai.pilotPhoto,photo);
 assert.equal(ai.pilotAI,true);
 assert.equal(ai.photo,'');
 const removed=prepareAnswers({...base,choice:'ai',photo:''});
 assert(!('pilotAI' in removed||'pilotPhoto' in removed));
});
test('only entered flight stops are sent, in order and without extra metadata',()=>{
 const input=[{label:'Park',address:'  City park  ',junk:'other'},{label:'Lake',address:''},{label:'Home',address:'Hill'}];
 const request=prepareAnswers({...base,places:input});
 assert.deepEqual(request.places,[{label:'Park',address:'City park'},{label:'Home',address:'Hill'}]);
 assert.equal(input[0].address,'  City park  ');
 assert.equal(request.photo,'');
});
test('an unsupported share sheet still offers a local download',()=>{
 const file=new File(['non-sensitive test data'],'Flight-request.txt',{type:'text/plain'});
 const share=()=>assert.fail('Checking support must not send a file');
 assert(supportsFileShare(file,{share,canShare:({files})=>files?.[0]===file}));
 for(const mock of [{},{share},{canShare:()=>true},{share,canShare:()=>false},{share,canShare:()=>{throw Error('unavailable')}}])assert(!supportsFileShare(file,mock));
 const html=readFileSync('request/index.html','utf8');
 assert.match(html,/connect-src 'none'/);
 assert.match(html,/form-action 'none'/);
});
