import {readFileSync,writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const [source,target]=process.argv.slice(2);let html=readFileSync(source,'utf8');
if(createHash('sha256').update(html).digest('hex')!=='6e2f41e1bf2657b830013b34d3d2470804f830ba608516e06c104dcc88016408')throw Error('V68.3 source mismatch');
function patch(a,b){if(!html.includes(a))throw Error('Missing anchor '+a);html=html.replace(a,b);}
const code=readFileSync(new URL('./travel-resume-v684.mjs',import.meta.url),'utf8').replace(/^export /gm,'');
patch('function mountTravelLab682(doc,host){',code+'\nfunction mountTravelLab682(doc,host){');html=html.replaceAll('V68.3','V68.4');
patch('return {activate,reset,save(value){','return {activate,reset,async verify(){const h=session,g=epoch,r=revision;if(!h)throw Error("Carnet indisponible");const row=await h.read();if(g!==epoch||row.revision!==r||revision!==r)throw Error("Carnet modifié");},save(value){');
patch('onChange=()=>{}}){','onChange=()=>{}}){'); // checked picker anchor
patch('function render(){list.replaceChildren();map.replaceChildren();','function render(move){list.replaceChildren();map.replaceChildren();');
patch('[codes[i-1],codes[i]]=[codes[i],codes[i-1]];render();','[codes[i-1],codes[i]]=[codes[i],codes[i-1]];render({from:i,to:i-1});');
patch("button('Supprimer',()=>{codes.splice(i,1);render();})","button('↓',()=>{if(i+1<codes.length){[codes[i+1],codes[i]]=[codes[i],codes[i+1]];render({from:i,to:i+1});}}),button('Supprimer',()=>{codes.splice(i,1);render();})");
patch("'Aucune étape';onChange();}","'Aucune étape';onChange(move);}");
patch('onChange:clear});','onChange:move=>{if(!move||!current){clear();return;}try{const old=current.selection.steps.map(s=>s.code),slots=[...dates.querySelectorAll(\'fieldset\')].map(g=>[...g.querySelectorAll(\'input\')].map(e=>e.value)),hadPlan=previous.length===old.length,savedExcluded=[...excluded];const r=reorderSlots(old,slots,hadPlan?previous:old.map(()=>null),move.from,move.to);q(\'filters\').dispatchEvent(new doc.defaultView.Event(\'submit\',{cancelable:true}));if(!current)throw Error(\'Corridor invalide\');r.dates.flat().forEach((d,i)=>dates.querySelectorAll(\'input\')[i].value=d);excluded=savedExcluded;if(hadPlan){previous=r.choices;run(false,true);}}catch(e){clear();status(e.message);}}});');
patch("card.className='trip-card';paragraph(card,","card.className='trip-card';const heading=doc.createElement('h3');heading.textContent='Jour · '+localActivityDay(s.choice.event);card.append(heading);paragraph(card,");
patch('return api;\n}',`const view=doc.querySelector('#historical');const guard=resumeGuard({hide(){view.hidden=true;view.inert=true;},show(){view.hidden=false;view.inert=false;},async verify(){const h=handle,g=identity,r=revision;if(!h)throw Error('Session indisponible');const row=await h.read();await library.verify();if(g!==identity||revision!==r||row.revision!==r)throw Error('Session modifiée');},clear(){api.reset();doc.querySelector('#opened').textContent='';status('Session à revérifier · reconnectez-vous');}});
 const visibility=()=>{if(doc.hidden)guard.suspend();else guard.resume();};doc.addEventListener('visibilitychange',visibility);
 doc.defaultView.addEventListener('pageshow',e=>{if(e.persisted)guard.resume();});doc.defaultView.addEventListener('pagehide',e=>{if(e.persisted)guard.suspend();else{guard.dispose();api.dispose();doc.removeEventListener('visibilitychange',visibility);}});
 return api;\n}`);
patch("window.addEventListener('pagehide',()=>lab.dispose(),{once:true});",'');
patch('</style>','.trip-card h3{margin:0 0 6px;font-size:15px;color:#d59970}#picker ol button{min-width:44px}</style>');writeFileSync(target,html);
