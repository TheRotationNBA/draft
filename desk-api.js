/* Existing read-only public sports feed connection for standalone pages. */
;(()=>{
 const base='https://ttgtgkurnnfimdwaknsb.supabase.co/rest/v1/rpc/', key='sb_publishable_AjIGZqCtPEHAzMN4bxMlQQ_Jm7TIXwh'
 window.rotationDeskRead=async(op,params={})=>{
  if(!['scope_arena','scope_news'].includes(op))throw Error('Unsupported feed')
  const r=await fetch(base+op,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(params),signal:AbortSignal.timeout(16000)})
  if(!r.ok)throw Error('Feed unavailable')
  return r.json()
 }
 // A narrow integration for the existing fantasy manager's private dashboard.
 window.rotationDeskFantasy=async secret=>{
  if(typeof secret!=='string'||!/^[0-9a-f]{64}$/.test(secret))throw Error('Manager identity required');
  const r=await fetch(base+'scope_home',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({secret}),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('Fantasy membership unavailable');
  return r.json();
 }
})()
