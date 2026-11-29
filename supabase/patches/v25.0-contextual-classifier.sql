CREATE OR REPLACE FUNCTION public.ravemap_v250_legacy(p_title text, p_description text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
with v as (select * from public.ravemap_rule_scores(p_title,p_description) r where
case r.target_type when 'category' then exists(select 1 from public.categories c where c.id=r.target_id) when 'genre' then exists(select 1 from public.genres g where g.id=r.target_id) when 'subcategory' then exists(select 1 from public.subcategories s where s.id=r.target_id and s.enabled) when 'interest' then exists(select 1 from public.interests i where i.id=r.target_id and i.enabled) else false end),
e as (select target_id id,score from v where target_type='category' union all select s.category_id,v.score from v join public.subcategories s on s.id=v.target_id where v.target_type='subcategory'),
c as (select id,max(score) score from e group by id union all select 'music',max(score) from v where target_type='genre' and not exists(select 1 from e) having count(*)>0),
b as (select (array_agg(id order by score desc,id))[1] id,coalesce(max(score),0) s,coalesce((array_agg(score order by score desc,id))[2],0) runner from c)
select jsonb_build_object('category',case when s>=10 and (runner=0 or s-runner>=5) then id end,'review_required',s<10 or (runner>0 and s-runner<5),'reason',case when s<10 then 'insufficient_evidence' when runner>0 and s-runner<5 then 'ambiguous_category' else 'classified' end,'category_scores',coalesce((select jsonb_object_agg(id,score) from c),'{}'::jsonb),'genres',coalesce((select jsonb_object_agg(target_id,least(score,100)) from v where target_type='genre'),'{}'::jsonb),'subcategories',coalesce((select jsonb_object_agg(target_id,least(score,100)) from v where target_type='subcategory'),'{}'::jsonb),'interests',coalesce((select jsonb_object_agg(target_id,least(score,100)) from v where target_type='interest'),'{}'::jsonb)) from b $function$
;
create or replace function public.ravemap_v250_context(p_title text,p_description text,p_base jsonb)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare t text:=' '||public.ravemap_normalize(coalesce(p_title,''))||' '; d text:=' '||public.ravemap_normalize(split_part(coalesce(p_description,''),chr(10)||'Source :',1))||' '; s text; c text; g jsonb; subs jsonb; why text:='legacy'; scores jsonb; best integer; runner integer; winner text; item record;
begin
s:=t||' '||d;c:=p_base->>'category';g:=coalesce(p_base->'genres','{}');subs:=coalesce(p_base->'subcategories','{}');scores:=coalesce(p_base->'category_scores','{}');
-- Genres only when directly supported by an enabled lexical rule, never inferred from event category.
for item in select key from jsonb_each(g) loop
 if not exists(select 1 from public.classification_rules r where r.enabled and r.target_type='genre' and r.target_id=item.key and public.ravemap_v241_matches(p_title,p_description,r.keyword) and strpos(s,' sans '||public.ravemap_normalize(r.keyword)||' ')=0 and strpos(s,' pas de '||public.ravemap_normalize(r.keyword)||' ')=0 and strpos(s,' no '||public.ravemap_normalize(r.keyword)||' ')=0) then g:=g-item.key;end if;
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
if why='legacy' and c='music' and g='{}'::jsonb and not exists(select 1 from public.ravemap_rule_scores(p_title,p_description) where target_type in ('category','subcategory') and (target_type='category' and target_id='music' or target_type='subcategory' and target_id in(select id from public.subcategories where category_id='music' and enabled))) then c:=null;why:='genre_evidence_excluded';end if;
-- Do not retain automatic subcategories belonging to other categories.
if c is not null then select coalesce(jsonb_object_agg(x.key,x.value),'{}'::jsonb) into subs from jsonb_each(subs) x join public.subcategories sc on sc.id=x.key where sc.enabled and sc.category_id=c;else subs:='{}';end if;
return p_base||jsonb_build_object('category',c,'genres',g,'subcategories',subs,'review_required',c is null,'reason',case when c is null then case when why='legacy' then p_base->>'reason' else why end else 'classified' end,'context_reason',why,'engine_version',25);
end $$;
create or replace function public.ravemap_classify_text(p_title text,p_description text) returns jsonb language sql stable security invoker set search_path='' as $$ select public.ravemap_v250_context(p_title,p_description,public.ravemap_v250_legacy(p_title,p_description)) $$;
CREATE OR REPLACE FUNCTION public.ravemap_classify_event(p_event_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare e public.events%rowtype; r jsonb;
begin
if current_user not in ('postgres','service_role') and not public.is_ravemap_admin() then raise exception 'Classification admin only' using errcode='42501'; end if;
select * into e from public.events where id=p_event_id for update;
if not found then return jsonb_build_object('status','not_found'); end if;
if e.classification_locked or e.classification_details->>'manual_review'='true' or exists(select 1 from public.event_genres where event_id=e.id and assignment_method='manual') or exists(select 1 from public.event_subcategories where event_id=e.id and assignment_method='manual') or exists(select 1 from public.event_interests where event_id=e.id and assignment_method='manual') then return jsonb_build_object('status','locked'); end if;
r:=public.ravemap_classify_text(e.title,e.description);
update public.events set category_id=coalesce(r->>'category',e.category_id),classification_original_category=coalesce(classification_original_category,e.category_id),classification_version=25,classified_at=clock_timestamp(),classification_review_required=(r->>'review_required')::boolean,classification_details=r where id=e.id;
delete from public.event_genres where event_id=e.id and assignment_method='automatic';
insert into public.event_genres(event_id,genre_id,assignment_method,confidence) select e.id,key,'automatic',value::int from jsonb_each_text(r->'genres') on conflict do nothing;
delete from public.event_subcategories where event_id=e.id and assignment_method='automatic';
insert into public.event_subcategories(event_id,subcategory_id,assignment_method,confidence) select e.id,key,'automatic',value::int from jsonb_each_text(r->'subcategories') on conflict do nothing;
delete from public.event_interests where event_id=e.id and assignment_method='automatic';
insert into public.event_interests(event_id,interest_id,assignment_method,confidence) select e.id,key,'automatic',value::int from jsonb_each_text(r->'interests') on conflict do nothing;
return r||jsonb_build_object('status','classified','event_id',e.id);
end $function$
;
create or replace function public.ravemap_v250_compare() returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare v jsonb;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
with m as materialized (select id,title,public.ravemap_v241_protected(id) protected,public.ravemap_v250_legacy(title,description) before,public.ravemap_classify_text(title,description) after from public.events), delta as (select *,before->>'category' is distinct from after->>'category' category_changed,before->'genres' is distinct from after->'genres' genres_changed,before->'subcategories' is distinct from after->'subcategories' subs_changed from m)
select jsonb_build_object('total',count(*),'protected',count(*) filter(where protected),'category_changes',count(*) filter(where not protected and category_changed),'genre_changes',count(*) filter(where not protected and genres_changed),'subcategory_changes',count(*) filter(where not protected and subs_changed),'resolved',count(*) filter(where not protected and (before->>'review_required')::boolean and not (after->>'review_required')::boolean),'new_uncertain',count(*) filter(where not protected and not (before->>'review_required')::boolean and (after->>'review_required')::boolean),'examples',coalesce((select jsonb_agg(to_jsonb(x)) from (select title,before,after,protected from delta where category_changed or genres_changed or subs_changed order by id limit 20)x),'[]'::jsonb)) into v from delta;return v;end $$;
revoke execute on function public.ravemap_v250_legacy(text,text),public.ravemap_v250_context(text,text,jsonb),public.ravemap_v250_compare() from public,anon;
grant execute on function public.ravemap_v250_legacy(text,text),public.ravemap_v250_context(text,text,jsonb) to authenticated,service_role;
grant execute on function public.ravemap_v250_compare() to authenticated;
-- Preserve existing preview fidelity by applying identical contextual post-processing to candidate outputs.
