import type {Scenery} from '../lib/airfields';

// Postcard pictures stay local. No imagery or 3D map is requested until takeoff.
export default function Postcard({scene}:{scene:Scenery}){
 const sunset=scene==='ridge'||scene==='city';
 const sea=scene==='beach'||scene==='bridge'||scene==='island'||scene==='lake';
 return <svg viewBox="0 0 200 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect width="200" height="140" fill={sunset?'#ffc389':'#88d9fa'}/>
  <circle cx="144" cy="39" r="21" fill={sunset?'#fff3b3':'#ffe488'}/>
  <path d="M13 47q1-9 14-9a15 15 0 0 1 28-4q17-4 21 13zM142 59q2-7 10-6a11 11 0 0 1 21-3q13-1 14 9z" fill="#fff" opacity=".9"/>
  <path d="M0 80Q35 53 69 70T140 72Q176 56 200 67V140H0Z" fill={sunset?'#bd7786':'#5eac98'}/>
  <path d="M0 92Q30 70 96 80T200 74V140H0Z" fill={sunset?'#a35969':'#95cf63'}/>
  {scene==='ridge'?<>
   <path fill="#d67744" d="M0 55H50L59 75H80L84 96H0ZM200 63H128L118 95L200 109Z"/>
   <path fill="#a24539" d="M0 68H39L44 83H64L69 102L110 140H0ZM200 79H151L135 111L105 140H200Z"/>
   <path fill="#ef9a57" d="M0 91L60 99L65 110L0 102ZM192 84L152 86L146 96L200 89V140H161L174 117L200 113Z"/>
   <path d="M110 88Q78 96 100 103T74 140H103Q146 117 108 102T110 88" fill="#61cbcb"/>
  </>:<>
   <path d="M0 89H200V140H0Z" fill={sea||scene==='city'?'#388abe':'#86bc58'}/>
   {(sea||scene==='city')&&<path d="M22 102h39m3 23h49m26-27h34m-66 13h26m7 19h37" stroke="#ace6ee" strokeWidth="4" strokeLinecap="round"/>}
   {scene==='bridge'&&<g stroke="#c44435" fill="none">
    <path d="M-6 76H202M52 32V103M142 32V103" strokeWidth="7"/>
    <path d="M0 71Q34 66 52 38Q97 102 142 38Q162 66 200 70" strokeWidth="4"/>
    <path d="M32 58V77M72 58V77M122 58V77M162 58V77" strokeWidth="3"/>
   </g>}
   {scene==='city'&&<>
    <path d="M0 90V72H32V51H55V90M68 90V43H76V28L92 39V90M96 90V65H118V90M125 90V53H149V90M150 90V74H200V90" fill="#34477b"/>
    <path d="M44 57V84M80 44V84M107 69V86M137 56V86" stroke="#ffe7a5" strokeWidth="8" strokeDasharray="4 5"/>
   </>}
   {scene==='lake'&&<>
    <path d="M0 89Q28 64 86 89ZM200 89Q153 57 114 89Z" fill="#397965"/>
    <path d="M105 51V96H72ZM111 65V96H133Z" fill="#fffdfa"/>
    <path d="M67 100H141L130 111H83Z" fill="#ed6346"/>
   </>}
   {(scene==='island'||scene==='beach')&&<>
    <path d="M0 107Q96 104 143 143H0Z" fill="#ffdc87"/>
    {scene==='island'?<>
     <path d="M92 89L138 54L153 62L170 58L209 89Z" fill="#39796a"/>
     <path d="M48 127Q47 87 70 55" fill="none" stroke="#9a5534" strokeWidth="10"/>
     <path d="M68 55Q29 25 17 69Q35 54 68 55Q31 64 50 90L68 55Q84 83 102 81Q96 59 68 55Q98 41 115 61Q104 21 68 55Q82 15 47 21Z" fill="#156951"/>
    </>:<>
     <path d="M31 104L85 59L105 89V109H31Z" fill="#ffede3"/>
     <path d="M49 106V72H94V107M25 73L69 43L111 73Z" fill="#ef634b"/>
     <path d="M62 106V86H82V106" stroke="#194166" strokeWidth="6" fill="#80dded"/>
     <path d="M31 113H128M51 115V131M103 115V131" stroke="#825338" strokeWidth="5"/>
    </>}
   </>}
   {scene==='fields'&&<>
    <path d="M0 93L200 115V140H172L0 101M0 119L96 140H0" fill="#ffda5f"/>
    <path d="M39 99V65L73 44L106 65V99Z" fill="#d95438"/>
    <path d="M30 68L73 39L114 68" fill="none" stroke="#274362" strokeWidth="7"/>
    <path d="M61 99V75H84V99M61 76L84 98M84 76L61 98" fill="none" stroke="#fff" strokeWidth="4"/>
    <path d="M134 98V58" stroke="#335677" strokeWidth="5"/><circle cx="134" cy="57" r="16" fill="white" stroke="#335677" strokeWidth="3" strokeDasharray="6 4"/>
   </>}
   {scene==='runway'&&<>
    <path d="M28 140L90 82H110L172 140Z" fill="#41576b" stroke="#fff" strokeWidth="3"/>
    <path d="M100 86V140" stroke="white" strokeWidth="4" strokeDasharray="8 6"/>
    <path d="M54 89V48H68V89Z" fill="#fff"/><path d="M39 41H83L76 60H46Z" fill="#224764"/>
    <path d="M40 39L50 30H72L82 39Z" fill="#ff784c"/>
   </>}
  </>}
 </svg>;
}
