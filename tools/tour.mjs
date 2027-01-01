import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';

// Render the real components once with fixed examples. No camera hooks, map
// downloads, or flight lookups run when a parent opens the invitation.
export function tour(){
 const script=buildSync({
  entryPoints:['tools/tour.jsx'],alias:{'@edition':resolve('edition.json')},
  bundle:true,platform:'node',format:'cjs',jsx:'automatic',write:false
 }).outputFiles[0].text;
 const mod={exports:{}};
 new Function('module','require',script)(mod,createRequire(import.meta.url));
 let css=readFileSync('tools/tour.css','utf8').replaceAll('\r\n','\n');
 let n=0;
 const html=Object.entries(mod.exports.shots).map(([id,content])=>{
  const body=content.replace(/<link[^>]*>/g,'').replaceAll('src="./cards/','src="../cards/')
   .replace(/ style="([^"]*)"/g,(_,value)=>{
    if(/[{}<>]|url\(/i.test(value))throw Error('Unexpected example style');
    const key=++n;
    css+='\n[data-shot="'+key+'"]{'+value+'}';
    return ' data-shot="'+key+'"';
   });
  if(/<script|<video|<iframe| src="(?!\.\.\/cards\/)/i.test(body))throw Error('Unexpected tour content');
  return '<template id="demo-'+id+'"><div class="shot '+id+'" inert>'+body+'</div></template>';
 }).join('');
 return {html,css};
}
