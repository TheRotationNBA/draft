-- Disposable role/privacy/validation test for the existing feedback inbox.
begin;
set local role anon;
do $$ begin
 begin perform public.scope_playbook_v1('my_inbox',repeat('a',64));raise exception 'Anonymous direct RPC accepted';exception when insufficient_privilege then null;end;
 begin perform * from scope_playbook.inbox;raise exception 'Anonymous raw inbox read';exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role authenticated;
do $$ begin
 begin perform public.scope_playbook_v1('my_inbox',repeat('a',64));raise exception 'Ordinary direct RPC accepted';exception when insufficient_privilege then null;end;
 begin perform * from scope_playbook.inbox;raise exception 'Ordinary raw inbox read';exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role service_role;
do $$ declare v jsonb; bad jsonb; i integer; begin
 v:=public.scope_playbook_v1('submit_inbox',repeat('a',64),'{"kind":"Feedback","title":"Fixture report","body":"Feature: NBA Mock Draft Simulator. Private reply requested in this browser.","consent":true}'::jsonb);
 if v->>'ok'<>'true' then raise exception 'Valid feedback rejected';end if;
 if (select consent from scope_playbook.inbox where actor=repeat('a',64)) then raise exception 'Feedback publication consent accepted';end if;
 v:=public.scope_playbook_v1('my_inbox',repeat('a',64));
 if jsonb_array_length(v)<>1 or v->0->>'title'<>'Fixture report' or v::text~repeat('a',64) then raise exception 'Invalid private history';end if;
 if jsonb_array_length(public.scope_playbook_v1('my_inbox',repeat('b',64)))<>0 then raise exception 'Other browser history leaked';end if;
 foreach bad in array array[
 '{"kind":"Feedback","title":"Email","body":"Please contact a@example.test","consent":false}'::jsonb,
 '{"kind":"Bug report","title":"Code","body":"HQ-abcdefghijklmnopqrstuvwxyz1234567890ABC","consent":false}'::jsonb,
 '{"kind":"Feedback","title":"Link","body":"https://example.test/a?private=token","consent":false}'::jsonb,
 '{"kind":"Feedback","title":"Phone","body":"Call 555-123-4567","consent":false}'::jsonb,
 '{"kind":"Feedback","title":"Password","body":"password: unsafe","consent":false}'::jsonb,
 '{"kind":"Feedback","title":"Missing","body":null,"consent":false}'::jsonb,
 '{"kind":"Feedback","title":"Extra","body":"No problem","consent":false,"email":"bad"}'::jsonb
 ] loop
  begin perform public.scope_playbook_v1('submit_inbox',repeat('a',64),bad);raise exception 'Unsafe payload accepted';exception when raise_exception then if sqlerrm<>'Check your submission' then raise;end if;end;
 end loop;
 begin perform public.scope_playbook_v1('admin_inbox',repeat('a',64),'{"id":1,"status":"Reviewed","reply":"Private reply"}'::jsonb);raise exception 'Browser edited admin inbox';exception when raise_exception then if sqlerrm<>'Staff only' then raise;end if;end;
 begin perform public.scope_playbook_v1('admin_inbox',repeat('a',64),'{"id":1,"status":"Reviewed","reply":"Private reply"}'::jsonb,'22222222-2222-4222-8222-222222222222');raise exception 'Editor edited admin inbox';exception when raise_exception then if sqlerrm<>'Staff only' then raise;end if;end;
 perform public.scope_playbook_v1('admin_inbox',repeat('a',64),'{"id":1,"status":"Reviewed","reply":"Private reply"}'::jsonb,'11111111-1111-4111-8111-111111111111');
 v:=public.scope_playbook_v1('my_inbox',repeat('a',64));if v->0->>'reply'<>'Private reply' or v->0->>'status'<>'Reviewed' then raise exception 'Private staff response missing';end if;
 if jsonb_array_length(public.scope_playbook_v1('my_inbox',repeat('b',64)))<>0 then raise exception 'Staff reply leaked to another browser';end if;
 perform public.scope_playbook_v1('submit_inbox',repeat('a',64),'{"kind":"Ask Nick","title":"Editorial question","body":"An editorial topic idea","consent":true}'::jsonb);
 if not (select consent from scope_playbook.inbox where kind='Ask Nick') then raise exception 'Existing editorial consent changed';end if;
 for i in 1..3 loop perform public.scope_playbook_v1('submit_inbox',repeat('a',64),jsonb_build_object('kind','Bug report','title','Fixture issue '||i,'body','Reproduce the fixture issue','consent',false));end loop;
 begin perform public.scope_playbook_v1('submit_inbox',repeat('a',64),'{"kind":"Feedback","title":"Limit","body":"One too many reports","consent":false}'::jsonb);raise exception 'Rate limit not enforced';exception when raise_exception then if sqlerrm<>'Daily submission limit' then raise;end if;end;
 if (select count(*) from scope_playbook.inbox where actor=repeat('a',64))<>5 then raise exception 'Rejected reports altered inbox';end if;
end $$;
reset role;
rollback;
