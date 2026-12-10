// V797: real V793 staging verifies every national projection before accepting its demo view.
import national from './ravemap-v797-national.js';
import {stageFixtureImport} from './catalog-provider-import-v793.mjs';
export function stageNationalFixture(){
 const result=stageFixtureImport(national.fixtureSources()),projection=national.projection();
 const byIdentity=new Map(result.drafts.map(d=>[JSON.stringify([d.sourceIdentity.originAgenda,d.sourceIdentity.eventUid,d.sourceIdentity.timingId]),d]));
 if(result.report.records!==72||result.report.drafts!==72||result.report.evidenceBlocked||result.report.reviewRows||byIdentity.size!==72)throw Error('National staging mismatch');
 for(const r of projection){
 const d=byIdentity.get(r.identity);
 if(!d||d.title!==r.title||d.start_at!==r.start_at||d.end_at!==r.end_at||JSON.stringify(d.venues)!==JSON.stringify(r.venues)||!d.synthetic||d.publicationAllowed||d.providerAdmission||d.photoRights)throw Error('National projection mismatch');
 }
 return {report:result.report,state:national.initial(),draftIds:result.drafts.map(d=>d.id)};
}
