import {buildSync} from 'esbuild';

// Run the same guide and photo lookups the browser uses before publishing.
const result=buildSync({
 stdin:{contents:`export * from './lib/sample-hangar';
 export {fieldGuide} from './lib/field-guide';
 export {photoTour} from './lib/photo-tour';
 export {planeDiscovery} from './lib/plane-discovery';`,resolveDir:'.'},
 bundle:true,platform:'node',format:'esm',write:false
});
const catalog=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
export const {starterDeck,allCards,fieldGuide,photoTour,planeDiscovery}=catalog;

