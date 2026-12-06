/* C03: bounded price and venue-local calendar filters; offline candidate. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RaveMap720=api;})(globalThis,function(){
 'use strict';
 const amount=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:typeof v==='string'&&/^\d+(?:\.\d{1,2})?$/.test(v)&&Number.isFinite(Number(v))?Number(v):null;
 const day=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 function read({budget='',from='',to=''}={}){
  const max=budget===''?null:amount(budget);
  if((budget!==''&&(max===null||max>10000))||(from!==''&&!day(from))||(to!==''&&!day(to))||(from&&to&&from>to))throw Error('Vérifie le budget et les dates.');
  return Object.freeze({max,from,to});
 }
 function price(event,max){
  if(max===null)return true;
  const lo=amount(event.price_min),hi=amount(event.price_max);
  return event.currency_code==='EUR'&&lo!==null&&hi!==null&&hi>=lo&&hi<=max;
 }
 function dates(event,from,to){
  if(!from&&!to)return true;
  const start=Date.parse(event.start_at),end=Date.parse(event.end_at);
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||typeof event.venues?.timezone!=='string'||!event.venues.timezone)return false;
  try{const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:event.venues.timezone,year:'numeric',month:'2-digit',day:'2-digit'});const first=fmt.format(start),last=fmt.format(end-1);return (!to||first<=to)&&(!from||last>=from);}catch{return false;}
 }
 function matches(event,filter){return price(event,filter.max)&&dates(event,filter.from,filter.to);}
 return Object.freeze({read,price,dates,matches});
});
