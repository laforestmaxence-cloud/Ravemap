import {generateKeyPairSync} from 'node:crypto';
import {dossier711,attest711} from './design-system/provider-admission-v711.mjs';
import {importFixture764} from './catalog-import-v764.mjs';
export function generateDemo765(now=Date.now()){
 const {publicKey,privateKey}=generateKeyPairSync('ed25519');
 const dossier={schema:1,provider:'synthetic',origin:'https://fixture-demo.invalid/',scope:'event',claims:Object.fromEntries(['rights','origin','identity','time','pagination','transitions','quota','retention'].map(k=>[k,{state:'fixture-verified',evidence:'a'.repeat(64)}]))};
 const policy={dossierHash:dossier711(dossier).digest,from:now-1000,until:now+1000,key:publicKey,keyId:'fixture-demo'};
 const cities=[['Lille',50.6292,3.0573],['Arras',50.291,2.777],['Seclin',50.548,3.03],['Paris',48.8566,2.3522],['Lyon',45.764,4.8357],['Bordeaux',44.8378,-0.5792]];
 const types=[['music','Concert jazz'],['festival','Festival de musique'],['party','Soirée dansante'],['culture','Spectacle de théâtre'],['art','Exposition de peinture'],['market','Marché artisanal'],['nature','Randonnée nature'],['associative','Rencontre associative'],['workshop','Atelier poterie'],['wellness','Atelier yoga'],['food','Marché gastronomique'],['sport','Course sportive'],['family','Animation enfants'],['heritage','Visite du patrimoine'],['other','Rencontre découverte']];
 const metadata=new Map(),events=[];
 for(const [i,[city,lat,lon]] of cities.entries())for(const [j,[category,title]] of types.entries()){
 const id='fixture-demo-'+i+'-'+j,start=now+(1+j%10)*86400000;
 events.push({id,title:'[FICTIF] '+title+' — '+city,description:'Événement fictif de démonstration. Aucun organisateur ni réservation réelle.',city,lat:lat+j*.002,lon:lon+j*.002,start_at:new Date(start).toISOString(),end_at:new Date(start+7200000).toISOString(),status:'scheduled'});
 metadata.set(id,{category_id:category,price_min:j%3===0?0:10,price_max:j%3===0?0:20});
 }
 const captures=[];for(let i=0;i<events.length;i+=30){const n=i/30;const bytes=Buffer.from(JSON.stringify({schema:1,cursor:n?'page-'+(n+1):null,next:i+30<events.length?'page-'+(n+2):null,total:events.length,events:events.slice(i,i+30)}));captures.push({bytes,envelope:attest711(dossier,policy,privateKey,bytes,{scope:'fixture-catalog',observed:now,now})});}
 const result=importFixture764(captures,{dossier,policy,now});
 return {schema:1,mode:'fixture-only',publicationAllowed:false,events:result.events.map(e=>({...e,...metadata.get(e.id),currency_code:'EUR',venues:{...e.venues,country_code:'FR',timezone:'Europe/Paris'}}))};
}
