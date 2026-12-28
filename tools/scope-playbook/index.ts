const url=Deno.env.get("SUPABASE_URL")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const origin="https://therotationnba.github.io",cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const ops=new Set(["home","save_profile","directory","friend_request","friend_accept","friend_remove","vote","sbc","sbc_results","submit_inbox","my_inbox","rate","ratings","tourney_join","tourney","admin_list","admin_card","admin_resolve","admin_hide","admin_inbox"]);
const sha=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,"0")).join("");
const serviceHeaders={apikey:service,Authorization:"Bearer "+service,"Content-Type":"application/json"};
const messages=new Set(["Invalid browser code","Staff only","Use a 2–32 character nickname (letters, digits, spaces, punctuation).","Invalid team","Create a public profile first","Public GM code not found","Friend limit reached","Invalid vote","Voting closed or invalid","Survivor team already used or run eliminated","Survivor requires prior winning rounds","Invalid matchup","Invalid choices","Choose each player once","Check your submission","Daily submission limit","Invalid rating","Rating limit reached","Registration closed Friday Eastern","This week’s eight spots are full","Check title, choices, link and future closing date","Enter at least two choices","Choices must be unique and short","Survivor requires a season identifier","Close first and enter outcome choices and a reliable source"]);
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return reply({error:"POST required"},405);
 if(req.headers.get("origin")&&req.headers.get("origin")!==origin)return reply({error:"Origin not allowed"},403);
 try{
 const raw=await req.text();if(raw.length>16000)return reply({error:"Request too large"},413);
 const {op,payload:p={},token}=JSON.parse(raw);if(!ops.has(op)||typeof p!=="object"||p===null||Array.isArray(p))return reply({error:"Invalid action"},400);
 let staff_id:string|null=null,actor:string;
 if(op.startsWith("admin_")){const auth=req.headers.get("Authorization")||"";if(!auth.startsWith("Bearer "))return reply({error:"Sign in as an administrator"},401);const who=await fetch(url+"/auth/v1/user",{headers:{apikey:service,Authorization:auth}});if(!who.ok)return reply({error:"Administrator sign-in expired"},401);const u=await who.json();if(typeof u.id!=="string")return reply({error:"Invalid administrator"},401);staff_id=u.id;actor=await sha("staff:"+u.id)}
 else {if(typeof token!=="string"||!/^[0-9a-f]{64}$/.test(token))return reply({error:"Invalid browser code"},400);actor=await sha("competition:v1:"+token)}
 const r=await fetch(url+"/rest/v1/rpc/scope_playbook_v1",{method:"POST",headers:serviceHeaders,body:JSON.stringify({op,actor_key:actor,p,staff_id})});
 if(!r.ok){const e=await r.json().catch(()=>({}));const message=String(e.message||"");return reply({error:messages.has(message)?message:"The Playbook could not complete this request. Try again."},400)}
 return reply(await r.json());
 }catch{return reply({error:"Playbook service unavailable"},500)}
});
