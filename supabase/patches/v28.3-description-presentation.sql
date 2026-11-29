create function public.ravemap_v283_text(p_title text,p_description text) returns jsonb language plpgsql immutable security invoker set search_path='' as $$
declare raw text:=replace(replace(coalesce(p_description,''),chr(13)||chr(10),chr(10)),chr(13),chr(10)); body text; legal text:=''; ln text; prev text:=''; clean text:=''; short text; flat text; cut integer; at integer;begin
-- Separate known importer footers only. Never edit the stored original.
at:=strpos(raw,chr(10)||'Source : OpenAgenda');
if at=0 and strpos(raw,chr(10)||'Source : DATAtourisme / ADN Tourisme')>0 then
 at:=strpos(raw,chr(10)||'Producteur : ');
 if at=0 then at:=strpos(raw,chr(10)||'Source : DATAtourisme / ADN Tourisme');end if;
end if;
if at>0 then body:=left(raw,at-1);legal:=trim(substr(raw,at+1));else body:=raw;end if;
foreach ln in array string_to_array(body,chr(10)) loop
 ln:=trim(regexp_replace(ln,'[[:blank:]]+',' ','g'));
 if ln='' then if clean<>'' and right(clean,2)<>chr(10)||chr(10) then clean:=rtrim(clean,chr(10))||chr(10)||chr(10);end if;continue;end if;
 if lower(ln)=lower(prev) or (clean='' and lower(ln)=lower(trim(coalesce(p_title,'')))) then continue;end if;
 if clean<>'' and right(clean,1)<>chr(10) then clean:=clean||chr(10);end if;
 clean:=clean||ln;prev:=ln;
end loop;
clean:=trim(clean,chr(10)||' ');flat:=trim(regexp_replace(clean,'[[:space:]]+',' ','g'));
if length(flat)<=220 then short:=flat;else
 short:=regexp_replace(left(flat,221),'[[:space:]][^[:space:]]*$','');
 if length(short)>220 or length(short)<80 then short:=left(flat,220);end if;
 short:=rtrim(short,' .,…')||'…';
end if;
return jsonb_build_object('summary',short,'detail',clean,'attribution',legal,'version',283);
end $$;
revoke execute on function public.ravemap_v283_text(text,text) from public;
grant execute on function public.ravemap_v283_text(text,text) to anon,authenticated,service_role;
create function public.ravemap_v283_presentation(e public.events) returns jsonb language sql stable security invoker set search_path='' as $$
select public.ravemap_v283_text(e.title,e.description) $$;
revoke execute on function public.ravemap_v283_presentation(public.events) from public;
grant execute on function public.ravemap_v283_presentation(public.events) to anon,authenticated,service_role;