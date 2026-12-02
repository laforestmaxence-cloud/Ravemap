-- Disposable synthetic catalogue. Corte's matched point and codes come from
-- sql/ravemap_v383_corse_nice_automation.sql; no live catalogue is read.
CREATE TABLE public.venues(id uuid PRIMARY KEY, city text, country_code text, latitude float8, longitude float8);
CREATE TABLE public.categories(id text PRIMARY KEY, label text);
CREATE TABLE public.events(id uuid PRIMARY KEY, venue_id uuid REFERENCES public.venues, title text,
  category_id text REFERENCES public.categories, publication_status text, visibility text,
  event_status text, start_at timestamptz, end_at timestamptz);
CREATE TABLE public.ravemap_v272_geo(venue_id uuid PRIMARY KEY REFERENCES public.venues,
  commune_code text, result text, latitude float8, longitude float8, region_code text);
CREATE TABLE public.ravemap_v272_territories(kind text, code text, name text, PRIMARY KEY(kind, code));

INSERT INTO categories VALUES ('art','Art');
INSERT INTO ravemap_v272_territories VALUES ('region','94','Corse'), ('department','94','UNRELATED_SECRET');
INSERT INTO venues VALUES
  ('00000000-0000-0000-0000-000000000001','Corte','FR',42.306073,9.153771),
  ('00000000-0000-0000-0000-000000000002','Coordonnées déplacées','FR',46,4),
  ('00000000-0000-0000-0000-000000000003','PRIVATE_SECRET','FR',42.306073,9.153771);
INSERT INTO ravemap_v272_geo VALUES
  ('00000000-0000-0000-0000-000000000001','2B096','matched',42.306073,9.153771,'94'),
  ('00000000-0000-0000-0000-000000000002','2B096','matched',42.306073,9.153771,'94'),
  ('00000000-0000-0000-0000-000000000003','2B096','matched',42.306073,9.153771,'94');
INSERT INTO events
SELECT ('10000000-0000-0000-0000-00000000000'||n)::uuid,
       ('00000000-0000-0000-0000-00000000000'||v)::uuid, title, 'art', pub, vis, st,
       '2027-01-01T10:00:00Z'::timestamptz,'2027-01-02T10:00:00Z'::timestamptz
FROM (VALUES (1,1,'PUBLIC_OK','published','public','scheduled'),
             (2,2,'STALE_OK','published','public','scheduled'),
             (3,3,'PRIVATE_SECRET','published','private','scheduled'),
             (4,3,'DRAFT_SECRET','draft','public','scheduled'),
             (5,3,'CANCEL_SECRET','published','public','cancelled')) AS x(n,v,title,pub,vis,st);
