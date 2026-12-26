"use client";
import {tailLabel} from '../lib/display-words';
import {Fragment} from 'react';
import GuideTop from './guide-top';
import RarityMark from './rarity-mark';
import Airframe from './airframe';
import {guidePlane} from '../lib/texas-guide';
import {Plane,Camera,Helicopter,Fan,PlaneTakeoff,Send,Wind,LayoutGrid,Cloud,Heart} from 'lucide-react';
import {fieldGuide,cardProfile} from '../lib/field-guide';
import {planeDiscovery} from '../lib/plane-discovery';
import {favoriteKeys,type CollectedPlane} from '../lib/collection';

const filters=[
 ['all','All',LayoutGrid],['favorites','Favorites',Heart],['jet','Jets',Plane],['prop','Props',Fan],['helicopter','Helis',Helicopter],
 ['vintage','Vintage',PlaneTakeoff],['military','Military',Send],['glider','Gliders',Wind],['unknown','Other',Cloud]
] as const;
export default function CollectionShelf({cards,onOpen,onSpot,filter,onFilter,hideFilters,favorites=[],onFavorite}:{
 favorites?:string[];onFavorite?:(card:CollectedPlane)=>void;
 cards:CollectedPlane[];onOpen:(p:CollectedPlane)=>void;onSpot?:()=>void;filter:string;onFilter?:(key:string)=>void;hideFilters?:boolean;
}){
 const hearts=new Set(favorites);
 const items=cards.map(card=>{
  const profile=cardProfile(card.aircraft);
  const loved=hearts.size>0&&favoriteKeys(cards,card).some(k=>hearts.has(k));
  return {card,loved,profile,d:planeDiscovery(card.aircraft),guide:fieldGuide(profile)};
 });
 const present=new Set(items.map(item=>item.d.icon));
 const hasHearts=!!onFavorite&&items.some(i=>i.loved);
 const choices=filters.filter(([key])=>key==='favorites'?hasHearts:key==='all'||present.has(key));
 const active=choices.some(([key])=>key===filter)?filter:'all';
 const visible=items.filter(({d,loved})=>active==='favorites'?loved:active==='all'||active===d.icon);
 return <section className={onFavorite?"hangar our-hangar":"hangar"}>
  {!hideFilters&&(present.size>1||hasHearts)&&<div className="aircraft-filters" role="group" aria-label="Show aircraft by kind">
   {choices.map(([key,label,Icon])=><button className={'frame-'+key} key={key} aria-pressed={active===key}
    aria-label={key==='helicopter'?'Helicopters':key==='prop'?'Prop planes':label}
    onClick={()=>onFilter?.(active===key?'all':key)}><Icon size={25}/>{label}</button>)}
  </div>}
  {items.length?<div className="collection-grid">{visible.map(({card,loved,profile,d,guide:{image}},i)=>{
   const model=guidePlane(profile.type);
   const title=d.nickname||profile.name||d.label;
   const Icon=d.icon==='helicopter'?Helicopter:Plane;
   const photos=card.history.filter(s=>s.photo).length;
   const entry=<button className={'collection-mini frame-'+d.icon} key={card.key} onClick={()=>onOpen(card)}>
    <span className="mini-picture">{image?.image?<img src={image.image.replace(".webp","-small.webp")} decoding="async" data-source={image.imageSource} data-author={image.imageCredit} data-license={image.imageLicense} style={image.sky?{objectFit:'contain',background:image.sky}:undefined} alt="" loading="lazy"/>:model?<Airframe model={model}/>:<Icon size={60}/>}</span>
    <strong>{title}</strong>{title!==d.label&&<small>{d.nickname?profile.name:d.label}</small>}{tailLabel(profile.registration)&&<span className="guide-tag">{tailLabel(profile.registration)}</span>}
    <RarityMark rating={d.rarity}/>
    {photos>0&&<span className="memory-count"><Camera size={16}/>{photos} {photos===1?'photo':'photos'}</span>}
   </button>;
   if(!onFavorite)return entry;
   return <Fragment key={card.key}>
    {card.key.startsWith('starter:')&&!visible[i-1]?.card.key.startsWith('starter:')&&<h2 className="starter-heading">Starter cards</h2>}
    <div className="keepsake">{entry}
    <button type="button" className="heart-plane" aria-label={'Favorite '+title} aria-pressed={loved}
     onClick={()=>{
      if(loved&&active==='favorites'&&visible.length===1)onFilter?.('all');
      onFavorite(card);
     }}><Heart size={24} fill={loved?'currentColor':'none'} strokeWidth={2.5}/></button>
   </div></Fragment>;
  })}</div>:<h2>My plane photos</h2>}
  {onFavorite&&<GuideTop/>}
  {onSpot&&<button className="primary collection-next" onClick={onSpot}><Camera size={26}/>Spot a plane</button>}
 </section>;
}
