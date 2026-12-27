// Find a compact light or dark object against nearby sky, including off-centre.
export function focusBox(data,w,h){
 const n=w*h,y=new Uint8Array(n),sum=new Uint32Array((w+1)*(h+1)),stride=w+1;
 for(let i=0;i<n;i++){
  const j=i*4;
  y[i]=(data[j]+2*data[j+1]+data[j+2])>>2;
  const k=i+Math.floor(i/w)+w+2;
  sum[k]=y[i]+sum[k-1]+sum[k-stride]-sum[k-stride-1];
 }
 const mask=new Uint8Array(n),r=Math.max(4,Math.round(Math.min(w,h)/28));
 for(let b=r;b<h-r;b++)for(let a=r;a<w-r;a++){
  const k=(b-r)*stride+a-r,s=2*r+1,i=b*w+a;
  const delta=y[i]-(sum[k+s*stride+s]+sum[k]-sum[k+s]-sum[k+s*stride])/(s*s);
  if(Math.abs(delta)>15)mask[i]=1;
 }
 const stack=new Int32Array(n),found=[];
 for(let i=0;i<n;i++){
  if(mask[i]!==1)continue;
  let l=w,t=h,b=0,r=0,count=0,top=1,dark=255,light=0;
  stack[0]=i;mask[i]=2;
  while(top){
   const p=stack[--top],x=p%w,z=Math.floor(p/w);
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);b=Math.max(b,z);
   dark=Math.min(dark,y[p]);light=Math.max(light,y[p]);count++;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const j=p+dy*w+dx;
    if(mask[j]===1){mask[j]=2;stack[top++]=j;}
   }
  }
  const size=Math.max(r-l+1,b-t+1);
  if(size<5||count<9||size>Math.min(w,h)*.39||Math.min(r-l,b-t)<2||light-dark<28)continue;
  const x=(r+l)/2,z=(t+b)/2,side=Math.max(size*2.1,30);
  if(x<side*.26||w-x<side*.26||z<side*.26||h-z<side*.26)continue;
  let clutter=0;
  for(let v=Math.max(0,Math.floor(z-side/2));v<Math.min(h,z+side/2);v++)
   for(let u=Math.max(0,Math.floor(x-side/2));u<Math.min(w,x+side/2);u++)
    if((u<l||u>r||v<t||v>b)&&mask[v*w+u])clutter++;
  if(clutter>count*.35+5)continue;
  found.push({x:x/w,y:z/h,width:side/w,height:side/h,size,weight:Math.sqrt(count)*(light-dark)/(1+Math.hypot(x/w-.5,z/h-.5)*2)});
 }
 const best=found.sort((a,b)=>b.weight-a.weight)[0];
 if(best){
  let edges=0;
  for(const v of mask)if(v)edges++;
  best.isolated=edges<n*.006;
 }
 return best;
}

