-- Suspend only the two measured high temporary-I/O enrichment jobs.
-- Existing events and enrichment values are preserved.
do $$ declare j record;begin
for j in select jobid from cron.job where username=current_user and database=current_database() and jobname in ('ravemap-v371-openagenda-enrich','ravemap-v366-nantes-enrich') loop
perform cron.alter_job(j.jobid,active:=false);
end loop;
end $$;