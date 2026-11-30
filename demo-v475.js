/* V47.5: isolated in-memory test adapter; no network client */
(function(g){
'use strict';
const clone=x=>JSON.parse(JSON.stringify(x));
const uid='demo-user',user={id:uid,email:'demo@example.invalid'},now=Date.now();
const date=h=>new Date(now+h*3600000).toISOString();
const specs=[['Festival reggae indépendant','festival'],['Festival de Noël','festival'],['Atelier de poterie','workshop'],['Randonnée en forêt','nature'],['Concert jazz','music'],['Festival de cinéma','culture'],['Marché artisanal','market'],['Exposition','art'],['Soirée techno','party'],['Yoga','wellness'],['Repas collectif','food'],['Balade patrimoine','heritage'],['Sortie famille','family'],['Rencontre associative','associative'],['Course sportive','sport'],['Autre activité','other'],['Atelier en ligne','online']];
const events=specs.map(([title,category_id],i)=>({id:'demo-'+i,title:'[TEST] '+title,category_id,description:i===1?'Animations de Noël et marché.':'Sortie fictive de démonstration.',start_at:date(2+i*3),end_at:date(6+i*3),price_min:i%3===0?0:8,price_max:i%3===0?0:12,currency_code:'EUR',publication_status:'published',visibility:'public',event_status:'scheduled',setting:'outdoor',attribute_provenance:category_id==='online'?{online_v407:{mode:'online'}}:{},venues:{name:'Lieu fictif',city:'Paris',address:'Adresse de test',latitude:category_id==='online'?null:48.82+i*.004,longitude:category_id==='online'?null:2.30+i*.005,country_code:'FR',timezone:'Europe/Paris'}}));
const tables={events,ravemap_v275_periods:[],ravemap_profiles:[{user_id:uid,pseudo:'Explorateur test',interests:['music','nature'],outing_style:null}],ravemap_user_favorites:[{user_id:uid,event_key:'demo-0'}],ravemap_community_profiles:[{user_id:uid,alias:'Explorateur test',enabled:true,interests:['music','nature'],terms_version:'32.5'},{user_id:'demo-peer',alias:'Profil fictif',enabled:true,interests:['music','nature'],terms_version:'32.5'}],ravemap_event_proposals:[],ravemap_exploration_log:[{user_id:uid,event_id:'demo-3'}],ravemap_community_reports:[]};
let session=null,seq=0;const listeners=[],blocks=new Set(),groups=[{id:'demo-group',title:'[TEST] Sortie collective',available:true,closed:false,count:1,capacity:6,mine:false,owner_alias:'Profil fictif',status:null,members:[]}];
const ok=data=>({data:clone(data),error:null,status:200}),fail=message=>({data:null,error:{message},status:400});
class Query{
 constructor(name){this.name=name;this.filters=[];this.op='read';this.one=false;this.max=Infinity;this.offset=0;}
 select(){return this} eq(k,v){this.filters.push(x=>x[k]===v);return this} neq(k,v){this.filters.push(x=>x[k]!==v);return this} gte(k,v){this.filters.push(x=>x[k]>=v);return this} or(){return this} order(){return this} limit(n){this.max=n;return this} range(a,b){this.offset=a;this.max=b-a+1;return this} abortSignal(){return this} maybeSingle(){this.one=true;return this} single(){this.one=true;return this} insert(v){this.op='insert';this.value=v;return this} upsert(v){this.op='upsert';this.value=v;return this} update(v){this.op='update';this.value=v;return this} delete(){this.op='delete';return this}
 run(){const t=tables[this.name];if(!t)return fail('Table non simulée');const match=x=>this.filters.every(f=>f(x));let rows=t.filter(match);
 if(this.name==='ravemap_community_profiles'&&this.op==='read')rows=rows.filter(x=>!blocks.has(x.user_id));
 if(this.op!=='read'&&!session)return fail('Compte de test requis');
 if(this.op==='insert'){const row={id:'demo-row-'+(++seq),user_id:uid,owner:uid,status:'draft',created_at:date(0),...this.value};t.push(row);rows=[row]}
 if(this.op==='upsert'){const row=t.find(x=>x.user_id===this.value.user_id);if(row){Object.assign(row,this.value);rows=[row]}else{t.push(this.value);rows=[this.value]}}
 if(this.op==='update')rows.forEach(x=>Object.assign(x,this.value));
 if(this.op==='delete'){for(let i=t.length-1;i>=0;i--)if(match(t[i]))t.splice(i,1);}
 rows=rows.slice(this.offset,this.offset+this.max);return ok(this.one?rows[0]||null:rows)}
 then(resolve,reject){return Promise.resolve().then(()=>this.run()).then(resolve,reject)}
}
function sign(inward){session=inward?{user}:null;for(const cb of listeners)cb(inward?'SIGNED_IN':'SIGNED_OUT',session);return ok({session});}
const db={from:n=>new Query(n),auth:{onAuthStateChange(cb){listeners.push(cb);setTimeout(()=>cb('INITIAL_SESSION',session),0);return {data:{subscription:{unsubscribe(){}}}}},getSession:async()=>ok({session}),signInWithPassword:async()=>sign(true),signUp:async()=>sign(true),signOut:async()=>sign(false)},functions:{invoke:async()=>fail('Action administrative non simulée')},rpc:async(n,p={})=>{
 if(n==='is_ravemap_admin')return ok(false);
 if(n==='ravemap_v290_search'){const q=String(p.search_query||'').toLowerCase();return ok(events.filter(e=>(e.title+' '+e.description+' '+e.category_id).toLowerCase().includes(q.replace(/s$/,''))))}
 if(!session)return fail('Compte de test requis');
 if(n==='ravemap_v301_blocks')return ok([...blocks]);
 if(n==='ravemap_v301_block'){p.remove_block?blocks.delete(p.target_id):blocks.add(p.target_id);return ok(true)}
 if(n==='ravemap_v302_groups')return ok(groups);
 if(n==='ravemap_v302_action'){const x=groups.find(g=>g.id===p.g);if(p.action==='create'){groups.push({id:'demo-group-'+(++seq),title:'[TEST] Nouveau groupe',available:true,closed:false,count:1,capacity:p.cap,mine:true,members:[]});return ok(true)}if(!x)return fail('Groupe absent');if(p.action==='request')x.status='pending';else if(p.action==='leave')x.status=null;else if(p.action==='close')x.closed=true;else return fail('Action non simulée');return ok(true)}
 if(n==='ravemap_v310_proposal_action'){const x=tables.ravemap_event_proposals.find(e=>e.id===p.pid);if(!x||p.decision!=='submit')return fail('Action non simulée');x.status='pending';return ok(true)}
 if(n==='ravemap_v311_progress'){const entries=tables.ravemap_exploration_log.map(x=>events.find(e=>e.id===x.event_id)).filter(Boolean).map(e=>({event_id:e.id,title:e.title,category_id:e.category_id}));const count=ids=>entries.filter(e=>ids.includes(e.category_id)).length;return ok({entries,visits:entries.length,categories:new Set(entries.map(e=>e.category_id)).size,nature:count(['nature']),creative:count(['art','workshop']),music:count(['music','party']),culture:count(['culture','heritage']),favorites:tables.ravemap_user_favorites.length,portrait:tables.ravemap_profiles[0].outing_style?1:0,proposals:0})}
 if(n==='ravemap_v325_report_content')return ok(true);
 return fail('RPC non simulée');
}};
g.RaveMapDemo475=Object.freeze({db,signIn:()=>sign(true),signOut:()=>sign(false),events:()=>clone(events)});
})(typeof window!=='undefined'?window:globalThis);
