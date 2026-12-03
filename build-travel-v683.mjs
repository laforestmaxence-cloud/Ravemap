import {readFileSync,writeFileSync} from 'node:fs';
const [source,target]=process.argv.slice(2);
let html=readFileSync(source,'utf8');
if(!html.includes('mountTravelLab682')||!html.includes('V68.2'))throw Error('V68.2 required');
function replace(old,next){if(!html.includes(old))throw Error('Missing anchor: '+old);html=html.replace(old,next);}
const code=readFileSync(new URL('./travel-session-v683.mjs',import.meta.url),'utf8').replace(/^export /gm,'');
replace('function tripStore(db){',code+'\nfunction legacyTripStore682(db){');
html=html.replaceAll('tripStore(','guardedTripStore(').replaceAll('V68.2','V68.3');
replace("if(g===identity)status('Voyages du compte effacés", "bus?.publish(owner);if(g===identity)status('Voyages du compte effacés");
replace(' connect();\n return {reset(){library.reset();',' const bus=doc.defaultView.BroadcastChannel?tripRevocationBus(doc.defaultView.BroadcastChannel,()=>account,()=>{api.reset();status(\'Voyages effacés dans un autre onglet · reconnectez-vous\');}):null;\n connect();\n const api={reset(){library.reset();');
replace('library.activate(account);}};\n}', 'library.activate(account);},dispose(){this.reset();bus?.close();}};\n return api;\n}');
replace('let account=\'demo-A\';document.querySelector',"window.addEventListener('pagehide',()=>lab.dispose(),{once:true});let account='demo-A';document.querySelector");
writeFileSync(target,html);
