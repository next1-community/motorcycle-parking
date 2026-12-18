alter table next1_test.practice_mobile add column generation uuid default gen_random_uuid();
create or replace function public.next1_test_lottery_admin(cmd text,owner_key uuid,mode text,ordering int[],position_no int,free_count int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r next1_test.practice_mobile; p text;
begin
 if public.next1_test_my_role() is null or public.next1_test_my_role() not in ('manager','system_admin')
 or now()>='2027-01-10 00:00+08' or owner_key is null then raise exception '限授權演練人員'; end if;
 select * into r from next1_test.practice_mobile for update;
 if cmd is null then raise exception '操作無效';end if;
 if cmd='status' then
   if r.deadline is null or r.deadline<=now() then return '{"state":"closed"}'; end if;
   if r.controller=owner_key then return jsonb_build_object('pin',r.pin);end if;
   return jsonb_build_object('state','busy','generation',r.generation,
     'seconds',ceil(extract(epoch from r.deadline-now())),
     'matches',r.phase=mode and r.turns is not distinct from ordering and r.current_no=position_no and r.remaining=free_count);
 elsif cmd like 'take:%' then
   if r.deadline is null or r.deadline<=now() or cmd is distinct from 'take:'||r.generation::text
    or r.phase is distinct from mode or r.turns is distinct from ordering
    or r.current_no is distinct from position_no or r.remaining is distinct from free_count
    or mode='drawing' then return '{"expired":true}'; end if;
   cmd='open';
 elsif cmd='open' then
   if r.deadline>now() then raise exception '已有演練開放查詢，請先由原操作台關閉';end if;
 elsif owner_key is distinct from r.controller or r.deadline<=now() then return '{"expired":true}';
 elsif cmd='close' then
   update next1_test.practice_mobile set deadline=null,controller=null,ticket=null,pin=null,turns=null where id is true;
   return '{}';
 elsif cmd not in ('sync','rotate') then raise exception '操作無效';end if;
 if mode is null or mode not in ('waiting','drawing','drawn','selecting','completed') or
 free_count is null or free_count not between 0 and 59 or position_no is null or position_no not between 0 and 73 then raise exception '進度異常';end if;
 if mode in ('waiting','drawing') then ordering=null;
 elsif array_ndims(ordering) is distinct from 1 or cardinality(ordering)<>73 or
 (select array_agg(x order by x) from unnest(ordering)x) is distinct from
 (select array_agg(i::int order by i) from public.next1_practice_snapshot_20261215,
 lateral jsonb_array_elements(sample::jsonb) with ordinality a(v,i),
 lateral generate_series(1,(v->>1)::int) where id=1)
 then raise exception '演練名單不符';end if;
 p=r.pin;
 if cmd in ('open','rotate') then
  loop
    p=lpad(((('x'||left(replace(gen_random_uuid()::text,'-',''),7))::bit(28)::int)%10000)::text,4,'0');
    exit when p is distinct from r.pin;
  end loop;
  update next1_test.practice_mobile set generation=gen_random_uuid(),ticket=gen_random_uuid(),pin=p,controller=owner_key,failures=0,retry=null where id is true;
 end if;
 update next1_test.practice_mobile set deadline=now()+interval '60 seconds',phase=mode, turns=ordering,current_no=position_no,remaining=free_count where id is true;
 return jsonb_build_object('pin',p);
end$$;
revoke all on function public.next1_test_lottery_admin from public,anon;
grant execute on function public.next1_test_lottery_admin to authenticated;


