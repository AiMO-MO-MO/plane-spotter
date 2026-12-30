import test from 'node:test';
import {strict as assert} from 'node:assert';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {publicSettings,editions,audit,verifyDetector,protectedPage} from '../tools/releases.mjs';
import {readFileSync} from 'node:fs';

test('both pages reject framing and only the spotter can request sensors',()=>{
 const rules=readFileSync('static/_headers','utf8').trim().split(/\r?\n\r?\n/);
 for(const parent of [true,false]){
  const headers=new Headers();
  for(const rule of rules){
   const [path,...lines]=rule.split(/\r?\n/);
   if(path!=='/*'&&path!==(parent?'/request/*':'/'))continue;
   for(const line of lines){
    const i=line.indexOf(':');
    headers.append(line.slice(0,i).trim(),line.slice(i+1).trim());
   }
  }
  assert(protectedPage(headers,parent));
  assert(!protectedPage(headers,!parent));
  headers.delete('content-security-policy');
  assert(!protectedPage(headers,parent));
 }
});

function directory(t){
 const root=mkdtempSync(join(tmpdir(),'edition-test-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 return root;
}
test('batch builds reject duplicate editions and keep the maker and demo separate',t=>{
 const root=directory(t);
 function add(name,id){
  const dir=join(root,name);
  mkdirSync(dir,{recursive:true});
  writeFileSync(join(dir,'edition.json'),JSON.stringify({id}));
 }
 add('one','cloud-club');
 assert.equal(editions(root)[0].id,'cloud-club');
 for(const id of ['cloud-club','workshop','plane-spotter','../elsewhere']){
  add('two',id);
  assert.throws(()=>editions(root),/reserved/);
 }
});
test('a leftover export, a maker key or missing files block a release',t=>{
 const root=directory(t),out=join(root,'output'),assets=join(root,'static');
 mkdirSync(out);mkdirSync(assets);
 assert.throws(()=>audit(out,false,assets),/Missing/);
 for(const name of ['app.js','index.html','styles.css','.nojekyll'])writeFileSync(join(out,name),'');
 audit(out,false,assets);
 assert.throws(()=>audit(out,true,assets),/Missing/);
 writeFileSync(join(out,'app.js'),JSON.stringify({kty:'RSA',dp:'a'.repeat(80)}));
 assert.throws(()=>audit(out,false,assets),/Private key/);
 writeFileSync(join(out,'app.js'),'');
 writeFileSync(join(out,'Flight-request-test.txt'),'dummy');
 assert.throws(()=>audit(out,false,assets),/Unexpected/);
});

test('private fields and existing album namespaces cannot enter custom editions',()=>{
 assert.throws(()=>publicSettings({id:'cloud',address:'not public'}),/unrecognized/);
 for(const id of ['gift-1234567890abcdef','preview-gift-1234567890abcdef'])
  assert.throws(()=>publicSettings({id}),/album/);
 assert.equal(publicSettings({id:'cloud'}).id,'cloud');
});

test('a stale detector path cannot be shipped with an updated model',t=>{
 const root=directory(t);
 writeFileSync(join(root,'app.js'),'./photo-tools.mjs?v=123');
 writeFileSync(join(root,'photo-tools.mjs'),'// new model');
 assert.throws(()=>verifyDetector(root),/Outdated detector/);
});
