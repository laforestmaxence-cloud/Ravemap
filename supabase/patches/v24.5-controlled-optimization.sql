create table public.ravemap_v245_history(
id bigint generated always as identity primary key, actor uuid not null, created_at timestamptz not null default clock_timestamp(), operation text not null check(operation in ('weight','merge','restore')), before_rules jsonb not null, after_rules jsonb not null, restored_from bigint references public.ravemap_v245_history(id), preview jsonb not null);
alter table public.ravemap_v245_history enable row level security;
create policy admin_optimization_read on public.ravemap_v245_history for select to authenticated using(public.is_ravemap_admin());
create policy admin_optimization_insert on public.ravemap_v245_history for insert to authenticated with check(public.is_ravemap_admin() and actor=auth.uid());
revoke all on public.ravemap_v245_history from anon,authenticated;
grant select,insert on public.ravemap_v245_history to authenticated;
create or replace function public.ravemap_v245_plan(p_rule bigint,p_weight integer,p_keep bigint default null) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare r public.classification_rules%rowtype; k public.classification_rules%rowtype; v jsonb; b jsonb; a jsonb;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
select * into r from public.classification_rules where id=p_rule and enabled;
if not found then raise exception 'Regle active introuvable';end if;
if p_weight is null or p_weight not between 0 and 100 then raise exception 'Poids invalide';end if;
b:=jsonb_build_array(to_jsonb(r));
a:=jsonb_build_array(to_jsonb(r)||jsonb_build_object('weight',case when p_weight=0 then r.weight else p_weight end,'enabled',p_weight>0));
if p_keep is not null then
 select * into k from public.classification_rules where id=p_keep and enabled;
 if not found or k.id=r.id or k.target_type<>r.target_type or k.target_id<>r.target_id or public.ravemap_normalize(k.keyword)<>public.ravemap_normalize(r.keyword) or k.weight<r.weight or p_weight<>0 then raise exception 'Fusion invalide : conserver une regle equivalente de poids superieur ou egal';end if;
 b:=b||jsonb_build_array(to_jsonb(k));a:=a||jsonb_build_array(to_jsonb(k));
end if;
v:=public.ravemap_v244_preview(p_rule,p_weight);
return jsonb_build_object('operation',case when p_keep is null then 'weight' else 'merge' end,'before_rules',b,'after_rules',a,'comparison',v,'fingerprint',(select md5(coalesce(string_agg(to_jsonb(e)::text,'' order by e.id),'')) from public.events e where public.ravemap_v241_matches(e.title,e.description,r.keyword)),'rules_fingerprint',(select md5(string_agg(to_jsonb(z)::text,'' order by z.id)) from public.classification_rules z));
end $$;
create or replace function public.ravemap_v245_apply(p_rule bigint,p_weight integer,p_keep bigint,p_plan jsonb) returns bigint language plpgsql security invoker set search_path='' as $$
declare v jsonb; rid bigint;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
perform pg_advisory_xact_lock(240024::bigint);
lock table public.classification_rules in share row exclusive mode;
v:=public.ravemap_v245_plan(p_rule,p_weight,p_keep);
if v is distinct from p_plan then raise exception 'Simulation obsolete';end if;
if (v->'comparison'->>'protected_changes')::int>0 then raise exception 'Impact potentiel sur corrections protegees : operation refusee';end if;
update public.classification_rules set weight=case when p_weight=0 then weight else p_weight end,enabled=p_weight>0 where id=p_rule;
insert into public.ravemap_v245_history(actor,operation,before_rules,after_rules,preview) values(auth.uid(),v->>'operation',v->'before_rules',v->'after_rules',v->'comparison') returning id into rid;
return rid;
end $$;
create or replace function public.ravemap_v245_restore(p_history bigint) returns bigint language plpgsql security invoker set search_path='' as $$
declare h public.ravemap_v245_history%rowtype; x jsonb; current_rule jsonb; rid bigint;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
perform pg_advisory_xact_lock(240024::bigint);
lock table public.classification_rules in share row exclusive mode;
select * into h from public.ravemap_v245_history where id=p_history and operation in ('weight','merge');
if not found or exists(select 1 from public.ravemap_v245_history where restored_from=p_history) then raise exception 'Historique non restaurable';end if;
for x in select value from jsonb_array_elements(h.after_rules) loop
select to_jsonb(r) into current_rule from public.classification_rules r where id=(x->>'id')::bigint;
if current_rule is distinct from x then raise exception 'Regle modifiee depuis optimisation';end if;
end loop;
for x in select value from jsonb_array_elements(h.before_rules) loop
update public.classification_rules set weight=(x->>'weight')::integer,enabled=(x->>'enabled')::boolean where id=(x->>'id')::bigint;
end loop;
insert into public.ravemap_v245_history(actor,operation,before_rules,after_rules,restored_from,preview) values(auth.uid(),'restore',h.after_rules,h.before_rules,p_history,'{}') returning id into rid;
return rid;
end $$;
revoke execute on function public.ravemap_v245_plan(bigint,integer,bigint),public.ravemap_v245_apply(bigint,integer,bigint,jsonb),public.ravemap_v245_restore(bigint) from public,anon;
grant execute on function public.ravemap_v245_plan(bigint,integer,bigint),public.ravemap_v245_apply(bigint,integer,bigint,jsonb),public.ravemap_v245_restore(bigint) to authenticated;
