// Checks are fixed functions, never shell commands supplied by the queue.
export const categories=['music','festival','party','culture','art','market','nature','associative','workshop','wellness','food','sport','family','heritage','other','online'];
const requireOK=(x,message)=>{if(!x)throw Error(message);};
export function verifyFrontend(index,demo,parse){
 let scripts=0;
 for(const [name,html] of [['index',index],['demo',demo]]){
  requireOK(html.includes('rmToggleQuick490'),name+': multi-category missing');
  requireOK(html.includes('max-height:36dvh'),name+': floating preview missing');
  requireOK(!/rmMapToggle490|rmMapInteraction490/.test(html),name+': obsolete map toggle');
  for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))if(m[1].trim()){parse(m[1]);scripts++;}
 }
 requireOK(!/https?:\/\/[^\s"'<>]+\.supabase\.co/i.test(demo),'demo references live Supabase');
 requireOK(scripts>0,'no inline scripts inspected');
 return {scripts,checks:'syntax, mobile regressions, demo backend isolation (static)'};
}
export function verifyGeo(review){
 const cases=[['Arras','62000 Arras',50.3,2.7,false],['Lille','62000 Arras',50.3,2.7,true],['Lille','59113 Seclin',50.5,3,true],["Villeneuve-d'Ascq","59650 Villeneuve d'Ascq",50.6,3.1,false],['Annœullin','59112 Annoeullin',50,3,false],['Évreux','27000 Evreux',49,1,false],['Paris','75001 Paris',null,2,true],['Paris','75001 Paris',91,2,true],['Paris','75001 Paris',0,0,true]];
 for(const [city,address,latitude,longitude,want] of cases){const r=review({city,address,latitude,longitude,country_code:'FR'});requireOK(r.requiresReview===want&&r.automaticCorrection===false,'geo fixture: '+city+' '+address);}
 return {fixtures:cases.length,checks:'simulated geographic inputs; no external geocoding'};
}
export function verifyMedia(load){
 class Node{constructor(){this.children=[];this.handlers={};this.dataset={};this.classList={add:()=>{}};}append(...x){this.children.push(...x);}addEventListener(k,f){this.handlers[k]=f;}remove(){this.removed=true;}}
 const win={};load(win,{createElement:()=>new Node()});
 const url='https://example.invalid/photo.webp',now=Date.now();
 const proof={status:'verified',image_url:url,commercial_reuse:true,license:'CC-BY-4.0',credit:'Fixture photographer',evidence_url:'https://example.invalid/rights',verified_at:new Date(now-86400000).toISOString(),valid_until:new Date(now+86400000).toISOString()};
 const w=win.RaveMap443.eventMedia({image_url:url,attribute_provenance:{image_rights_v586:proof}},'music');const [im,label]=w.children;
 requireOK(label.textContent==='Fixture photographer · CC-BY-4.0','specific credit');
 const denied=win.RaveMap443.media(url,'music');requireOK(denied.dataset.imageKind==='illustration'&&denied.children[0].src.endsWith('/music.webp'),'unverified URL must not load');
 requireOK(w.dataset.imageKind==='source'&&im.loading==='lazy'&&!label.hidden,'source media');
 im.handlers.error();requireOK(w.dataset.imageKind==='illustration'&&label.hidden&&im.src.endsWith('/music.webp'),'generic fallback');
 im.handlers.error();requireOK(im.removed&&!label.hidden&&label.textContent==='Visuel indisponible','missing media');
 return {fixtures:5,checks:'simulated DOM and image errors; no external download'};
}
