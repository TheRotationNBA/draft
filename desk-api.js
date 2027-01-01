/* Existing read-only public sports feed connection for standalone pages. */
;(()=>{
 const base='https://ttgtgkurnnfimdwaknsb.supabase.co/rest/v1/rpc/', key='sb_publishable_AjIGZqCtPEHAzMN4bxMlQQ_Jm7TIXwh'
 window.rotationDeskRead=async(op,params={})=>{
  if(!['scope_arena','scope_news'].includes(op))throw Error('Unsupported feed')
  const r=await fetch(base+op,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(params),signal:AbortSignal.timeout(16000)})
  if(!r.ok)throw Error('Feed unavailable')
  const result=await r.json();return op==='scope_news'&&Array.isArray(result)?result.filter(x=>x&&!/\b(?:bet(?:s|ting|tors?|table)?|sportsbooks?|parlays?|moneylines?|wagers?|wagering|bookmakers?|over\/under|point spreads?|sportsline|casino|gambling|prop picks|player props|betting odds|baseball|hockey|soccer|tennis|volleyball|bowling|curling|cricket|rugby|lacrosse|golf|MLB|NHL|MLS|PGA|LPGA|NASCAR|Formula 1|FIFA|UFC|MMA|Premier League|Champions League|World Cup)\b/i.test(String(x.title||''))):result
 }
 // A narrow integration for the existing fantasy manager's private dashboard.
 window.rotationDeskFantasy=async secret=>{
  if(typeof secret!=='string'||!/^[0-9a-f]{64}$/.test(secret))throw Error('Manager identity required');
  const r=await fetch(base+'scope_home',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({secret}),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('Fantasy membership unavailable');
  return r.json();
 }
 // Independent encrypted preference locker. Never pass an account or fantasy key.
 window.rotationHQCloud=async(action,params)=>{
  if(!['read','save','remove'].includes(action)||!params||typeof params.access_key!=='string'||!/^[a-f0-9]{64}$/.test(params.access_key))throw Error('Invalid cloud request');
  const body={access_key:params.access_key};let op='rotation_sync';
  if(action!=='read'){if(!Number.isInteger(params.expected)||params.expected<0||params.expected>2147483647)throw Error('Invalid cloud version');body.expected=params.expected}
  if(action==='save'){if(typeof params.body!=='string'||params.body.length<40||params.body.length>250000||!/^[A-Za-z0-9+/=]+$/.test(params.body))throw Error('Invalid ciphertext');body.body=params.body}
  if(action==='remove'){if(body.expected===0)throw Error('Invalid cloud version');op='rotation_remove'}
  const r=await fetch(base+op,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('Encrypted locker unavailable or version conflict');return r.json();
 }
})()
