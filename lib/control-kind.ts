export type ControlKind='Yoke'|'Side yoke'|'Flight stick'|'Sidestick'|'Cyclic';
const sideYokes=new Set('SR20 SR22 S22T SF50'.split(' '));
const sidesticks=new Set('A318 A319 A320 A321 A19N A20N A21N A332 A333 A338 A339 A342 A343 A345 A346 A359 A35K A388 BCS1 BCS3 F16 F22 F35 FA7X FA8X FA6X A400 E545 E550'.split(' '));
const sticks=new Set('DA20 DA40 DA42 DA62 P39 P40 P47 P51 T6 BT13 PT19 SB2C ST75 J3 PA18 C17 F15 F18 T38 SR71 GLID T6A SPIT HURI FA62 VALI RV6 RV7 RV8 RV9 RV10 RV12'.split(' '));
export function controlKind(type:string|undefined,kind:string):ControlKind{
 const code=type?.trim().toUpperCase()??'';
 if(kind==='helicopter')return 'Cyclic';
 if(sideYokes.has(code))return 'Side yoke';
 if(sidesticks.has(code))return 'Sidestick';
 if(kind==='glider'||sticks.has(code))return 'Flight stick';
 return 'Yoke';
}
