export async function sendPacket(file:File,send=fetch){
 const data=await file.arrayBuffer();
 const digest=await crypto.subtle.digest('SHA-256',data);
 const expected=Array.from(new Uint8Array(digest).slice(0,16),b=>b.toString(16).padStart(2,'0')).join('');
 const res=await send('/api/inbox',{method:'POST',referrerPolicy:'strict-origin',credentials:'omit',cache:'no-store',redirect:'error',
  headers:{'Content-Type':'application/jose','X-Flight-Request':'1'},body:data,signal:AbortSignal.timeout(15000)});
 if(res.status!==201||(await res.json()).received!==expected)throw Error('No receipt');
 return expected.slice(0,10).toUpperCase();
}
