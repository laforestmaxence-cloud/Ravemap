/* V47.2 — conservative festival interpretation; never changes stored data. */
(function(g){
'use strict';
const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const cache=new WeakMap();
function classify(e){
 if(!e||typeof e!=='object')return {kind:'none',include:false,reason:'Aucune donnée'};
 if(cache.has(e))return cache.get(e);
 const title=norm(e.title),desc=norm(String(e.description||'').split(/\n(?:Source|Producteur)\s*:/i)[0].slice(0,8000));
 const p=e.attribute_provenance||{},tags=[];
 for(const [key,method,fields] of [['openagenda_details','openagenda_v371',['keywords']],['nantes_details','nantes_v366',['themes','types']],['bordeaux_details','bordeaux_v369',['keywords']],['toulouse_details','toulouse_v370',['themes','category']]]){
 const d=p[key];if(d?.method!==method)continue;for(const f of fields){const v=d.values?.[f];for(const x of Array.isArray(v)?v:[v])if(typeof x==='string')tags.push(norm(x));}}
 const tagText=tags.join(' '),text=title+' '+tagText+' '+desc;
 const explicit=/\b(?:festivals?|fest|free party|teknival|rave festival)\b/.test(title)||tags.some(t=>/\b(?:festivals?|teknival)\b/.test(t));
 const seasonal=/\b(?:noel|christmas|avent|saint sylvestre|nouvel an|halloween|paques|carnaval|14 juillet|fete nationale|fete de village|fete communale|fete patronale|fete municipale|fete foraine|fete de la musique)\b/.test(title);
 const standalone=/^(?:atelier|visite|projection|concert|conference|animation|spectacle|initiation|marche|balade|vernissage)\b/.test(title)&&/\b(?:dans le cadre|en marge|du festival|au festival|pendant le festival)\b/.test(text);
 const music=/\b(?:musique|musical|music|concerts?|dj|live sets?|line up|sound systems?|soundsystems?|techno|psytrance|trance|reggae|dub|rock|metal|jazz|electro|hip hop|rap|punk|blues|folk|classique)\b/.test(text);
 const culture=/\b(?:cinema|films?|theatre|spectacles?|arts? de rue|danse|litterature|bande dessinee|cirque|poesie|photographie|arts? plastiques|culturel)\b/.test(text);
 const alternative=/\b(?:alternatif|alternative|underground|independant|collectif|ecologie|ecologique|bien etre|yoga|meditation|permaculture|artisanat|creation|teknival|free party)\b/.test(text);
 const curated=/\b(?:programmation|line up|plusieurs artistes|plusieurs scenes|plusieurs concerts|plusieurs spectacles|plusieurs groupes|scene[s]? musicale[s]?|edition du festival)\b/.test(text);
 const dedicated=/\b(?:festival (?:de |du |des )?(?:musique|musical|cinema|theatre|jazz|rock|reggae|techno|psytrance|danse|arts?|films?|chorales)|(?:music|jazz|rock|reggae|techno|psytrance|film) festival)\b/.test(title);
 const sourcePrimary=e.category_id==='festival';
 let kind='none',include=false,reason='Aucun indice de festival',fallback=null;
 if(standalone){kind='component';reason='Activité individuelle dans un festival';fallback=music?'music':culture?'culture':'other';}
 else if(seasonal&&!(dedicated||explicit&&curated&&(music||culture||alternative))){kind='seasonal';reason='Festivité saisonnière ou locale sans programme festival établi';fallback=/\bmarche\b/.test(title)?'market':/\b(?:noel|paques|halloween)\b/.test(title)?'family':'party';}
 else if(explicit||(sourcePrimary||/\bopen air\b/.test(title))&&curated&&(music||culture||alternative)){include=true;kind=music?'music':culture?'culture':alternative?'alternative':'festival';reason=explicit?'Format festival explicite':'Catégorie source et programmation cohérente';}
 else if(sourcePrimary){kind='uncertain';reason='Catégorie source seule, format à confirmer';fallback='other';}
 const out=Object.freeze({kind,include,reason,fallback});cache.set(e,out);return out;
}
g.RaveMap472=Object.freeze({classify});
})(typeof window!=='undefined'?window:globalThis);
