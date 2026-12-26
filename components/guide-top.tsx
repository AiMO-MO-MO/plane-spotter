'use client';
import {useEffect,useState} from 'react';
import {ArrowUp} from 'lucide-react';
export default function GuideTop(){
 const [show,setShow]=useState(false);
 useEffect(()=>{
  const check=()=>setShow(window.scrollY>window.innerHeight*.75);
  check();
  window.addEventListener('scroll',check,{passive:true});
  return ()=>window.removeEventListener('scroll',check);
 },[]);
 return show?<button className="guide-top" aria-label="Back to top" onClick={()=>window.scrollTo({top:0,behavior:'instant'})}><ArrowUp size={30}/></button>:null;
}
