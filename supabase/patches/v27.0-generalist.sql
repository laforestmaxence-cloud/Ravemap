select cron.unschedule('ravemap-targeted-daily');
create or replace function public.ravemap_v261_decide(p_uid text,p_approve boolean) returns boolean language plpgsql security invoker set search_path='' as $$
declare c public.ravemap_source_candidates%rowtype;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
select * into c from public.ravemap_source_candidates where uid=p_uid for update;
if not found or c.status<>'pending' then raise exception 'Candidate unavailable';end if;
if p_approve then
if c.checked_at<now()-interval '7 days' or c.eligible<1 or c.sampled<1 then raise exception 'Insufficient evidence';end if;
insert into public.source_agendas(provider,external_id,title,country,enabled,automatic_sync,priority,sync_interval_hours,max_pages_per_run,page_size,next_sync_at) values('openagenda',c.uid,c.title,'FR',true,true,10,24,2,50,now()) on conflict(provider,external_id) do nothing;
end if;
update public.ravemap_source_candidates set status=case when p_approve then 'approved' else 'rejected' end where uid=p_uid;return true;end $$;
revoke execute on function public.ravemap_v261_decide(text,boolean) from public,anon;
grant execute on function public.ravemap_v261_decide(text,boolean) to authenticated;
