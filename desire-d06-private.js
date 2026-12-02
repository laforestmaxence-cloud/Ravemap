(function(root){
'use strict';
function session(){
 let account=null,epoch=0,consent=false,blocked=new Set(),reports=[];
 function activate(id){account=typeof id==='string'&&id?id:null;epoch++;consent=false;blocked=new Set();reports=[];return epoch;}
 function valid(g){return account!==null&&g===epoch;}
 return {activate,state:()=>({epoch,available:!!account,consent}),allow(g,v){if(!valid(g)||typeof v!=='boolean')return false;consent=v;return true;},block(g,id){if(!valid(g)||typeof id!=='string'||!id||id===account)return false;blocked.add(id);return true;},report(g,id,reason){if(!valid(g)||!consent||typeof id!=='string'||!id||id===account||!['spam','harassment','other'].includes(reason))return false;blocked.add(id);reports.push({id,reason});return true;},match(g,viewer,profiles,events,now){if(!valid(g)||!consent||viewer?.id!==account)return [];return root.TodayD06.match(viewer,profiles.filter(p=>!blocked.has(p.id)),events,now);}};
}
function mount(doc,parent,api){const d=doc.createElement('details'),s=doc.createElement('summary');s.textContent='Rencontres spontanées — prototype privé';d.append(s);parent.append(d);const body=doc.createElement('div');d.append(body);function render(){body.replaceChildren();const state=api.state();const p=doc.createElement('p');p.textContent='Aucun partage entre appareils. Aucun profil distant chargé. Consentement temporaire, révocable. Les signalements locaux ne sont pas transmis.';body.append(p);const label=doc.createElement('label'),c=doc.createElement('input');c.type='checkbox';c.checked=state.consent;c.disabled=!state.available;label.append(c,doc.createTextNode('Activer le prototype de rencontres'));body.append(label);c.onchange=()=>{api.allow(state.epoch,c.checked);render();};}render();return {reset(){d.open=false;render();}};}
root.TodayD06Private=Object.freeze({session,mount});
})(typeof window==='undefined'?globalThis:window);
