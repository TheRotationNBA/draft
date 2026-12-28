// Server-side access boundary for the Full Scope Competition Center.
// No service key is sent to the browser. Admin writes require an existing, enabled staff account.
const url = Deno.env.get("SUPABASE_URL")!;
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const origin = "https://therotationnba.github.io";
const cors = { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
const reply = (data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const serviceHeaders = {apikey:service,Authorization:"Bearer "+service,"Content-Type":"application/json"};
const ops = new Set(["daily","hint","submit","ranks","profile","duel","poll","vote_poll","takes","vote_take","event","admin_stats","admin_take","admin_resolve","admin_target","admin_subscribers"]);
const sha = async (s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,"0")).join("");
Deno.serve(async req=>{
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
  if(req.method!=="POST")return reply({error:"POST required"},405);
  if(req.headers.get("origin")&&req.headers.get("origin")!==origin)return reply({error:"Origin not allowed"},403);
  try {
    const raw=await req.text();if(raw.length>24000)return reply({error:"Request too large"},413);
    const body=JSON.parse(raw);const op=body.op,p=body.payload??{};
    if(typeof op!=="string"||!ops.has(op)||typeof p!=="object"||p===null||Array.isArray(p))return reply({error:"Invalid action"},400);
    let staff_id:string|null=null,actor:string;
    if(op.startsWith("admin_")){
      const auth=req.headers.get("Authorization")||"";
      if(!auth.startsWith("Bearer "))return reply({error:"Sign in as an administrator"},401);
      const who=await fetch(url+"/auth/v1/user",{headers:{apikey:service,Authorization:auth}});
      if(!who.ok)return reply({error:"Administrator sign-in expired"},401);
      const user=await who.json();if(typeof user.id!=="string")return reply({error:"Sign in as an administrator"},401);
      staff_id=user.id;actor=await sha("staff:"+user.id);
    } else {
      if(typeof body.token!=="string"||!/^[0-9a-f]{64}$/.test(body.token))return reply({error:"Invalid browser code"},400);
      actor=await sha("competition:v1:"+body.token);
    }
    const result=await fetch(url+"/rest/v1/rpc/scope_competition_v1",{method:"POST",headers:serviceHeaders,body:JSON.stringify({op,player_hash:actor,p,staff_id})});
    if(!result.ok){
      const err=await result.json().catch(()=>({}));const message=String(err.message||"");
      const safe=["Invalid player","Challenge expired or incomplete","One ranked entry per day","Missing or repeated answer","Invalid choice or hint count","Hint unavailable","Question unavailable","Invalid mode","Enter another GM code","Invalid vote","Voting closed","Unsupported event","Staff only","Check prediction title, details and close date","Choose a resolution","Take must be closed or voided","Invalid GM code","No completed challenge for that Nick GM code and date","Enter actual subscriber count"];
      if(err.code==="23505")return reply({error:"One ranked entry per day"},409);
      return reply({error:safe.includes(message)?message:"Competition service unavailable. Please retry."},message==="Staff only"?403:400);
    }
    return reply(await result.json());
  }catch{return reply({error:"Competition service unavailable. Please retry."},400)}
});
