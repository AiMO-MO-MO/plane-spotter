export default function BurstProgress({count}:{count:number}){
 return <span className="burst-progress">
  Hold steady!
  <span aria-hidden="true">{[1,2,3,4,5].map(n=><i key={n} className={count>=n?'checked':''}/>)}</span>
 </span>;
}
