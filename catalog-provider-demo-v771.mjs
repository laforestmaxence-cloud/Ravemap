// Deterministic, network-free fixture generator; no actual supplier is contacted.
import {reviewProviderBatch770} from './catalog-provider-batch-v770.mjs';
const definitions=[
 {
  "uid": 101,
  "tid": "ABC123",
  "title": "Concert acoustique pilote — Lille",
  "city": "Lille",
  "address": "Lieu fictif de démonstration",
  "latitude": 50.6292,
  "longitude": 3.0573,
  "day": "2026-12-12",
  "category": "music"
 },
 {
  "uid": 102,
  "tid": "ABC124",
  "title": "Atelier pilote — Arras",
  "city": "Arras",
  "address": "Lieu fictif de démonstration",
  "latitude": 50.291,
  "longitude": 2.777,
  "day": "2026-12-13",
  "category": "workshop"
 },
 {
  "uid": 103,
  "tid": "ABC125",
  "title": "Rencontre pilote — Seclin",
  "city": "Seclin",
  "address": null,
  "latitude": null,
  "longitude": null,
  "day": "2026-12-14",
  "category": "other"
 }
];
export function generateProviderDemo771(){
 const toInput=f=>({provider:'openagenda',input:{fixture:true,kind:'event',record:{uid:f.uid,originAgenda:{uid:456},state:2,status:1,timezone:'Europe/Paris',rights:{license:{id:'etalab-2.0'},licensor:{name:'Fixture'},publisher:{agendaUid:456}},timings:[{id:f.tid,begin:f.day+'T10:00:00+01:00',end:f.day+'T12:00:00+01:00'}]},displayFixture:{title:f.title,city:f.city,address:f.address,latitude:f.latitude,longitude:f.longitude}}});
 const batch=definitions.map(toInput);
 batch.push(toInput(definitions[0]));
 batch.push(toInput({...definitions[0],uid:104,tid:'ABC126'}),toInput({...definitions[0],uid:104,tid:'ABC126',title:'Contradiction fictive'}));
 batch.push({provider:'datatourisme',input:{fixture:true,record:{uuid:'12345678-1234-1234-1234-123456789abc',takesPlaceAt:[{startDate:'2026-12-12',endDate:'2026-12-13'}]}}});
 const review=reviewProviderBatch770(batch,{now:'2026-12-10T00:00:00Z'});
 const categories=new Map(definitions.map(x=>[String(x.uid),x.category]));
 return {schema:1,mode:review.mode,publicationAllowed:review.publicationAllowed,providerAdmission:review.providerAdmission,photoRights:review.photoRights,reviewCount:review.review.length,conflictingIdentities:review.conflictingIdentities,replayedIdentities:review.replayedIdentities,events:review.drafts.map(d=>({...d,category_id:categories.get(d.sourceIdentity.eventUid),description:'Brouillon fictif normalisé. Aucun organisateur, aucune réservation réelle.'}))};
}
