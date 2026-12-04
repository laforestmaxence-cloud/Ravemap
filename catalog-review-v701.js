(function(root){
'use strict';
// Review decisions annotate a snapshot only. No merge or delete operation exists.
function mount(doc,host,audit){
 const records=new Map(audit.records.map(r=>[r.key,r]));
 const decisions=new Map();host.replaceChildren();
 const node=(tag,txt,parent)=>{const e=doc.createElement(tag);e.textContent=txt;parent.append(e);return e;};
 node('h2','Doublons potentiels à examiner',host);
 node('p','Simulation privée : les décisions ne modifient pas le catalogue.',host);
 for(const [i,group] of audit.review.entries()){
  const card=node('article','',host);node('h3','Groupe '+(i+1),card);
  for(const key of group.keys){const r=records.get(key)?.current;if(!r)continue;node('p',r.title+' · '+r.source+' · '+r.occurrence,card);node('small',r.start+' → '+r.end+' · '+r.venue,card);}
  const status=node('p','À examiner',card);status.setAttribute('role','status');
  for(const [label,value] of [['Conserver séparément','separate'],['Demander une vérification','verify']]){const b=node('button',label,card);b.type='button';b.onclick=()=>{decisions.set(i,value);status.textContent=value==='separate'?'Conservés séparément':'Vérification demandée';};}
 }
 return Object.freeze({decisions:()=>Array.from(decisions,([group,decision])=>({group,decision}))});
}
root.TodayCatalogReview701=Object.freeze({mount});
})(typeof window==='undefined'?globalThis:window);
