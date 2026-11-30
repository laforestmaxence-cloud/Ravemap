-- Benchmark V42.1: ten separate transactions, each with a distinct iteration.
-- The historical run published 90 occurrences in nine complete lots; tenth returned zero.
-- Run individually, not concurrently. Replace iteration 1 with 2..10.
-- This invokes the production publisher and may publish real eligible events.
create table if not exists ravemap_quality_private.publish_bench_v421(run_id uuid not null,iteration int not null,elapsed_ms numeric not null,published int not null,primary key(run_id,iteration));
alter table ravemap_quality_private.publish_bench_v421 enable row level security;
revoke all on ravemap_quality_private.publish_bench_v421 from public,anon,authenticated;
do $$ declare t timestamptz:=clock_timestamp();n int;begin
n:=ravemap_quality_private.publish_transverse_occurrences_v404();
insert into ravemap_quality_private.publish_bench_v421 values('42100000-0000-4000-8000-000000000002',1,extract(epoch from clock_timestamp()-t)*1000,n);
end $$;
select iteration,elapsed_ms,published from ravemap_quality_private.publish_bench_v421 where run_id='42100000-0000-4000-8000-000000000001' order by iteration;
