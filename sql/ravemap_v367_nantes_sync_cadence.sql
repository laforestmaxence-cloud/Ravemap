create or replace function ravemap_quality_private.enrich_nantes_combined_v367() returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 n:=ravemap_quality_private.enrich_nantes_v366();
 return n+ravemap_quality_private.enrich_motor_v367();
end $$;
revoke all on function ravemap_quality_private.enrich_nantes_combined_v367() from public,anon,authenticated;
select cron.alter_job(jobid,schedule:='*/1 * * * *') from cron.job where jobname='ravemap-v366-nantes-sync';
select cron.alter_job(jobid,schedule:='2-59/5 * * * *',command:='select ravemap_quality_private.enrich_nantes_combined_v367();') from cron.job where jobname='ravemap-v366-nantes-enrich';
select cron.unschedule(jobid) from cron.job where jobname='ravemap-v367-motor-enrich';
select ravemap_quality_private.enrich_nantes_combined_v367();