create table public.ravemap_event_proposals(id uuid primary key default gen_random_uuid(),owner uuid not null default auth.uid() references auth.users on delete cascade,title text not null default '' check(char_length(title)<=160),description text not null default '' check(char_length(description)<=5000),category_id text references public.categories(id),venue_name text not null default '' check(char_length(venue_name)<=160),city text not null default '' check(char_length(city)<=120),address text not null default '' check(char_length(address)<=250),latitude double precision check(latitude between -90 and 90),longitude double precision check(longitude between -180 and 180),start_at timestamptz,end_at timestamptz,price_min numeric check(price_min between 0 and 100000),price_max numeric check(price_max between 0 and 100000),source_url text check(char_length(source_url)<=1000 and source_url ~ '^https://[^[:space:]]+$'),status text not null default 'draft' check(status in ('draft','pending','approved','rejected')),event_id uuid references public.events on delete set null,moderation_note text,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),check(end_at is null or start_at is null or end_at>=start_at),check(price_max is null or price_min is null or price_max>=price_min));
alter table public.ravemap_event_proposals enable row level security;
revoke all on public.ravemap_event_proposals from public,anon,authenticated;
grant select on public.ravemap_event_proposals to authenticated;
grant insert(title,description,category_id,venue_name,city,address,latitude,longitude,start_at,end_at,price_min,price_max,source_url) on public.ravemap_event_proposals to authenticated;
grant update(title,description,category_id,venue_name,city,address,latitude,longitude,start_at,end_at,price_min,price_max,source_url) on public.ravemap_event_proposals to authenticated;
create policy proposal_read on public.ravemap_event_proposals for select to authenticated using(owner=(select auth.uid()) or (select public.is_ravemap_admin()));
create policy proposal_insert on public.ravemap_event_proposals for insert to authenticated with check(owner=(select auth.uid()) and status='draft');
create policy proposal_edit on public.ravemap_event_proposals for update to authenticated using(owner=(select auth.uid()) and status='draft') with check(owner=(select auth.uid()) and status='draft');
create index proposal_owner_idx on public.ravemap_event_proposals(owner,created_at desc);
create index proposal_pending_idx on public.ravemap_event_proposals(created_at) where status='pending';
create function ravemap_social_private.proposal_action(pid uuid,decision text,note text default null) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); r public.ravemap_event_proposals%rowtype; v uuid; e uuid;
begin
if u is null then raise exception 'Connexion requise';end if;
select * into r from public.ravemap_event_proposals where id=pid for update;
if not found then raise exception 'Proposition indisponible';end if;
if decision='submit' then
if r.owner<>u or r.status<>'draft' then raise exception 'Accès refusé';end if;
elsif decision in ('approve','reject') then
if not public.is_ravemap_admin() or r.status<>'pending' then raise exception 'Accès refusé';end if;
else raise exception 'Action inconnue';end if;
if decision='reject' then update public.ravemap_event_proposals set status='rejected',moderation_note=left(note,500),updated_at=now() where id=pid;return pid;end if;
if char_length(trim(r.title))<3 or char_length(trim(r.description))<10 or r.category_id is null or trim(r.venue_name)='' or trim(r.city)='' or trim(r.address)='' or r.latitude is null or r.longitude is null or r.start_at is null or r.start_at<=now() then raise exception 'Informations obligatoires manquantes ou date passée';end if;
if decision='submit' then update public.ravemap_event_proposals set status='pending',updated_at=now() where id=pid;return pid;end if;
insert into public.venues(name,city,address,latitude,longitude) values(r.venue_name,r.city,r.address,r.latitude,r.longitude) returning id into v;
insert into public.events(title,description,category_id,venue_id,start_at,end_at,price_min,price_max,ticket_url,publication_status,visibility,event_status,verification,checked_at,classification_locked) values(r.title,r.description||E'\n\nProposition communautaire validée par modération.',r.category_id,v,r.start_at,r.end_at,r.price_min,r.price_max,r.source_url,'published','public','scheduled','unverified',now(),true) returning id into e;
update public.ravemap_event_proposals set status='approved',event_id=e,moderation_note=left(note,500),updated_at=now() where id=pid;return e;
end$$;
revoke all on function ravemap_social_private.proposal_action(uuid,text,text) from public,anon;
grant execute on function ravemap_social_private.proposal_action(uuid,text,text) to authenticated;
create function public.ravemap_v310_proposal_action(pid uuid,decision text,note text default null) returns uuid language sql security invoker set search_path='' as $$select ravemap_social_private.proposal_action(pid,decision,note)$$;
revoke all on function public.ravemap_v310_proposal_action(uuid,text,text) from public,anon;
grant execute on function public.ravemap_v310_proposal_action(uuid,text,text) to authenticated;