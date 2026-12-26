// Each action has its own picture so the choice works before a child can read.
export default function PhotoArt({album=false}:{album?:boolean}){
 return <svg className="photo-art" viewBox="0 0 158 138" aria-hidden="true" fill="none" stroke="#203c5d" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
  <circle cx="79" cy="70" r="61" fill="#fff9e8" stroke="#fff2bb" strokeWidth="6"/>
  {album?<g>
   <rect x="26" y="16" width="98" height="104" rx="8" fill="#ffcb60" transform="rotate(-12 75 68)"/>
   <g transform="rotate(9 82 69)">
    <rect x="35" y="18" width="98" height="106" rx="8" fill="#fffdf4"/>
    <rect x="44" y="27" width="80" height="74" rx="4" fill="#89d7fc" strokeWidth="3"/>
    <circle cx="60" cy="43" r="9" fill="#ffcf55" stroke="none"/>
    <path d="M46 89q5-9 13-5 7-14 19-5 5 4 5 10 12-6 17 3 5-12 13-8 4-9 9-7v21H46Z" fill="#fff" stroke="none"/>
    <g transform="rotate(-30 85 65)" strokeWidth="3">
     <path d="m77 63-9-26 10 1 18 24" fill="#ff8a55"/>
     <path d="m58 69-5-21h8l9 11h32q14 0 14 8 0 5-12 6H83Z" fill="#fff5d8"/>
     <path d="M78 66 66 89h11l19-23Z" fill="#ff7955"/>
     <path d="M103 61v10m18-13v17"/>
    </g>
    <path d="M75 112h18" stroke="#9dbbd2"/>
   </g>
  </g>:<g transform="rotate(-7 79 70)">
   <rect x="34" y="31" width="24" height="15" rx="5" fill="#ef7050"/>
   <path d="M31 43h29l7-14h31l9 14h19q12 0 12 12v45q0 13-12 13H31q-12 0-12-13V55q0-12 12-12Z" fill="#4599d7"/>
   <path d="M19 64h119v27H19Z" fill="#9fdcf3" strokeWidth="3"/>
   <rect x="111" y="50" width="17" height="9" rx="3" fill="#fff4c8" strokeWidth="3"/>
   <circle cx="78" cy="77" r="32" fill="#fff9e8"/>
   <circle cx="78" cy="77" r="23" fill="#285986"/>
   <path d="M65 85q9 13 24 1" stroke="#6ad3f3" strokeWidth="5"/>
   <circle cx="71" cy="69" r="6" fill="white" stroke="none"/>
  </g>}
  <path d="m136 9 4 11 11 4-11 4-4 11-4-11-11-4 11-4Z" fill="#ffdc64" strokeWidth="3"/>
  <path d="m15 96 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#ffdc64" strokeWidth="3"/>
 </svg>;
}
