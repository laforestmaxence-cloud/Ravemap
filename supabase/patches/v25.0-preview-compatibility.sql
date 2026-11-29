CREATE OR REPLACE FUNCTION public.ravemap_v250_context_sim(p_title text, p_description text, p_base jsonb,p_rule bigint,p_weight integer,p_type text,p_target text,p_keyword text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare t text:=' '||public.ravemap_normalize(coalesce(p_title,''))||' '; d text:=' '||public.ravemap_normalize(split_part(coalesce(p_description,''),chr(10)||'Source :',1))||' '; s text; c text; g jsonb; subs jsonb; why text:='legacy'; scores jsonb; best integer; runner integer; winner text; item record;
begin
s:=t||' '||d;c:=p_base->>'category';g:=coalesce(p_base->'genres','{}');subs:=coalesce(p_base->'subcategories','{}');scores:=coalesce(p_base->'category_scores','{}');
-- Genres only when directly supported by an enabled lexical rule, never inferred from event category.
for item in select key from jsonb_each(g) loop
 if not exists(select 1 from (select target_type,target_id,keyword from public.classification_rules where enabled and (id is distinct from p_rule or coalesce(p_weight,0)>0) union all select p_type,p_target,p_keyword where p_type is not null and p_weight>0) r where r.target_type='genre' and r.target_id=item.key and public.ravemap_v241_matches(p_title,p_description,r.keyword) and strpos(s,' sans '||public.ravemap_normalize(r.keyword)||' ')=0 and strpos(s,' pas de '||public.ravemap_normalize(r.keyword)||' ')=0 and strpos(s,' no '||public.ravemap_normalize(r.keyword)||' ')=0) then g:=g-item.key;end if;
end loop;
if s ~ ' (sans musique|no music|pas de musique) ' then g:='{}';end if;
-- Avoid obvious ambiguous lexical hits outside a musical context.
if s ~ ' (salsa tomate|sauce salsa|salsa de tomate) ' and s !~ ' (danse|concert|musique|dj|bal) ' then g:=g-'salsa';end if;
if s ~ ' (rock climbing|escalade) ' and s !~ ' (concert|musique|dj|groupe rock) ' then g:=g-'rock';end if;
if s ~ ' (sound system) ' then
 if s ~ ' (festival|festivals) ' then c:='festival';why:='sound_system_festival';
 elsif s ~ ' (soiree|soirees|dance party|club night|rave party) ' then c:='party';why:='sound_system_party';
 elsif s ~ ' (concert|concerts|live music|musique live) ' or g<>'{}'::jsonb then c:='music';why:='sound_system_music';
 end if;
end if;
if why='legacy' and s ~ ' (conte|contes) ' then
 if s ~ ' (enfants|jeune public|des 5 ans|tout petits|pour enfants) ' then c:='family';why:='story_children';
 elsif s ~ ' (conte musical|contes musicaux) ' then c:='culture';why:='story_musical';
 end if;
end if;
if why='legacy' and s ~ ' (atelier|ateliers|stage|workshop) ' and s ~ ' (meditation|yoga) ' then c:='wellness';why:='wellness_workshop';end if;
-- A genre-only fallback must disappear when all genre evidence is excluded.
if why='legacy' and c='music' and g='{}'::jsonb and not exists(select 1 from (select * from public.ravemap_v244_scores(p_title,p_description,p_rule,p_weight) where p_type is null union all select * from public.ravemap_v241_scores(p_title,p_description,p_type,p_target,p_keyword,p_weight) where p_type is not null) rs where target_type in ('category','subcategory') and (target_type='category' and target_id='music' or target_type='subcategory' and target_id in(select id from public.subcategories where category_id='music' and enabled))) then c:=null;why:='genre_evidence_excluded';end if;
-- Do not retain automatic subcategories belonging to other categories.
if c is not null then select coalesce(jsonb_object_agg(x.key,x.value),'{}'::jsonb) into subs from jsonb_each(subs) x join public.subcategories sc on sc.id=x.key where sc.enabled and sc.category_id=c;else subs:='{}';end if;
return p_base||jsonb_build_object('category',c,'genres',g,'subcategories',subs,'review_required',c is null,'reason',case when c is null then case when why='legacy' then p_base->>'reason' else why end else 'classified' end,'context_reason',why,'engine_version',25);
end $function$
;
CREATE OR REPLACE FUNCTION public.ravemap_v241_classify_base(p_title text, p_description text, p_type text, p_target text, p_keyword text, p_weight integer)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
with v as (select * from public.ravemap_v241_scores(p_title,p_description,p_type,p_target,p_keyword,p_weight) r where
case r.target_type when 'category' then exists(select 1 from public.categories c where c.id=r.target_id) when 'genre' then exists(select 1 from public.genres g where g.id=r.target_id) when 'subcategory' then exists(select 1 from public.subcategories s where s.id=r.target_id and s.enabled) when 'interest' then exists(select 1 from public.interests i where i.id=r.target_id and i.enabled) else false end),
e as (select target_id id,score from v where target_type='category' union all select s.category_id,v.score from v join public.subcategories s on s.id=v.target_id where v.target_type='subcategory'),
c as (select id,max(score) score from e group by id union all select 'music',max(score) from v where target_type='genre' and not exists(select 1 from e) having count(*)>0),
b as (select (array_agg(id order by score desc,id))[1] id,coalesce(max(score),0) s,coalesce((array_agg(score order by score desc,id))[2],0) runner from c)
select jsonb_build_object('category',case when s>=10 and (runner=0 or s-runner>=5) then id end,'review_required',s<10 or (runner>0 and s-runner<5),'reason',case when s<10 then 'insufficient_evidence' when runner>0 and s-runner<5 then 'ambiguous_category' else 'classified' end,'category_scores',coalesce((select jsonb_object_agg(id,score) from c),'{}'::jsonb),'genres',coalesce((select jsonb_object_agg(target_id,least(score,100)) from v where target_type='genre'),'{}'::jsonb),'subcategories',coalesce((select jsonb_object_agg(target_id,least(score,100)) from v where target_type='subcategory'),'{}'::jsonb),'interests',coalesce((select jsonb_object_agg(target_id,least(score,100)) from v where target_type='interest'),'{}'::jsonb)) from b $function$
;
create or replace function public.ravemap_v241_classify(p_title text,p_description text,p_type text,p_target text,p_keyword text,p_weight integer) returns jsonb language sql stable set search_path='' as $$ select public.ravemap_v250_context_sim(p_title,p_description,public.ravemap_v241_classify_base(p_title,p_description,p_type,p_target,p_keyword,p_weight),null,p_weight,p_type,p_target,p_keyword) $$;
revoke execute on function public.ravemap_v241_classify_base(text,text,text,text,text,integer) from public,anon;
grant execute on function public.ravemap_v241_classify_base(text,text,text,text,text,integer) to authenticated,service_role;
CREATE OR REPLACE FUNCTION public.ravemap_v244_classify_base(p_title text, p_description text, p_rule bigint, p_weight integer)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
with v as (select * from public.ravemap_v244_scores(p_title,p_description,p_rule,p_weight) r where
case r.target_type when 'category' then exists(select 1 from public.categories c where c.id=r.target_id) when 'genre' then exists(select 1 from public.genres g where g.id=r.target_id) when 'subcategory' then exists(select 1 from public.subcategories s where s.id=r.target_id and s.enabled) when 'interest' then exists(select 1 from public.interests i where i.id=r.target_id and i.enabled) else false end),
e as (select target_id id,score from v where target_type='category' union all select s.category_id,v.score from v join public.subcategories s on s.id=v.target_id where v.target_type='subcategory'),
c as (select id,max(score) score from e group by id union all select 'music',max(score) from v where target_type='genre' and not exists(select 1 from e) having count(*)>0),
b as (select (array_agg(id order by score desc,id))[1] id,coalesce(max(score),0) s,coalesce((array_agg(score order by score desc,id))[2],0) runner from c)
select jsonb_build_object('category',case when s>=10 and (runner=0 or s-runner>=5) then id end,'review_required',s<10 or (runner>0 and s-runner<5),'reason',case when s<10 then 'insufficient_evidence' when runner>0 and s-runner<5 then 'ambiguous_category' else 'classified' end,'category_scores',coalesce((select jsonb_object_agg(id,score) from c),'{}'::jsonb),'genres',coalesce((select jsonb_object_agg(target_id,least(score,100)) from v where target_type='genre'),'{}'::jsonb),'subcategories',coalesce((select jsonb_object_agg(target_id,least(score,100)) from v where target_type='subcategory'),'{}'::jsonb),'interests',coalesce((select jsonb_object_agg(target_id,least(score,100)) from v where target_type='interest'),'{}'::jsonb)) from b $function$
;
create or replace function public.ravemap_v244_classify(p_title text,p_description text,p_rule bigint,p_weight integer) returns jsonb language sql stable set search_path='' as $$ select public.ravemap_v250_context_sim(p_title,p_description,public.ravemap_v244_classify_base(p_title,p_description,p_rule,p_weight),p_rule,p_weight,null,null,null) $$;
revoke execute on function public.ravemap_v244_classify_base(text,text,bigint,integer) from public,anon;
grant execute on function public.ravemap_v244_classify_base(text,text,bigint,integer) to authenticated,service_role;
create or replace function public.ravemap_v250_context(p_title text,p_description text,p_base jsonb) returns jsonb language sql stable set search_path='' as $$ select public.ravemap_v250_context_sim(p_title,p_description,p_base,null,null,null,null,null) $$;
revoke execute on function public.ravemap_v250_context_sim(text,text,jsonb,bigint,integer,text,text,text) from public,anon;
grant execute on function public.ravemap_v250_context_sim(text,text,jsonb,bigint,integer,text,text,text),public.ravemap_v244_scores(text,text,bigint,integer),public.ravemap_v241_scores(text,text,text,text,text,integer) to authenticated,service_role;
CREATE OR REPLACE FUNCTION public.ravemap_classify_import()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
if exists(select 1 from public.events e where e.id=new.event_id and not e.classification_locked and e.classification_version<25) then perform public.ravemap_classify_event(new.event_id); end if;
return new;
end $function$
;
