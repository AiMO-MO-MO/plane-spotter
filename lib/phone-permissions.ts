type OrientationAccess={requestPermission?:(absolute?:boolean)=>Promise<string>};
let tried=false,granted=false,pending:Promise<boolean>|null=null;
/** Reuse a real motion grant within this page session; never retain sensors. */
export function motionPermission(orientation:OrientationAccess|undefined):Promise<boolean>{
 if(!orientation)return Promise.resolve(false);
 if(!orientation.requestPermission||granted)return Promise.resolve(true);
 if(pending)return pending;
 try{
  // Call synchronously from the user's gesture for iOS.
  tried=true;
  pending=orientation.requestPermission(true).then(value=>{granted=value==='granted';return granted;}).catch(()=>false).finally(()=>{pending=null;});
  return pending;
 }catch{return Promise.resolve(false);}
}

// Never repeat an automatic prompt on this page. Explicit AR can retry.
export function photoMotionPermission(orientation:OrientationAccess|undefined){
 if(tried&&!granted&&!pending)return Promise.resolve(false);
 return motionPermission(orientation);
}

// A previously granted camera can warm up while a motion prompt is pending.
// Query never requests permission. If unsupported, keep the prompts sequential.
export async function guideCameraStartup(motion:Promise<boolean>,cameraGranted:()=>Promise<boolean>,
 open:()=>void,active:()=>boolean,maxWait=12000){
 let opened=false;
 const once=()=>{if(!opened&&active()){opened=true;open();}};
 void cameraGranted().then(ready=>{if(ready)once();}).catch(()=>{});
 let limit:ReturnType<typeof setTimeout>|undefined;
 const timeout=new Promise<boolean>(resolve=>{limit=setTimeout(()=>resolve(false),maxWait);});
 const allowed=await Promise.race([motion.catch(()=>false),timeout]);
 clearTimeout(limit);
 once();
 return allowed;
}
