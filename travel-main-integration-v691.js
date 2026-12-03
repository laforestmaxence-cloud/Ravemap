(function(root){
'use strict';
function install(){
 if(root.__todayTravelV691)return root.__todayTravelV691;
 const nav=document.querySelector('nav[aria-label="Navigation principale"]');
 const navMap=document.getElementById('navMap');
 if(!nav||!navMap||!root.TodayTravelUI||!root.TodayTravelBridge)throw Error('Dépendances du panneau Travel indisponibles');
 const button=document.createElement('button');button.type='button';button.id='navTravel';button.setAttribute('aria-label','Organiser un voyage');button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-pressed','false');button.innerHTML='<span aria-hidden="true">✦</span>Voyage';
 nav.insertBefore(button,document.getElementById('navFavorites')||null);
 const dialog=document.createElement('dialog');dialog.id='travelSheet';dialog.className='tasteSheet';dialog.setAttribute('aria-labelledby','travelTitle');
 dialog.innerHTML='<div class="tasteHead"><span class="tasteKicker">TODAY · VOYAGE</span><h2 id="travelTitle">Organiser mon voyage</h2><p>Le même catalogue public, les mêmes envies et le même moteur de planification que Today.</p><button type="button" class="detailClose" id="travelClose" aria-label="Fermer">✕</button></div><div class="accountBody"><p id="travelPrivacy" role="status">Aucune donnée de voyage n’est enregistrée par ce panneau.</p><div id="travelPanel"></div></div>';
 document.body.append(dialog);
 const panel=dialog.querySelector('#travelPanel');
 let bridge=null;const active=()=>!bridge||bridge.lease()();
 const rows=()=>Array.isArray(events)?events.filter(e=>catalogEvent488(e)&&!e.period_start&&!e.period_end&&e.event_status==='scheduled'&&e.venues):[];
 const options=pool=>({now:new Date(),allowed:e=>pool.includes(e),coordinates:e=>{const p=coordinates(e);return Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)?p:null;},categories:e=>[categoryId(e)],text:e=>[e.title,e.description,e.venues?.city].filter(Boolean).join(' '),unknownTime:e=>!Number.isFinite(Date.parse(e.start_at)),distanceKm:(a,b)=>{const r=Math.PI/180,dLat=(b[0]-a[0])*r,dLng=(b[1]-a[1])*r,h=Math.sin(dLat/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dLng/2)**2;return 6371.0088*2*Math.asin(Math.sqrt(Math.min(1,h)));}});
 const plan=(stages,mystery,budget)=>{if(!active())return {reason:'session_changed',stages:[]};const pool=rows(),opts=options(pool);return budget===null?root.TodayTravelV2[mystery?'mystery':'plan'](pool,stages,opts):root.TodayTripBudget.plan(pool,stages,opts,budget);};
 const api={plan,destinations(query){if(!active())return {reason:'session_changed',destinations:[]};const pool=rows();return root.TodayDestinations.destinations(pool,query,options(pool));},valid(event,stage,stages,budget,index,mystery){if(!active())return false;const result=plan(stages,mystery,budget);return !result.reason&&result.stages[index]?.choice?.event===event;},open(event){if(!active()||!rows().includes(event))return;dialog.close();button.setAttribute('aria-pressed','false');showView('map');const point=coordinates(event);if(point){map.invalidateSize();map.setView(point,14);}showMapPreview(event);}};
 bridge=root.TodayTravelBridge.attach({target:root,ui:root.TodayTravelUI,doc:document,parent:panel,api});
 const details=panel.querySelector('details');if(details){details.open=true;const summary=details.querySelector('summary');if(summary)summary.textContent='Programme de voyage';}
 button.addEventListener('click',()=>{showView('map');dialog.showModal();button.setAttribute('aria-pressed','true');});
 dialog.querySelector('#travelClose').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>button.setAttribute('aria-pressed','false'));
 const clear=()=>{if(dialog.open)dialog.close();button.setAttribute('aria-pressed','false');dialog.querySelector('#travelPrivacy').textContent='Session modifiée : le panneau a été réinitialisé. Aucune donnée privée n’a été conservée ici.';};
 root.addEventListener('today-c06-identity',clear);root.addEventListener('today-c06-erased',clear);
 const dispose=()=>{bridge.dispose();root.removeEventListener('today-c06-identity',clear);root.removeEventListener('today-c06-erased',clear);button.remove();dialog.remove();};
 root.__todayTravelV691={bridge,dialog,button,dispose};return root.__todayTravelV691;
}
try{install();}catch(error){console.error('Today Travel V69.1 non monté',error);}
})(window);
