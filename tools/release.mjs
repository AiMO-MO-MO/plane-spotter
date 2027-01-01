import {existsSync,readFileSync,statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {gzipSync} from 'node:zlib';
import {editions,audit,compareLive,core,verifyDetector} from './releases.mjs';

function run(...args){
 execFileSync(process.execPath,args,{stdio:'inherit',timeout:120000,windowsHide:true});
}
const extra=editions();
const tsc='node_modules/typescript/bin/tsc';
run(tsc,'--noEmit');
run('--test','--test-reporter=dot','tests/*.test.mjs');
run('build.mjs');
audit('dist',true);
verifyDetector('dist');
for(const {id,file} of extra){
 run('build.mjs',file);
 audit('builds/'+id,false);
 verifyDetector('builds/'+id);
}
for(const name of ['app.js','styles.css','request/form.js','request/form.css']){
 const path='dist/'+name;
 console.log(name,statSync(path).size,'bytes,',gzipSync(readFileSync(path)).length,'bytes gzipped');
}
if(existsSync('workshop/check-request.mjs')){
 run(tsc,'-p','workshop');
 run('workshop/check-request.mjs');
 if(existsSync('workshop/check-mail.mjs'))run('workshop/check-mail.mjs');
 if(existsSync('workshop/check-review.mjs'))run('workshop/check-review.mjs');
 if(existsSync('workshop/check-desk.mjs'))run('workshop/check-desk.mjs');
 if(existsSync('workshop/check-delivery.mjs'))run('workshop/check-delivery.mjs');
 run('workshop/build.mjs');
 if(existsSync('workshop/check-pilot.mjs'))run('workshop/check-pilot.mjs');
 const file='Captain Workshop.html';
 const html=path=>readFileSync(path,'utf8').replaceAll('\r\n','\n');
 console.log(existsSync(file)&&html(file)===html('builds/workshop/'+file)
  ?'Local maker matches.':'Maker built. Review builds/workshop before replacing your local copy.');
}else console.log('Private maker not installed. Request import not verified.');
console.log('Prepared one shared app for all passes and '+extra.length+' separate editions. Nothing published.');
if(process.argv.includes('--live')){
 const changed=await compareLive();
 if(changed.length){
  console.error('Live differs from this build: '+changed.join(', '));
  process.exitCode=1;
 }else console.log('Live app and parent form match all '+core.length+' checked files.');
}
