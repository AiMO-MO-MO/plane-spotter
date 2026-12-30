// Change the primary address only after testing a migration. Issued QR codes
// remain pinned to their original URL. Keep old hosts serving the same keys.
const issued='https://aimo-mo-mo.github.io/plane-spotter/';

function baseAddress(input){
 const url=new URL(input);
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||
    !url.pathname.endsWith('/')||url.href!==input||!/^\/(?:[\w-]+\/)*$/.test(url.pathname))
  throw Error('Use a canonical HTTPS address ending in a slash.');
 return url.href;
}
export function addresses(primary,previous=[]){
 const base=baseAddress(primary);
 const trusted=new Set([base,...previous.map(baseAddress)]);
 return {
  base,
  request:new URL('request/',base).href,
  accepts(url){
   return !url.username&&!url.password&&trusted.has(url.origin+url.pathname)&&
    (url.search===''||url.search==='?preview');
  }
 };
}
export const published=addresses('https://little-pilot-spotter.pages.dev/',[issued]);
