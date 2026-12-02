(function(root){
'use strict';
const num=v=>(typeof v==='number'||typeof v==='string'&&v.trim()!=='')&&Number.isFinite(Number(v))&&Number(v)>=0?Number(v):null;
const date=(v,tz)=>{try{return new Intl.DateTimeFormat('sv-SE',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(v));}catch{return null;}};
const shift=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
function select(intent,events,options){
 const {now=new Date(),origin=null,coordinates,categories,text,unknownTime,allowed,distanceKm}=options;
 if(intent.issues.length)return {rows:[],reason:'unsupported'};
 if(intent.distance!==null&&!origin)return {rows:[],reason:'origin_required'};
 const rows=[];
 for(const e of events){
  if(!allowed(e)||e.period_start||e.period_end)continue;
  const lo=num(e.price_min),hi=num(e.price_max),tz=e.venues?.timezone;
  const start=Date.parse(e.start_at),end=Date.parse(e.end_at||e.start_at);
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<start||end<now.getTime())continue;
  const local=tz?date(start,tz):null,today=tz?date(now,tz):null;
  const coords=origin&&coordinates(e);
  const projected={priceMax:lo!==null&&hi!==null&&lo<=hi?hi:null,currency:e.currency_code,distanceKm:coords?distanceKm(origin,coords):null,text:text(e),categories:categories(e)};
  const ctx={inDay:(_,day)=>{if(!local||!today)return false;if(day==='today')return local===today;if(day==='tomorrow')return local===shift(today,1);const weekday=new Date(today+'T12:00:00Z').getUTCDay();const sat=shift(today,weekday===0?-1:(6-weekday+7)%7);return local===sat||local===shift(sat,1);},inSlot:(_,slot)=>{if(!local||!today||unknownTime(e))return false;if(!intent.day&&local!==today)return false;const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',hourCycle:'h23'}).format(new Date(start)));return slot==='morning'?hour>=6&&hour<12:slot==='afternoon'?hour>=12&&hour<18:hour>=18;}};
  if(root.TodayC04.match(intent,projected,ctx))rows.push(e);
 }
 return {rows,reason:null};
}
root.TodayC04Catalog=Object.freeze({select});
})(typeof window==='undefined'?globalThis:window);
