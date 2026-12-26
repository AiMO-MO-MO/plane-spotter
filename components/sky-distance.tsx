export default function SkyDistance({miles, elevation, groundOnly}:{miles:number|null;elevation:number|null;groundOnly:boolean}) {
 return <aside className="sky-readout" aria-label="Plane distance and height">
  <div><span>{groundOnly?'Ground':'Range'}</span><strong>{miles==null?'—':miles<.1?'<0.1':miles.toFixed(1)}{miles!=null&&<small> mi</small>}</strong></div>
  {elevation!=null&&<div><span>Tilt up</span><strong>{Math.round(elevation)}<small>°</small></strong></div>}
 </aside>;
}
