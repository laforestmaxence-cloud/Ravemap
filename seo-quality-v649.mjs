// Quality policy for already validated public events; no invented categories.
export function applyGroupQuality(pages, groups, {minGroupSize=1}={}) {
  if (!Number.isSafeInteger(minGroupSize)||minGroupSize<1||minGroupSize>100) throw Error('Invalid group size');
  const related=new Map();
  for(const [path,group] of groups){
    if(!pages.has(path))continue;
    if(new Set(group.events.map(e=>e.id)).size<minGroupSize){pages.delete(path);continue;}
    for(const event of group.events){
      const eventPath='/evenements/'+event.id+'.html';
      if(!pages.has(eventPath))continue;
      if(!related.has(eventPath))related.set(eventPath,[]);
      related.get(eventPath).push({url:pages.get(path).url,label:[...group.labels][0]});
    }
  }
  const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  for(const [path,links] of related){
    const page=pages.get(path);
    const nav='<nav aria-label="Autres sorties"><ul>'+links.map(l=>'<li><a href="'+escape(l.url)+'">'+escape(l.label)+'</a></li>').join('')+'</ul></nav>';
    pages.set(path,{...page,html:page.html.replace('</main>',nav+'</main>')});
  }
}