function decode(s){
 const data=new Int8Array(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
 return unit(data);
}
export function unit(vec){
 const n=Math.hypot(...vec)||1;
 return Float32Array.from(vec,x=>x/n);
}
function dot(a,b){
 let t=0;for(let i=0;i<a.length;i++)t+=a[i]*b[i];return t;
}
export function unpack(bank){
 return {text:bank.text.map(([code,,v])=>[code,decode(v)]),small:bank.small.map(([code,a,b])=>[code,decode(a),decode(b)]),photos:bank.photos.map(([code,a,b])=>[code,decode(a),decode(b)])};
}
// The two views preserve the silhouette and the detail in the centre.
// Compare both to the same bank, pooling duplicate text descriptions by model.
export function rank(bank,views,family){
 const text={},photo={};
 for(const [code,v] of bank.text){
  const score=views.reduce((s,x)=>s+100*dot(v,x),0)/views.length;
  text[code]=Math.max(text[code]??0,score);
 }
 for(const [code,a,b] of bank.photos){
  photo[code]=views.reduce((s,x)=>s+Math.max(dot(x,a),dot(x,b)),0)/views.length;
 }
 const ordered=obj=>Object.keys(obj).sort((a,b)=>obj[b]-obj[a]);
 const references=ordered(photo),descriptions=ordered(text).filter(k=>k!=='NONE');
 const [near,second]=references,[first,runner]=descriptions;
 const scene=text.NONE,match=photo[near],gap=match-photo[second],group=family(near);
 const unknown={type:'SKY',quality:0};
 if(match>.965&&gap>.022)return {type:near,quality:.98};
 if(scene>text[first]-.45||text[first]<22||match<.615)return unknown;
 // Military rotorcraft share similar paint. A distinctive rotor layout
 // and an independently close reference are stronger than colour alone.
 // Similar attack and utility helicopter photos are not enough to tell
 // them apart when their descriptions also compete. Apply the veto to
 // both paths to a model, including the nearest-reference shortcut.
 const rotorPair=['H60','H64'];
 const rotorTie=rotorPair.includes(first)&&rotorPair.includes(near)&&rotorPair.includes(second)&&
  gap<.055&&Math.abs(text.H60-text.H64)<.7;
 if(!rotorTie&&['H47','H60','C172'].includes(first)&&text[first]-text[runner]>.34&&
    photo[first]>.83&&match-photo[first]<.039&&group===family(first))
  return {type:first,quality:.82};
 const different=descriptions.find(k=>family(k)!==group);
 const textLead=text[near]-text[different];
 const distinctive=['U2','A388','SR71','SST','H47','B24','GLID','C17','C130','F16','B744'].includes(near);
 const agreed=first===near&&text[first]-text[runner]>.35&&textLead>.35;
 if(!rotorTie&&((agreed&&distinctive&&match>.735&&gap>.004&&text[first]>27)||
    (match>.845&&gap>.037&&textLead>-.4&&family(first)===group&&text[near]>=text[first]-1.3&&
      (first===near||first===group)&&!['S22T','C72R','A20N','A21N','B38M','B39M'].includes(near))))
  return {type:near,quality:.83};
 // A close contest between variants is only evidence for the family.
 const top=family(first);
 if(family(second)===group&&text[first]-text[near]<1.5&&group==='PROP'&&match>.85)return {type:group,quality:.3};
 if(!top||top!==group&&!(family(second)===top&&gap<.028))return unknown;
 const alternate=descriptions.find(k=>family(k)!==top);
 // The nearest photo may be a poor reference. Two close rotorcraft
 // references and two distinct descriptions can rescue only the family.
 if(top==='HELI'&&(group!=='HELI'||text[first]<text[alternate]+.65)){
  const agreement=references.slice(0,3).filter(k=>family(k)===top&&photo[k]>.75&&match-photo[k]<.025);
  if(agreement.length<2||family(runner)!==top||text[first]-scene<2||text[first]-text[alternate]<.35)return unknown;
  return {type:top,quality:.29};
 }
 if(top==='MIL'&&near!==first&&family(second)!==top&&text[first]-text[alternate]<.65)return unknown;
 if(text[first]-text[alternate]<.25&&family(second)!==top)return unknown;
 // If a small crop caught a rotor tip, window or marking, let strong
 // full-frame agreement recover the category, never a specific model.
 const consensus=group===top&&family(second)===top&&photo[second]>.82&&
  text[first]-scene>2&&text[first]-text[alternate]>.8;
 return {type:top,quality:.34,...(consensus?{consensus:true}:{})};
}

// Blurry views are compared to downsampled examples, never to a tail number.
// Require nearby examples to agree. A weak vote needs a flight in the camera's direction.
export function smallObject(bank,vec,size,family){
 const unknown={type:'SKY',quality:0};
 const neighbors=bank.small.map(([code,a,b])=>({kind:family(code),score:Math.max(dot(vec,a),dot(vec,b))})).sort((a,b)=>b.score-a.score);
 const text=bank.text.map(([code,v])=>({kind:code==='NONE'?'NONE':family(code),score:100*dot(vec,v)})).sort((a,b)=>b.score-a.score);
 const aircraft=text.filter(t=>t.kind!=='NONE');
 const negative=text.find(t=>t.kind==='NONE').score;
 const [first]=neighbors;
 if(!first.kind||first.score<.82||size<9||negative>aircraft[0].score+1.4)return unknown;
 const votes=neighbors.slice(0,4).filter(n=>n.kind===first.kind).length;
 const words=aircraft.slice(0,4).filter(row=>row.kind===first.kind).length;
 if(size>=19&&first.score>.85&&votes>=3&&words>=2&&negative<aircraft[0].score+1.1)
  return {type:first.kind,quality:.29};
 if((size>=16&&votes>=2&&words>=1&&negative<aircraft[0].score+.5)||(votes>=3&&words>=1))
  return {type:first.kind,quality:.13};
 // Unresolved shape: consider only a very close angular and temporal match.
 if(first.score>.865&&negative<aircraft[0].score+.15&&aircraft[0].score>26)
  return {type:'AIR',quality:.09};
 return unknown;
}

// A tiny window, wheel or marking can look unlike the rest of the aircraft.
// Resolve a conflict only if both independent framing choices agree.
export function preferScene(zoom,crop,whole,checkViews,family){
 if(zoom.isolated||zoom.size>=32||!whole.consensus||crop.quality>=.16)return false;
 const views=checkViews();
 return views.length===2&&views.every(v=>v.quality>0&&family(v.type)===whole.type);
}
