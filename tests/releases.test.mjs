import test from 'node:test';
import {strict as assert} from 'node:assert';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {editions,audit} from '../tools/releases.mjs';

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
