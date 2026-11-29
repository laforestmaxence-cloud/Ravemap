create table public.ravemap_v243_aliases(
 alias text not null, canonical text not null, category_id text not null references public.categories(id),
 quality integer not null check(quality between 1 and 100), primary key(alias,category_id),
 check(length(alias)>2 and length(canonical)>2));
alter table public.ravemap_v243_aliases enable row level security;
create policy admin_alias_read on public.ravemap_v243_aliases for select to authenticated using(public.is_ravemap_admin());
grant select on public.ravemap_v243_aliases to authenticated;
insert into public.ravemap_v243_aliases(alias,canonical,category_id,quality) values
('concert','concert','music',95),('concerts','concert','music',95),('live music','concert','music',90),('musique live','concert','music',90),('musique','concert','music',70),('musicale','concert','music',65),
('exposition','exposition','art',95),('expositions','exposition','art',95),('exhibition','exposition','art',85),('vernissage','exposition','art',90),
('atelier','atelier','workshop',85),('ateliers','atelier','workshop',85),('workshop','atelier','workshop',90),
('randonnee','randonnee','nature',90),('randonnees','randonnee','nature',90),('hiking','randonnee','nature',90),
('meditation','meditation','wellness',90),('yoga','yoga','wellness',90),
('brocante','brocante','market',95),('brocantes','brocante','market',95),('vide grenier','brocante','market',90),('vide greniers','brocante','market',90),('flea market','brocante','market',90),
('spectacle','spectacle','culture',85),('spectacles','spectacle','culture',85),('representation','spectacle','culture',65),
('festival','festival','festival',95),('festivals','festival','festival',95),
('theatre','theatre','culture',90),('theater','theatre','culture',85),('theatre de rue','theatre','culture',95),
('soiree dansante','soiree','party',90),('dance party','soiree','party',90),('dj set','soiree','party',90),
('marche artisanal','marche','market',95),('marches artisanaux','marche','market',95),
('visite guidee','visite guidee','heritage',85),('visites guidees','visite guidee','heritage',85),('guided tour','visite guidee','heritage',85),
('lecture publique','lecture','culture',80),('lectures publiques','lecture','culture',80);
create or replace function public.ravemap_v243_conflicts(p_keyword text,p_category text)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare k text:=public.ravemap_normalize(p_keyword); v jsonb;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
if k is null or length(k) not between 3 and 80 or not exists(select 1 from public.categories where id=p_category) then raise exception 'Candidat invalide';end if;
with relevant as (
select distinct r.target_type,r.target_id,r.keyword,r.weight,case when r.target_type='category' then r.target_id else s.category_id end category_id
from public.classification_rules r left join public.subcategories s on r.target_type='subcategory' and s.id=r.target_id and s.enabled
where r.enabled and r.target_type in ('category','subcategory') and (public.ravemap_normalize(r.keyword)=k or public.ravemap_normalize(r.keyword) in (select a.canonical from public.ravemap_v243_aliases a where a.alias=k))
), conflicts as (select * from relevant where category_id is not null and category_id<>p_category)
select jsonb_build_object('duplicate',exists(select 1 from public.classification_rules where target_type='category' and target_id=p_category and public.ravemap_normalize(keyword)=k),'conflict_count',(select count(*) from conflicts),'conflicts',coalesce((select jsonb_agg(to_jsonb(c) order by c.target_type,c.target_id,c.keyword) from conflicts c),'[]'::jsonb)) into v;
return v;end $$;
create or replace function public.ravemap_v243_ranked(p_limit integer default 40)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare v jsonb;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
with docs as materialized (
select id,title,description,category_id,classification_details from public.events where classification_review_required and not public.ravemap_v241_protected(id)
), hits as materialized (
select a.alias,a.canonical,a.category_id,a.quality,d.id,d.category_id current_category,d.classification_details,case when strpos(' '||public.ravemap_normalize(d.title)||' ',' '||a.alias||' ')>0 then 1 else 0 end title_hit
from public.ravemap_v243_aliases a join docs d on public.ravemap_v241_matches(d.title,d.description,a.alias)
), agg as (
select alias,canonical,category_id,quality,count(*) support,sum(title_hit) title_hits,count(*) filter(where current_category=category_id) agreement,count(*) filter(where exists(select 1 from jsonb_each_text(case when jsonb_typeof(classification_details->'category_scores')='object' then classification_details->'category_scores' else '{}'::jsonb end) x where x.key<>category_id and x.value::int>=15)) competing
from hits group by 1,2,3,4
), details as (
select a.*,public.ravemap_v243_conflicts(alias,category_id) diagnostics from agg a
), ranked as (
select *,greatest(0,least(100,round(quality*.55+least(support,10)*2+title_hits::numeric/support*15+agreement::numeric/support*10-competing::numeric/support*20-(diagnostics->>'conflict_count')::int*20)::int)) relevance from details
)
select coalesce(jsonb_agg(to_jsonb(x) order by x.relevance desc,x.support desc,x.alias,x.category_id),'[]'::jsonb) into v from (select * from ranked order by relevance desc,support desc,alias,category_id limit greatest(1,least(coalesce(p_limit,40),80))) x;
return v;end $$;
revoke execute on function public.ravemap_v243_conflicts(text,text),public.ravemap_v243_ranked(integer) from public,anon;
grant execute on function public.ravemap_v243_conflicts(text,text),public.ravemap_v243_ranked(integer) to authenticated;