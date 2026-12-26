import {Star} from 'lucide-react';
import type {Rarity} from '../lib/plane-discovery';

export default function RarityMark({rating}:{rating:Rarity|null}){
 if(!rating||rating.tier==='everyday')return null;
 return <span className={'rarity-mark '+rating.tier}><Star size={14} fill="#ffce47" aria-hidden="true"/>{rating.label}</span>;
}
