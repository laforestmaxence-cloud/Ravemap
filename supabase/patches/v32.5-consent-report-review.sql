alter table public.ravemap_community_profiles add column if not exists terms_version text, add column if not exists terms_accepted_at timestamptz;
create or replace function ravemap_social_private.community_consent_guard() returns trigger language plpgsql security invoker set search_path='' as $b$
begin
 if new.enabled then
  if new.terms_version is distinct from '32.5' then raise exception 'Acceptation des règles communautaires requise';end if;
  if tg_op='INSERT' then new.terms_accepted_at=now();
  elsif old.terms_version is distinct from new.terms_version or old.terms_accepted_at is null then new.terms_accepted_at=now();
  else new.terms_accepted_at=old.terms_accepted_at;end if;
 end if;
 return new;
end $b$;
create trigger ravemap_v325_consent_guard before insert or update on public.ravemap_community_profiles for each row execute function ravemap_social_private.community_consent_guard();
update public.ravemap_community_profiles set enabled=false where enabled and terms_version is distinct from '32.5';
alter table public.ravemap_community_profiles add constraint ravemap_v325_enabled_consent check (not enabled or (terms_version is not null and terms_version='32.5' and terms_accepted_at is not null));
alter table public.ravemap_community_reports add column if not exists review_status text not null default 'pending' check(review_status in ('pending','dismissed','resolved')), add column if not exists reviewed_at timestamptz;
create or replace function ravemap_social_private.review_report(p_reporter uuid,p_target uuid,p_decision text) returns boolean language plpgsql security definer set search_path='' as $b$
begin
 if auth.uid() is null or not public.is_ravemap_admin() then raise exception 'Accès refusé' using errcode='42501';end if;
 if p_decision not in ('dismissed','resolved') then raise exception 'Décision inconnue';end if;
 update public.ravemap_community_reports set review_status=p_decision,reviewed_at=now() where reporter=p_reporter and target=p_target and review_status='pending';
 return found;
end $b$;
revoke all on function ravemap_social_private.review_report(uuid,uuid,text) from public,anon;
grant execute on function ravemap_social_private.review_report(uuid,uuid,text) to authenticated;
create or replace function public.ravemap_v325_review_report(p_reporter uuid,p_target uuid,p_decision text) returns boolean language sql security invoker set search_path='' as $b$select ravemap_social_private.review_report(p_reporter,p_target,p_decision)$b$;
revoke all on function public.ravemap_v325_review_report(uuid,uuid,text) from public,anon;
grant execute on function public.ravemap_v325_review_report(uuid,uuid,text) to authenticated;
revoke update on public.ravemap_community_reports from anon,authenticated;
