import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {buildSync} from 'esbuild';

test('every aircraft picture has a full size file, thumbnail and credit',()=>{
 const catalog=readFileSync('lib/aircraft-reference.ts','utf8');
 const entries=[...catalog.matchAll(/\{"image":"\.\/cards\/fleet\/[^}]+\}/g)].map(x=>JSON.parse(x[0]));
 assert.ok(entries.length>=100);
 for(const item of entries){
  assert.ok(item.imageSource.startsWith('https://commons.wikimedia.org/'));
  assert.ok(item.imageCredit&&item.imageLicense);
  assert.ok(existsSync('static/'+item.image),item.image);
  assert.ok(existsSync('static/'+item.image.replace('.webp','-small.webp')),item.image);
 }
});

test('a static subdirectory can serve the site without a first-party API',()=>{
 const files=buildSync({entryPoints:['main.tsx'],bundle:true,write:false,platform:'browser',format:'esm',jsx:'automatic',minify:true}).outputFiles;
 const bundle=files[0].text;
 assert.doesNotMatch(bundle,/["']\/(?:api|cards|explore|photo-tools|fonts)\b/);
 assert.doesNotMatch(bundle,/\.chatgpt\.site|\/signin-with-chatgpt|x-family-pass/i);
 assert.match(bundle,/indexedDB\.open/);
 assert.equal(JSON.parse(readFileSync('static/manifest.webmanifest','utf8')).start_url,'./');
});

