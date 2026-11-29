create table public.ravemap_v325_suspensions(user_id uuid primary key references auth.users(id) on delete cascade, until_at timestamptz not null, reason text not null check(char_length(reason) between 3 and 500));
create table public.ravemap_v325_content_reports(id uuid primary key default gen_random_uuid(),reporter uuid not null default auth.uid() references auth.users(id) on delete cascade,kind text not null check(kind in ('group','event')),target_id uuid not null,reason text not null check(reason in ('spam','harassment','inappropriate','incorrect','other')),created_at timestamptz not null default now(),status text not null default 'pending' check(status in ('pending','resolved','dismissed')),unique(reporter,kind,target_id));
create table public.ravemap_v325_moderation_history(id bigint generated always as identity primary key, actor uuid references auth.users(id) on delete set null,subject_user uuid references auth.users(id) on delete set null,kind text not null,reference_id uuid,decision text not null,created_at timestamptz not null default now());
alter table public.ravemap_v325_suspensions enable row level security;
alter table public.ravemap_v325_content_reports enable row level security;
alter table public.ravemap_v325_moderation_history enable row level security;
revoke all on public.ravemap_v325_suspensions,public.ravemap_v325_content_reports,public.ravemap_v325_moderation_history from public,anon,authenticated;
grant select on public.ravemap_v325_suspensions,public.ravemap_v325_content_reports,public.ravemap_v325_moderation_history to authenticated;
create policy suspension_read on public.ravemap_v325_suspensions for select to authenticated using(user_id=(select auth.uid()) or (select public.is_ravemap_admin()));
create policy content_report_read on public.ravemap_v325_content_reports for select to authenticated using(reporter=(select auth.uid()) or (select public.is_ravemap_admin()));
create policy moderation_history_read on public.ravemap_v325_moderation_history for select to authenticated using((select public.is_ravemap_admin()));
create index on public.ravemap_v325_content_reports(reporter,created_at);
create index on public.ravemap_v325_content_reports(status,created_at);
create or replace function ravemap_social_private.suspension_guard() returns trigger language plpgsql security definer set search_path='' as $b$
begin
if new.enabled and exists(select 1 from public.ravemap_v325_suspensions where user_id=new.user_id and until_at>now()) then raise exception 'Participation suspendue';end if;return new;end $b$;
revoke all on function ravemap_social_private.suspension_guard() from public,anon,authenticated;
create trigger ravemap_v325_suspension_guard before insert or update on public.ravemap_community_profiles for each row execute function ravemap_social_private.suspension_guard();
create or replace function ravemap_social_private.suspend_user(p_user uuid,p_days integer,p_reason text) returns boolean language plpgsql security definer set search_path='' as $b$
begin
if auth.uid() is null or not public.is_ravemap_admin() then raise exception 'Accès refusé' using errcode='42501';end if;
if p_user=auth.uid() or exists(select 1 from public.admins where user_id=p_user) then raise exception 'Compte protégé';end if;
if p_days is null or p_days<0 or p_days>365 or coalesce(char_length(trim(p_reason)),0)<3 then raise exception 'Décision invalide';end if;
if p_days=0 then delete from public.ravemap_v325_suspensions where user_id=p_user;
else insert into public.ravemap_v325_suspensions values(p_user,now()+make_interval(days=>p_days),left(trim(p_reason),500)) on conflict(user_id) do update set until_at=excluded.until_at,reason=excluded.reason;
update public.ravemap_community_profiles set enabled=false where user_id=p_user;
update public.ravemap_outing_groups set closed=true where owner=p_user;
delete from public.ravemap_group_members where user_id=p_user;
end if;
insert into public.ravemap_v325_moderation_history(actor,subject_user,kind,decision) values(auth.uid(),p_user,'suspension',case when p_days=0 then 'lifted' else 'suspended:'||p_days end);
return true;end $b$;
create or replace function ravemap_social_private.report_content(p_kind text,p_target uuid,p_reason text) returns boolean language plpgsql security definer set search_path='' as $b$
declare u uuid:=auth.uid();begin
if u is null then raise exception 'Connexion requise';end if;
perform pg_advisory_xact_lock(hashtextextended(u::text,3251));
if (select count(*) from public.ravemap_v325_content_reports where reporter=u and created_at>now()-interval '1 day')>=10 then raise exception 'Limite quotidienne atteinte';end if;
if p_kind='event' then if not exists(select 1 from public.events where id=p_target and publication_status='published' and visibility='public') then raise exception 'Événement indisponible';end if;
elsif p_kind='group' then if not ravemap_social_private.group_visible(p_target) then raise exception 'Groupe indisponible';end if;
else raise exception 'Type inconnu';end if;
insert into public.ravemap_v325_content_reports(reporter,kind,target_id,reason) values(u,p_kind,p_target,p_reason) on conflict do nothing;return found;end $b$;
create or replace function ravemap_social_private.review_content(p_id uuid,p_decision text) returns boolean language plpgsql security definer set search_path='' as $b$
begin
if auth.uid() is null or not public.is_ravemap_admin() then raise exception 'Accès refusé' using errcode='42501';end if;
if p_decision not in ('resolved','dismissed') then raise exception 'Décision invalide';end if;
update public.ravemap_v325_content_reports set status=p_decision where id=p_id and status='pending';if not found then return false;end if;
insert into public.ravemap_v325_moderation_history(actor,kind,reference_id,decision) values(auth.uid(),'content_report',p_id,p_decision);return true;end $b$;
revoke all on function ravemap_social_private.suspend_user(uuid,integer,text) from public,anon;
grant execute on function ravemap_social_private.suspend_user(uuid,integer,text) to authenticated;
create function public.ravemap_v325_suspend_user(p_user uuid,p_days integer,p_reason text) returns boolean language sql security invoker set search_path='' as $b$select ravemap_social_private.suspend_user(p_user,p_days,p_reason)$b$;
revoke all on function public.ravemap_v325_suspend_user(uuid,integer,text) from public,anon;
grant execute on function public.ravemap_v325_suspend_user(uuid,integer,text) to authenticated;
revoke all on function ravemap_social_private.report_content(text,uuid,text) from public,anon;
grant execute on function ravemap_social_private.report_content(text,uuid,text) to authenticated;
create function public.ravemap_v325_report_content(p_kind text,p_target uuid,p_reason text) returns boolean language sql security invoker set search_path='' as $b$select ravemap_social_private.report_content(p_kind,p_target,p_reason)$b$;
revoke all on function public.ravemap_v325_report_content(text,uuid,text) from public,anon;
grant execute on function public.ravemap_v325_report_content(text,uuid,text) to authenticated;
revoke all on function ravemap_social_private.review_content(uuid,text) from public,anon;
grant execute on function ravemap_social_private.review_content(uuid,text) to authenticated;
create function public.ravemap_v325_review_content(p_id uuid,p_decision text) returns boolean language sql security invoker set search_path='' as $b$select ravemap_social_private.review_content(p_id,p_decision)$b$;
revoke all on function public.ravemap_v325_review_content(uuid,text) from public,anon;
grant execute on function public.ravemap_v325_review_content(uuid,text) to authenticated;
create or replace function ravemap_social_private.report_history_trigger() returns trigger language plpgsql security definer set search_path='' as $b$begin
if old.review_status is distinct from new.review_status then insert into public.ravemap_v325_moderation_history(actor,subject_user,kind,decision) values(auth.uid(),new.target,'user_report',new.review_status);end if;return new;end $b$;
revoke all on function ravemap_social_private.report_history_trigger() from public,anon,authenticated;
create trigger ravemap_v325_report_history after update on public.ravemap_community_reports for each row execute function ravemap_social_private.report_history_trigger();
