import {preview} from './seo-f03-write.mjs';
const uuid=s=>typeof s==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(s);
const date=s=>typeof s==='string'&&/T.*(?:Z|[+-]\d\d:\d\d)$/.test(s)?Date.parse(s):NaN;
// Trusted offline export: events and venues joined by actual venue_id, plus admin-only v272 geography.
export function adapt(events,geography){
 const map=new Map(),duplicates=new Set(),rows=[],rejected=[];
 for(const g of geography){if(!uuid(g?.venue_id))continue;if(map.has(g.venue_id))duplicates.add(g.venue_id);map.set(g.venue_id,g);}
 for(const e of events){if(e?.publication_status!=='published'||e.visibility!=='public'||e.event_status!=='scheduled')continue;
 const v=e.venues,g=map.get(e.venue_id),start=date(e.start_at),end=date(e.end_at);
 if(!uuid(e.id)||!uuid(e.venue_id)||v?.id!==e.venue_id||duplicates.has(e.venue_id)||!g||g.result!=='matched'||v.country_code!=='FR'||!/^\d{5}$|^2[AB]\d{3}$/.test(g.commune_code??'')||!Number.isFinite(v.latitude)||!Number.isFinite(v.longitude)||Math.abs(v.latitude)>90||Math.abs(v.longitude)>180||g.latitude!==v.latitude||g.longitude!==v.longitude||!Number.isFinite(start)||!Number.isFinite(end)||end<=start||typeof e.title!=='string'||!e.title.trim()||typeof v.city!=='string'||!v.city.trim()){rejected.push(e.id);continue;}
 rows.push({id:e.id,title:e.title,city:v.city,geoId:g.commune_code,country:'FR',category:e.category_id,public:true,published:true,cancelled:false,deleted:false,start,end});
 }
 return {rows,rejected};
}
export function catalogPreview(events,geography,options){const {rows,rejected}=adapt(events,geography);return preview(rows,{...options,complete:options.complete===true&&rejected.length===0});}
