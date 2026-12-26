import {build} from 'esbuild';
import {cpSync,copyFileSync,writeFileSync} from 'node:fs';
const result=await build({entryPoints:['main.tsx'],outfile:'dist/app.js',bundle:true,format:'esm',platform:'browser',target:'es2022',jsx:'automatic',minify:true,metafile:true,legalComments:'eof'});
cpSync('static','dist',{recursive:true});
for(const file of ['styles.css','index.html'])copyFileSync(file,'dist/'+file);
writeFileSync('dist/.nojekyll','');
console.log('Built',Object.keys(result.metafile.inputs).length,'modules.');

