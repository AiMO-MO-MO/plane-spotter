// Local-only packaging for a static staging host. Never point a web
// server or upload tool at the repository or the dist Git checkout.
import {cpSync,mkdirSync,mkdtempSync,existsSync} from 'node:fs';
import {basename,join} from 'node:path';
import {audit,verifyDetector} from './releases.mjs';
audit('dist',true);
verifyDetector('dist');
mkdirSync('builds/staging',{recursive:true});
const dir=mkdtempSync('builds/staging/preview-');
for(const name of ['site','paths/plane-spotter']){
 const root=join(dir,name);
 cpSync('dist',root,{recursive:true,filter:p=>basename(p)!=='.git'});
 if(existsSync(join(root,'.git')))throw Error('Unexpected Git metadata');
 audit(root,true);verifyDetector(root);
}
console.log(dir+'/site');
