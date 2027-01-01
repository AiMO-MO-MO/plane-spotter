import {build} from 'esbuild';
import {cpSync,copyFileSync,existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {starterDeck,fieldGuide,photoTour} from './catalog.mjs';

const custom=process.argv[2];
const file=resolve(custom||'edition.json');
import {publicSettings} from './tools/releases.mjs';
const edition=publicSettings(JSON.parse(readFileSync(file,'utf8')));
const {id,brand,title,shortName,starterCards}=edition;
if(typeof id!=='string'||!/^[a-z0-9][a-z0-9-]{0,47}$/.test(id)
 ||typeof brand!=='string'||(custom&&!brand.trim())||![title,shortName].every(s=>typeof s==='string'&&s.trim())
 ||(edition.licensedOpenSky!==undefined&&typeof edition.licensedOpenSky!=='boolean')
 ||!Array.isArray(starterCards)||!starterCards.every(s=>typeof s==='string'))
 throw new Error('Check edition ID, names and starter cards.');
if(custom&&['plane-spotter','workshop'].includes(id))throw new Error('Give this edition a unique ID.');
if(!custom&&id!=='plane-spotter')throw new Error('Keep the shared gift album namespace stable.');
for(const card of starterDeck(starterCards)){
 const guide=fieldGuide(card.aircraft);
 if(guide.example||!photoTour(guide.image?.image)||!existsSync('static/'+guide.image.image))
  throw new Error('Choose a card with a matching photo tour instead of '+card.key);
}
const out=custom?'builds/'+id:'dist';
// A detector update also invalidates its loader and the top-level app on every edition.
const tag=text=>createHash('sha256').update(text).digest('hex').slice(0,12);
const assetText=name=>readFileSync('static/'+name,'utf8').replaceAll('\r\n','\n');
const tools=assetText('photo-tools.mjs').replace(
 /\.\/(vision-core\.mjs|vision-index\.json)(?:\?v=[\w-]+)?/g,
 (_,name)=>'./'+name+'?v='+tag(assetText(name))
);
await build({entryPoints:['main.tsx'],outfile:out+'/app.js',alias:{'@edition':file},
 define:{__PHOTO_TOOLS_URL__:JSON.stringify('./photo-tools.mjs?v='+tag(tools)),__LICENSED_OPENSKY__:String(edition.licensedOpenSky===true)},
 bundle:true,format:'esm',platform:'browser',target:'es2022',jsx:'automatic',minify:true,legalComments:'eof'});
cpSync('static',out,{recursive:true});
writeFileSync(out+'/photo-tools.mjs',tools);
const css=['styles.css','components/boarding.css','components/flight-guide.css','components/learn.css'].map(path=>readFileSync(path,'utf8').replaceAll('\r\n','\n'));
writeFileSync(out+'/styles.css',css.join('\n'));
if(!custom){
 const {tour}=await import('./tools/tour.mjs');
 const shots=tour();
 const tourCSS='@import url("../styles.css?v='+tag(css.join('\n'))+'");\n'+shots.css;
 await build({entryPoints:['request/main.tsx'],outfile:out+'/request/form.js',external:['*.woff2'],bundle:true,platform:'browser',target:'es2022',jsx:'automatic',minify:true,legalComments:'eof'});
 writeFileSync(out+'/request/tour.css',tourCSS);
 const tourLink='<link rel="stylesheet" href="./tour.css?v='+tag(tourCSS)+'">';
 const form=readFileSync('request/index.html','utf8')
  .replace('<!--APP_TOUR-->',()=>shots.html.replaceAll('"><div class="shot ', '">'+tourLink+'<div class="shot '))
  .replace(/\.\/(form\.(?:css|js))/g,(url,asset)=>
  url+'?v='+createHash('sha256').update(readFileSync(out+'/request/'+asset)).digest('hex').slice(0,12));
 writeFileSync(out+'/request/index.html',form);
}
if(custom)for(const asset of ['captain.webp','icon-192.png','icon-512.png']){
 const path=resolve(dirname(file),asset);
 if(existsSync(path))copyFileSync(path,out+'/'+asset);
}
const name=[brand,title].filter(Boolean).join(' ');
const manifest=JSON.parse(readFileSync('static/manifest.webmanifest','utf8'));
writeFileSync(out+'/manifest.webmanifest',JSON.stringify({...manifest,name,short_name:shortName},null,2)+'\n');
const html=readFileSync('index.html','utf8')
 .replace(/<title>.*<\/title>/,()=>'<title>'+name.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</title>')
 .replace(/\.\/(app\.js|styles\.css)/g,(url,asset)=>url+'?v='+createHash('sha256').update(readFileSync(out+'/'+asset)).digest('hex').slice(0,12));
writeFileSync(out+'/index.html',html);
writeFileSync(out+'/.nojekyll','');
console.log('Built',out,'with',starterCards.length,'starter cards.');

