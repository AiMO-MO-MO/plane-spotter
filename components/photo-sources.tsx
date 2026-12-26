import {museumPlane} from '../lib/heritage.mjs';
import {guidePhotos} from '../lib/aircraft-reference';
import {cardProfile} from '../lib/field-guide';
import {guide} from '../lib/texas-guide';

export default function PhotoSources(){
 return <main className="sources"><a href="./">Back to Plane Spotter</a>
  <h1>Flight data</h1>
  <p>Data: <a href="https://avioadsb.org/">AvioADSB</a> (<a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</a>). Reports are filtered, grouped by aircraft and converted for display.</p>
  <h1>Aircraft photography</h1>
  <p>These photographs from Wikimedia Commons were resized and converted to WebP. Each retains the license shown below.</p>
  {Object.keys(guidePhotos).map(code=>{
   const name=museumPlane({registration:code})?.nickname||(code==='SST'?'Concorde (supersonic jet)':guide.find(p=>p.code===code)?.name||cardProfile({type:code,name:''}).name);
   const picture=guidePhotos[code];
   if(!picture)return null;
   const license=picture.imageLicense.match(/^CC (BY(?:-SA)?) ([0-9.]+)$/);
   const url=license?'https://creativecommons.org/licenses/'+license[1].toLowerCase()+'/'+license[2]+'/':
    picture.imageLicense==='CC0'?'https://creativecommons.org/publicdomain/zero/1.0/':undefined;
   const title=decodeURIComponent(picture.imageSource.split('File:')[1]).replaceAll('_',' ');
   return <p key={code}><strong>{name}</strong><br/><a href={picture.imageSource}>{title}</a> · {picture.imageCredit} · {url?<a href={url}>{picture.imageLicense}</a>:picture.imageLicense}</p>;
  })}
 </main>;
}
