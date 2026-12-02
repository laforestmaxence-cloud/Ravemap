import {discoveryCatalog} from './discovery-catalog-v654.mjs';
const R=6371.0088, rad=Math.PI/180;
const categories=new Set(['festival','party','music','culture','art','market','nature','associative','workshop','wellness','food','sport','family','heritage']);
const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180;
const vector=([lat,lon])=>[Math.cos(lat*rad)*Math.cos(lon*rad),Math.cos(lat*rad)*Math.sin(lon*rad),Math.sin(lat*rad)];
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>Math.hypot(...a);
const angle=(a,b)=>Math.atan2(norm(cross(a,b)),dot(a,b));
function segment(p,a,b){
 const length=angle(a,b),ends=Math.min(angle(p,a),angle(p,b));
 if(length<1e-12)return ends;
 const n=cross(a,b),size=norm(n),unit=n.map(x=>x/size),projection=p.map((x,i)=>x-dot(p,unit)*unit[i]),m=norm(projection);
 if(m<1e-12)return ends;
 const q=projection.map(x=>x/m);
 return angle(a,q)+angle(q,b)<=length+1e-10?Math.min(ends,angle(p,q)):ends;
}
export function travelFilter(events,geography,{points,radiusKm,from,to,budget=null,wants=[],now=Date.now()}={}){
 if(!Array.isArray(points)||points.length<1||points.length>100||!points.every(valid)||!Number.isFinite(radiusKm)||radiusKm<0||radiusKm>500||!Number.isFinite(from)||!Number.isFinite(to)||from>=to||!Number.isFinite(now)||budget!==null&&(!Number.isFinite(budget)||budget<0)||!Array.isArray(wants)||wants.some(x=>!categories.has(x)))throw Error('Invalid travel constraints');
 const path=points.map(vector);
 for(let i=1;i<path.length;i++)if(angle(path[i-1],path[i])>=Math.PI-1e-8)throw Error('Ambiguous antipodal segment');
 const {events:verified}=discoveryCatalog(events,geography,now),rows=[];
 for(const event of verified){
  if(Date.parse(event.start_at)<from||Date.parse(event.end_at)>to||wants.length&&!wants.includes(event.category_id))continue;
  if(budget!==null){const lo=event.price_min,hi=event.price_max;if(event.currency_code!=='EUR'||!Number.isFinite(lo)||!Number.isFinite(hi)||lo<0||hi<lo||hi>budget)continue;}
  const p=vector([event.venues.latitude,event.venues.longitude]);
  const distanceKm=R*(path.length===1?angle(p,path[0]):Math.min(...path.slice(1).map((b,i)=>segment(p,path[i],b))));
  if(distanceKm<=radiusKm+1e-9)rows.push({event,distanceKm});
 }
 return rows.sort((a,b)=>a.distanceKm-b.distanceKm||Date.parse(a.event.start_at)-Date.parse(b.event.start_at)||a.event.id.localeCompare(b.event.id));
}
