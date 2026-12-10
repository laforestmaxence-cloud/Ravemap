// V79.2–V79.3: offline connectors; validated page chain -> existing V770 review.
import registry from './ravemap-v791-provider-registry.js';
import {reviewProviderBatch770} from './catalog-provider-batch-v770.mjs';
import {createHash} from 'node:crypto';
const nowDefault='2026-12-10T00:00:00.000Z';
const canonical=v=>v!==null&&typeof v==='object'?Array.isArray(v)?v.map(canonical):Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const hash=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
const cursor=x=>typeof x==='string'&&/^fixture-page-[1-9][0-9]{0,2}$/.test(x);
export function createDisabledConnector(provider){
 if(!registry.candidate(provider))throw Error('Unknown provider');
 return Object.freeze({provider,...registry.disabled(),readFixturePages(pages){
  if(!Array.isArray(pages)||!pages.length||pages.length>10)throw Error('Invalid fixture pages');
  const records=[],seen=new Set();let expected=null;
  for(const [i,page] of pages.entries()){
   if(!page||page.fixture!==true||page.provider!==provider||page.cursor!==expected||page.cursor!==null&&!cursor(page.cursor)||seen.has(page.cursor)||!Array.isArray(page.records)||page.records.length>100)throw Error('Invalid fixture page chain');
   seen.add(page.cursor);
   if(page.next!==null&&!cursor(page.next)||i<pages.length-1&&page.next===null||i===pages.length-1&&page.next!==null)throw Error('Incomplete fixture page chain');
   for(const record of page.records){if(!record||record.fixture!==true||record.input?.fixture!==true)throw Error('Non-fixture record');records.push(record);if(records.length>100)throw Error('Fixture limit exceeded');}
   expected=page.next;
  }
  return records;
 }});
}
export function stageFixtureImport(sources,{now=nowDefault}={}){
 if(!Array.isArray(sources)||!sources.length||sources.length>2||new Set(sources.map(x=>x?.provider)).size!==sources.length||!Number.isFinite(Date.parse(now)))throw Error('Invalid fixture import');
 const batch=[],blocked=[],counts={};let records=0;
 for(const {provider,pages} of sources){
  const local=createDisabledConnector(provider).readFixturePages(pages);counts[provider]=local.length;
  for(const record of local){
   const index=records++;if(records>100)throw Error('Import limit exceeded');
   const e=registry.evidence(provider,record.evidence,now);
   if(!e.fixtureEvidenceComplete){blocked.push({index,provider,issues:e.issues});continue;}
   // Envelope attribution cannot establish actual rights. Preserve it for review only.
   batch.push({provider,input:record.input});
  }
 }
 const reviewed=reviewProviderBatch770(batch,{now});
 const report={scope:'fixture-only',records,counts,evidenceBlocked:blocked.length,reviewRows:reviewed.review.length,drafts:reviewed.drafts.length,replays:reviewed.replayedIdentities,conflicts:reviewed.conflictingIdentities,blocked,reviewReasons:reviewed.review.map(x=>x.reason),draftIds:reviewed.drafts.map(d=>d.id),...registry.disabled()};
 const evidenceRefs=sources.flatMap(({provider,pages})=>pages.flatMap(p=>p.records.map(r=>({provider,sourceRef:r.evidence?.sourceRef??null,creator:r.evidence?.creator??null,updatedAt:r.evidence?.updatedAt??null,license:r.evidence?.license??null}))));
 return {report:{...report,fingerprint:hash({report,evidenceRefs,sources})},drafts:reviewed.drafts.map(d=>({...d,providerAdmission:false})),diagnostic:reviewed.diagnostic,evidenceRefs};
}
export function demoFixtureSources(){
 const ev=(uid,tid,title)=>({fixture:true,kind:'event',record:{uid,originAgenda:{uid:456},state:2,status:1,timezone:'Europe/Paris',rights:{license:{id:'etalab-2.0'},licensor:{name:'Fixture'},publisher:{agendaUid:456}},timings:[{id:tid,begin:'2026-12-12T10:00:00+01:00',end:'2026-12-12T12:00:00+01:00'}]},displayFixture:{title,city:'Lille',address:'Lieu fictif de démonstration',latitude:50.6292,longitude:3.0573}});
 const wrap=(input,id,changes={})=>({fixture:true,input,evidence:{fixture:true,license:'etalab-2.0',creator:'Fixture V79',sourceRef:'fixture:'+id,updatedAt:nowDefault,...changes}});
 const page=(provider,cursor,next,records)=>({fixture:true,provider,cursor,next,records});
 const period=(id,start,end)=>({fixture:true,record:{uuid:id,takesPlaceAt:[{startDate:start,endDate:end}]}});
 const a=wrap(ev(101,'ABC123','Concert pilote V79'),'oa-101'),b=wrap(ev(102,'ABC124','Atelier pilote V79'),'oa-102');
 return [{provider:'openagenda',pages:[
  page('openagenda',null,'fixture-page-2',[a,b,wrap(ev(103,'ABC125','Licence manquante'),'oa-103',{license:null})]),
  page('openagenda','fixture-page-2',null,[structuredClone(a),wrap(ev(102,'ABC124','Contradiction pilote'),'oa-102'),wrap(ev(104,'ABC126',''),'oa-104')])
 ]},{provider:'datatourisme',pages:[page('datatourisme',null,null,[wrap(period('12345678-1234-1234-1234-123456789abc','2026-12-12','2026-12-13'),'dt-1'),wrap(period('12345678-1234-1234-1234-123456789abd','2026-02-30','2026-12-13'),'dt-2')])]}];
}
