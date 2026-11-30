-- STANDALONE synthetic logic tests; no production relations or robot calls.
-- Run only in isolated PostgreSQL test environment. All fixtures rolled back.
begin;
set local statement_timeout='5s';
create temp table dirty_fixture(uid text primary key,revision bigint default 1,cursor_id int,served_at timestamptz not null);
create temp table ownership_fixture(event_id int,field text,owner text,primary key(event_id,field));
create temp table journal_fixture(id int primary key,before_fields jsonb,after_fields jsonb,created_at timestamptz,reverted_at timestamptz);
create temp table event_fixture(id int primary key,fields jsonb);
create temp table queue_fixture(id int primary key,fingerprint text,attempts int,quarantined boolean);
insert into dirty_fixture values('a',1,5,now()-interval '2 hours'),('b',1,null,now()-interval '1 hour');
insert into ownership_fixture values(1,'price','manual'),(1,'classification','automatic'),(1,'tags','unknown');
insert into event_fixture values(1,'{"price":null,"category":"other"}');
insert into journal_fixture values(1,'{"price":null,"category":"music"}','{"price":null,"category":"other"}',now(),null),(2,'{}','{}',now()-interval '181 days',null),(3,'{}','{}',now()-interval '100 days',now()-interval '91 days'),(4,'{}','{}',now()-interval '100 days',null);
insert into queue_fixture values(1,'old',3,true);
do $$ declare chosen text;n int;begin
select uid into chosen from dirty_fixture order by served_at,uid limit 1;
if chosen<>'a' then raise exception 'initial order';end if;
update dirty_fixture set served_at=clock_timestamp() where uid=chosen;
select uid into chosen from dirty_fixture order by served_at,uid limit 1;
if chosen<>'b' then raise exception 'rotation';end if;
insert into dirty_fixture as d(uid,served_at) values('a',now()) on conflict(uid) do update set revision=d.revision+1,cursor_id=null;
if not exists(select 1 from dirty_fixture where uid='a' and revision=2 and cursor_id is null) then raise exception 'cursor reset';end if;
if exists(select 1 from ownership_fixture where event_id=1 and field='price' and owner='automatic') then raise exception 'manual price';end if;
if exists(select 1 from ownership_fixture where event_id=1 and field='tags' and owner='automatic') then raise exception 'unknown ownership';end if;
if not exists(select 1 from ownership_fixture where event_id=1 and field='classification' and owner='automatic') then raise exception 'automatic field';end if;
if exists(select 1 from ownership_fixture where event_id=2 and field='price' and owner='automatic') then raise exception 'missing ownership';end if;
update event_fixture e set fields=j.before_fields from journal_fixture j where j.id=1 and e.id=1 and e.fields=j.after_fields and j.reverted_at is null;
get diagnostics n=row_count;if n<>1 then raise exception 'undo CAS';end if;
update event_fixture set fields='{"price":20,"category":"music"}' where id=1;
update event_fixture e set fields=j.before_fields from journal_fixture j where j.id=1 and e.id=1 and e.fields=j.after_fields;
get diagnostics n=row_count;if n<>0 then raise exception 'undo overwrites edit';end if;
select count(*) into n from journal_fixture where created_at<now()-interval '90 days' and ((reverted_at is not null and reverted_at<now()-interval '90 days') or (reverted_at is null and created_at<now()-interval '180 days'));
if n<>2 then raise exception 'retention criteria';end if;
insert into queue_fixture as q values(1,'old',0,false) on conflict(id) do update set fingerprint=excluded.fingerprint,attempts=0,quarantined=false where q.fingerprint is distinct from excluded.fingerprint;
if not exists(select 1 from queue_fixture where id=1 and quarantined and attempts=3) then raise exception 'duplicate retry';end if;
insert into queue_fixture as q values(1,'new',0,false) on conflict(id) do update set fingerprint=excluded.fingerprint,attempts=0,quarantined=false where q.fingerprint is distinct from excluded.fingerprint;
if not exists(select 1 from queue_fixture where id=1 and not quarantined and attempts=0) then raise exception 'changed retry';end if;
end $$;
rollback;
-- These are logic replicas, not integration tests of production functions.
