create table next1_test.practice_mobile (
 id boolean primary key default true check(id), controller uuid, pin text, ticket uuid,
 deadline timestamptz, phase text, turns int[], current_no int, remaining int,
 failures int default 0, retry timestamptz
);
alter table next1_test.practice_mobile enable row level security;
revoke all on next1_test.practice_mobile from public,anon,authenticated;
insert into next1_test.practice_mobile default values;

create function public.next1_test_lottery_admin(cmd text,owner_key uuid,mode text,ordering int[],position_no int,free_count int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r next1_test.practice_mobile; p text;
begin
 if public.next1_test_my_role() is null or public.next1_test_my_role() not in ('manager','system_admin')
 or now()>='2027-01-10 00:00+08' or owner_key is null then raise exception '限授權演練人員'; end if;
 select * into r from next1_test.practice_mobile for update;
 if cmd is null then raise exception '操作無效';end if;
 if cmd='open' then
   if r.deadline>now() then raise exception '已有演練開放查詢，請先由原操作台關閉';end if;
 elsif owner_key is distinct from r.controller or r.deadline<=now() then return '{"expired":true}';
 elsif cmd='close' then
   update next1_test.practice_mobile set deadline=null,controller=null,ticket=null,pin=null,turns=null;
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
  update next1_test.practice_mobile set ticket=gen_random_uuid(),pin=p,controller=owner_key,failures=0,retry=null;
 end if;
 update next1_test.practice_mobile set deadline=now()+interval '60 seconds',phase=mode, turns=ordering,current_no=position_no,remaining=free_count;
 return jsonb_build_object('pin',p);
end$$;
revoke all on function public.next1_test_lottery_admin from public,anon;
grant execute on function public.next1_test_lottery_admin to authenticated;

create function public.next1_test_lottery_read(code text default null,pass uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r next1_test.practice_mobile; homes jsonb;
begin
 if code is not null then
  select * into r from next1_test.practice_mobile for update;
 else select * into r from next1_test.practice_mobile;end if;
 if r.deadline is null or r.deadline<=now() or now()>='2027-01-10 00:00+08' then return '{"state":"closed"}'; end if;
 if pass is null or pass is distinct from r.ticket then
  if code is null then return '{"state":"verify"}';end if;
  if r.failures>=20 and r.retry>now() then return '{"state":"limited"}';end if;
  if code is distinct from r.pin then
   update next1_test.practice_mobile set failures=case when retry>now() then failures+1 else 1 end,
    retry=case when retry>now() then retry else now()+interval '5 minutes' end;
   return '{"state":"wrong"}';
  end if;
 end if;
 if r.turns is not null then
  select jsonb_agg(sample::jsonb->(idx-1)->>0 order by seq) into homes
  from public.next1_practice_snapshot_20261215,unnest(r.turns) with ordinality t(idx,seq) where id=1;
 end if;
 return jsonb_build_object('state',r.phase,'pass',r.ticket,'homes',homes,'rank',r.current_no,'free',r.remaining);
end$$;
revoke all on function public.next1_test_lottery_read from public;
grant execute on function public.next1_test_lottery_read to anon;
notify pgrst,'reload schema';
