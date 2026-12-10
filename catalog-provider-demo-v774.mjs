// V77.4: explicit, finite synthetic sessions; never infer recurrence from missing data.
import {generateProviderDemo772} from './catalog-provider-demo-v772.mjs';
import {reviewProviderBatch770} from './catalog-provider-batch-v770.mjs';
const schedules=[
 {
  "uid": "101",
  "sessions": [
   [
    "ABD101",
    "2026-12-19T14:00:00",
    "2026-12-19T16:00:00"
   ],
   [
    "ABD102",
    "2026-12-26T20:00:00",
    "2026-12-26T22:00:00"
   ]
  ]
 },
 {
  "uid": "102",
  "sessions": [
   [
    "ABD103",
    "2026-12-20T10:00:00",
    "2026-12-20T12:00:00"
   ],
   [
    "ABD104",
    "2026-12-27T15:00:00",
    "2026-12-27T17:00:00"
   ]
  ]
 },
 {
  "uid": "103",
  "sessions": [
   [
    "ABD105",
    "2026-12-21T11:00:00",
    "2026-12-21T13:00:00"
   ],
   [
    "ABD106",
    "2026-12-28T18:00:00",
    "2026-12-28T20:00:00"
   ]
  ]
 }
];
export function generateProviderDemo774(){
 const base=generateProviderDemo772();
 const added=[];
 for(const {uid,sessions} of schedules){
  const first=base.events.find(e=>e.sourceIdentity.eventUid===uid);
  if(!first)throw Error('Missing fixture series');
  const input={fixture:true,kind:'event',record:{uid,originAgenda:{uid:first.sourceIdentity.originAgenda},state:2,status:1,timezone:first.venues.timezone,rights:{license:{id:'etalab-2.0'},licensor:{name:'Fixture'},publisher:{agendaUid:first.sourceIdentity.originAgenda}},timings:sessions.map(([id,begin,end])=>({id,begin:begin+'+01:00',end:end+'+01:00'}))},displayFixture:{title:first.title.slice('[FICTIF] '.length),city:first.venues.city,address:first.venues.address,latitude:first.venues.latitude,longitude:first.venues.longitude}};
  const review=reviewProviderBatch770([{provider:'openagenda',input}],{now:'2026-12-10T00:00:00Z'});
  if(review.review.length||review.drafts.length!==sessions.length)throw Error('Invalid recurring fixture');
  for(const d of review.drafts){added.push({...first,...d,venues:{...first.venues,...d.venues}});}
 }
 const events=[...base.events,...added];
 if(new Set(events.map(e=>e.id)).size!==events.length)throw Error('Duplicate fixture identity');
 return {...base,events};
}
