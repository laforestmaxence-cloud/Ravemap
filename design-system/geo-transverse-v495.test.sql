\set ON_ERROR_STOP on
\ir geo-transverse-v495.sql
DO $$
DECLARE l jsonb := '{"uid":123,"name":"Ibérica","city":"Seclin","address":"160 rue des martyrs 59113 Seclin","latitude":50.554448,"longitude":3.019335,"countryCode":"FR","timezone":"Europe/Paris","deleted":false}'; r record;
BEGIN
FOR r IN SELECT * FROM (VALUES
 ('valid',l,true),('deleted false bypass',l-'city',false),('deleted true',l||'{"deleted":true}',false),
 ('deleted null',l||'{"deleted":null}',false),('Lille Seclin',l||'{"city":"Lille"}',false),
 ('invalid GPS',l||'{"latitude":0}',false),('GPS string',l||'{"latitude":"50.5"}',false),
 ('address missing',l-'address',false),('unresolved address',l||'{"address":"Rue des Martyrs"}',false),
 ('accent',l||'{"city":"Évry","address":"91000 Evry"}',true),('wrong country',l||'{"countryCode":"BE"}',false),
 ('null',null::jsonb,false)) AS t(label,location,expected)
LOOP IF pg_temp.geo_pass_v495(r.location) IS DISTINCT FROM r.expected THEN RAISE EXCEPTION 'Failed: %',r.label; END IF; RAISE NOTICE 'PASS %',r.label; END LOOP;
END $$;
