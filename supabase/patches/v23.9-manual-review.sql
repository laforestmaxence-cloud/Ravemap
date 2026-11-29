create or replace function public.ravemap_review_event(p_id uuid,p_expected timestamptz,p_category text,p_genres text[],p_subcategories text[],p_lock boolean default true)
returns void language plpgsql security invoker set search_path='' as $$
declare e public.events%rowtype;
begin
 if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Acces administrateur refuse' using errcode='42501'; end if;
 select * into e from public.events where id=p_id for update;
 if not found or e.updated_at is distinct from p_expected then raise exception 'Evenement modifie : actualiser'; end if;
 if p_lock is null or p_genres is null or p_subcategories is null or not exists(select 1 from public.categories where id=p_category) then raise exception 'Classification invalide'; end if;
 if exists(select 1 from unnest(p_genres) x where not exists(select 1 from public.genres where id=x)) or exists(select 1 from unnest(p_subcategories) x where not exists(select 1 from public.subcategories where id=x and enabled and category_id=p_category)) then raise exception 'Genre ou sous-categorie invalide'; end if;
 delete from public.event_genres where event_id=p_id and not (genre_id=any(p_genres));
 insert into public.event_genres(event_id,genre_id,assignment_method,confidence) select distinct p_id,x,'manual',100 from unnest(p_genres) x on conflict(event_id,genre_id) do update set assignment_method='manual',confidence=100;
 delete from public.event_subcategories where event_id=p_id and not (subcategory_id=any(p_subcategories));
 insert into public.event_subcategories(event_id,subcategory_id,assignment_method,confidence) select distinct p_id,x,'manual',100 from unnest(p_subcategories) x on conflict(event_id,subcategory_id) do update set assignment_method='manual',confidence=100;
 update public.events set category_id=p_category,classification_original_category=coalesce(classification_original_category,e.category_id),classification_version=greatest(classification_version,23),classified_at=now(),classification_review_required=false,classification_locked=p_lock,classification_details=classification_details||jsonb_build_object('manual_review',true,'reviewed_at',now()) where id=p_id;
end $$;
create or replace function public.ravemap_review_batch(p_items jsonb)
returns integer language plpgsql security invoker set search_path='' as $$
declare item jsonb; n integer:=0;
begin
 if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Acces administrateur refuse' using errcode='42501'; end if;
 if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'Lot invalide'; end if;
 if jsonb_array_length(p_items) not between 1 and 50 then raise exception 'Lot de 1 a 50'; end if;
 for item in select value from jsonb_array_elements(p_items) order by value->>'id' loop
 update public.events set classification_review_required=false,classification_locked=true,classification_version=greatest(classification_version,23),classified_at=now(),classification_details=classification_details||jsonb_build_object('manual_review',true,'reviewed_at',now()) where id=(item->>'id')::uuid and updated_at=(item->>'updated_at')::timestamptz and classification_review_required and not classification_locked;
 if not found then raise exception 'Evenement modifie ou deja verrouille : actualiser'; end if;
 n:=n+1;
 end loop;
 return n;
end $$;
revoke execute on function public.ravemap_review_event(uuid,timestamptz,text,text[],text[],boolean), public.ravemap_review_batch(jsonb) from public,anon;
grant execute on function public.ravemap_review_event(uuid,timestamptz,text,text[],text[],boolean), public.ravemap_review_batch(jsonb) to authenticated;
