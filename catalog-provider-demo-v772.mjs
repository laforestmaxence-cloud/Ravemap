// Synthetic enrichment of the V771 provider catalogue. No real network, rights or publication.
import {generateProviderDemo771} from './catalog-provider-demo-v771.mjs';
import {reviewProviderBatch770} from './catalog-provider-batch-v770.mjs';
const definitions=[
 {
  "uid": 105,
  "tid": "ABC127",
  "title": "Marché artisanal pilote — Arras",
  "city": "Arras",
  "latitude": 50.291,
  "longitude": 2.777,
  "category": "market",
  "start": "2026-12-15T08:00:00",
  "end": "2026-12-15T11:00:00",
  "price_min": 0,
  "price_max": 0,
  "accessibility": "oui",
  "pets": "oui",
  "setting": "outdoor"
 },
 {
  "uid": 106,
  "tid": "ABC128",
  "title": "Exposition peinture pilote — Lille",
  "city": "Lille",
  "latitude": 50.6292,
  "longitude": 3.0573,
  "category": "art",
  "start": "2026-12-15T14:00:00",
  "end": "2026-12-15T17:00:00",
  "price_min": 5,
  "price_max": 8,
  "accessibility": "oui",
  "pets": "non",
  "setting": "indoor"
 },
 {
  "uid": 107,
  "tid": "ABC129",
  "title": "Randonnée pilote — Seclin",
  "city": "Seclin",
  "latitude": 50.548,
  "longitude": 3.03,
  "category": "nature",
  "start": "2026-12-16T07:00:00",
  "end": "2026-12-16T12:00:00",
  "price_min": 0,
  "price_max": 0,
  "accessibility": "à confirmer",
  "pets": "oui",
  "setting": "outdoor"
 },
 {
  "uid": 108,
  "tid": "ABC130",
  "title": "Spectacle théâtre pilote — Paris",
  "city": "Paris",
  "latitude": 48.8566,
  "longitude": 2.3522,
  "category": "culture",
  "start": "2026-12-16T20:00:00",
  "end": "2026-12-16T22:00:00",
  "price_min": 15,
  "price_max": 25,
  "accessibility": "oui",
  "pets": "non",
  "setting": "indoor"
 },
 {
  "uid": 109,
  "tid": "ABC131",
  "title": "Atelier yoga pilote — Lyon",
  "city": "Lyon",
  "latitude": 45.764,
  "longitude": 4.8357,
  "category": "wellness",
  "start": "2026-12-17T06:00:00",
  "end": "2026-12-17T07:00:00",
  "price_min": null,
  "price_max": null,
  "accessibility": "à confirmer",
  "pets": "non",
  "setting": "indoor"
 },
 {
  "uid": 110,
  "tid": "ABC132",
  "title": "Animation jeux pilote — Bordeaux",
  "city": "Bordeaux",
  "latitude": 44.8378,
  "longitude": -0.5792,
  "category": "family",
  "start": "2026-12-17T15:00:00",
  "end": "2026-12-17T18:00:00",
  "price_min": 0,
  "price_max": 0,
  "accessibility": "oui",
  "pets": "à confirmer",
  "setting": "indoor"
 },
 {
  "uid": 111,
  "tid": "ABC133",
  "title": "Course sportive pilote — Lille",
  "city": "Lille",
  "latitude": 50.6292,
  "longitude": 3.0573,
  "category": "sport",
  "start": "2026-12-18T09:00:00",
  "end": "2026-12-18T13:00:00",
  "price_min": 12,
  "price_max": 12,
  "accessibility": "non",
  "pets": "à confirmer",
  "setting": "outdoor"
 },
 {
  "uid": 112,
  "tid": "ABC134",
  "title": "Rencontres cuisine pilote — Arras",
  "city": "Arras",
  "latitude": 50.291,
  "longitude": 2.777,
  "category": "food",
  "start": "2026-12-18T18:00:00",
  "end": "2026-12-20T12:00:00",
  "price_min": 10,
  "price_max": 20,
  "accessibility": "oui",
  "pets": "oui",
  "setting": "mixed"
 },
 {
  "uid": 113,
  "tid": "ABC135",
  "title": "Visite patrimoine pilote — Seclin",
  "city": "Seclin",
  "latitude": null,
  "longitude": null,
  "category": "heritage",
  "start": "2026-12-19T10:00:00",
  "end": "2026-12-19T12:00:00",
  "price_min": null,
  "price_max": null,
  "accessibility": "à confirmer",
  "pets": "à confirmer",
  "setting": null
 }
];
const baseMeta=[
 {
  "uid": 101,
  "price_min": 8,
  "price_max": 15,
  "accessibility": "oui",
  "pets": "non",
  "setting": "indoor"
 },
 {
  "uid": 102,
  "price_min": 0,
  "price_max": 0,
  "accessibility": "oui",
  "pets": "oui",
  "setting": "mixed"
 },
 {
  "uid": 103,
  "price_min": null,
  "price_max": null,
  "accessibility": "à confirmer",
  "pets": "à confirmer",
  "setting": null
 }
];
function practical(d,m){
 return {...d,price_min:m.price_min,price_max:m.price_max,currency_code:'EUR',setting:m.setting,venues:{...d.venues,country_code:'FR'},fixturePractical:{accessibility:m.accessibility,pets:m.pets},fixtureMetadata772:true};
}
export function generateProviderDemo772(){
 const base=generateProviderDemo771();
 const batch=definitions.map(f=>({provider:'openagenda',input:{fixture:true,kind:'event',record:{uid:f.uid,originAgenda:{uid:456},state:2,status:1,timezone:'Europe/Paris',rights:{license:{id:'etalab-2.0'},licensor:{name:'Fixture'},publisher:{agendaUid:456}},timings:[{id:f.tid,begin:f.start+'+01:00',end:f.end+'+01:00'}]},displayFixture:{title:f.title,city:f.city,address:f.latitude===null?null:'Lieu fictif de démonstration',latitude:f.latitude,longitude:f.longitude}}}));
 const review=reviewProviderBatch770(batch,{now:'2026-12-10T00:00:00Z'});
 if(review.review.length||review.drafts.length!==definitions.length)throw Error('Invalid synthetic enrichment');
 const byUid=new Map([...baseMeta,...definitions].map(f=>[String(f.uid),f]));
 const added=review.drafts.map(d=>({...d,category_id:byUid.get(d.sourceIdentity.eventUid).category,description:'Brouillon fictif normalisé. Aucun organisateur, aucune réservation réelle.'}));
 return {...base,events:[...base.events,...added].map(d=>practical(d,byUid.get(d.sourceIdentity.eventUid)))};
}
