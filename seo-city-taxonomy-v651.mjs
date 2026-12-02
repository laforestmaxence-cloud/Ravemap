// Category IDs follow the existing C06 taxonomy. Other/online are not local intents.
const localCategories = new Set(['festival','party','music','culture','art','market','nature','associative','workshop','wellness','food','sport','family','heritage']);
export function categoryIntent(event){
  if(!localCategories.has(event.category)||typeof event.categoryLabel!=='string'||!event.categoryLabel.trim())return null;
  return {id:'categorie-'+event.category,label:event.categoryLabel.trim()};
}
const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
// Only connect existing, retained pages with explicit shared event membership.
export function linkCityIntents(pages,groups){
  const links=new Map();
  const add=(a,b)=>{if(a===b||!pages.has(a)||!pages.has(b))return;if(!links.has(a))links.set(a,new Set());links.get(a).add(b);};
  for(const [path,g] of groups){
    if(!path.startsWith('/envies-villes/')||!pages.has(path))continue;
    for(const e of g.events){
      const city='/villes/'+e.country.toLowerCase()+'-'+e.geoId.toLowerCase()+'.html';
      if(groups.get(city)?.events.some(x=>x.id===e.id)){add(path,city);add(city,path);}
      const global=path.endsWith('-creatif.html')?'/envies/creatif.html':'/categories/'+e.category+'.html';
      if(groups.get(global)?.events.some(x=>x.id===e.id))add(path,global);
    }
  }
  for(const [path,targets] of links){
    const p=pages.get(path),nav='<nav aria-label="Découvrir aussi"><ul>'+[...targets].sort().map(t=>'<li><a href="'+escape(pages.get(t).url)+'">'+escape([...groups.get(t).labels][0])+'</a></li>').join('')+'</ul></nav>';
    pages.set(path,{...p,html:p.html.replace('</main>',nav+'</main>')});
  }
}
