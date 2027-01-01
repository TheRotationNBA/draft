import {makeHandler} from './handler.mjs';
Deno.serve(makeHandler({url:Deno.env.get('SUPABASE_URL')||'',service:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||''}));
