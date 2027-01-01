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
const {prepareAnswers,supportsFileShare,validPhotoChoice,readStops}=m.exports;
test('route import reads only one to four short plain-text places in order',()=>{
 assert.deepEqual(readStops(' Austin, TX \r\n\r\n Golden Gate Bridge '),['Austin, TX','Golden Gate Bridge'].map(address=>({address,label:'Favorite place'})));
 for(const input of ['  ','a\nb\nc\nd\ne','a'.repeat(181),'\u0000hello','\ufffd'])assert.throws(()=>readStops(input));
});
test('selecting a picture requires a deliberate use choice before sending',()=>{
 assert.equal(validPhotoChoice('',null),true);
 assert.equal(validPhotoChoice('selected',null),false);
 for(const choice of ['local','print','ai'])assert.equal(validPhotoChoice('selected',choice),true);
});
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
test('reorder intact stops, preserve the airport and warn on adjacent repeats',()=>{
 const {earlier,stopIssue}=m.exports;
 const a={label:'Airport',address:'Austin'},b={label:'Park',address:'Park, TX'},c={label:'Home',address:'West'},d={label:'Lake',address:' PARK   tx '};
 const input=[a,b,c,d];
 assert.deepEqual(earlier(input,1),input);
 assert.deepEqual(earlier(input,3),[a,b,d,c]);
 assert.match(stopIssue([b,{...c,address:''},d]),/1 and 3/);
 assert.equal(stopIssue(input),'');
 assert.match(stopIssue(earlier(input,3)),/2 and 3/);
 assert.equal(stopIssue([a,{...d,address:''},c]),'');
});
test('an unsupported share sheet still offers a local download',()=>{
 const file=new File(['non-sensitive test data'],'Flight-request.txt',{type:'text/plain'});
 const share=()=>assert.fail('Checking support must not send a file');
 assert(supportsFileShare(file,{share,canShare:({files})=>files?.[0]===file}));
 for(const mock of [{},{share},{canShare:()=>true},{share,canShare:()=>false},{share,canShare:()=>{throw Error('unavailable')}}])assert(!supportsFileShare(file,mock));
 const html=readFileSync('request/index.html','utf8');
 assert.match(html,/connect-src 'self'/);
 assert.match(html,/form-action 'none'/);
});

test('a cartoon with a local color reference and a blank stop shares neither photo nor address',()=>{
 const data=prepareAnswers({...base,photo,choice:'local',places:[{label:'Favorite place',address:'  '}],reply:'   '});
 assert.deepEqual(data.places,[]);
 assert(!('reply' in data));
 assert.equal(data.photo,'');
 assert(!('pilotPhoto' in data));
 assert(!('pilotAI' in data));
});
test('a custom captain and favorite stop include only the selected portrait and entered place',()=>{
 const place={label:'Favorite place',address:'City park, Austin, TX'};
 const data=prepareAnswers({...base,photo,choice:'ai',places:[place,{label:'Park',address:''}]});
 assert.deepEqual(data.places,[place]);
 assert.equal(data.pilotPhoto,photo);
 assert.equal(data.photo,'');
 assert.equal(data.pilotAI,true);
 assert(!('reply' in data));
});

test('a new stop must be finished or removed before review',()=>{
 const {routeIssue}=m.exports;
 const place={label:'Park',address:'City park'};
 assert.equal(routeIssue([]),'');
 assert.equal(routeIssue([place]),'');
 assert.match(routeIssue([place,{label:'Home',address:'   '}]),/stop 2/);
 assert.match(routeIssue([place,place]),/same address/);
});
test('delivery guidance reflects email, a text reference or private transfer',()=>{
 const {deliveryNote}=m.exports;
 assert.match(deliveryNote(true,' test@example.com '),/email you.*after I review/);
 assert.match(deliveryNote(true,'  '),/reference to text/);
 assert.match(deliveryNote(false,'test@example.com'),/file.*privately/);
 assert.match(deliveryNote(false,''),/file.*privately/);
});
