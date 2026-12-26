import {createRoot} from 'react-dom/client';
import PlaneApp from './components/plane-app';
import SampleHangar from './components/sample-hangar';
import PhotoSources from './components/photo-sources';

const params=new URLSearchParams(location.search);
createRoot(document.getElementById('root')!).render(
 params.has('explore')?<SampleHangar/>:params.has('credits')?<PhotoSources/>:<PlaneApp/>
);

