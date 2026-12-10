// Local preparation only: normalized synthetic display drafts, never provider admission.
import {reviewOpenAgenda711, reviewDataTourisme711} from './design-system/provider-review-v711.mjs';
const clean=(x,max)=>typeof x==='string'&&x.length<=max&&x.trim()?x.trim():null;
const blocked=(reason,reviewRows=[])=>({mode:'fixture-draft-only',drafts:[],reason,reviewRows,publicationAllowed:false,photoRights:false,providerSignature:false});
export function prepareProviderDrafts770(provider,input){
 if(input?.fixture!==true)return blocked('FIXTURE_REQUIRED');
 if(provider==='datatourisme'){
  const review=reviewDataTourisme711(input);
  return blocked(review.reason,review.rows);
 }
 if(provider!=='openagenda')return blocked('UNSUPPORTED_PROVIDER');
 const review=reviewOpenAgenda711(input);
 if(review.reason!=='DOCUMENTED_SHAPE_ONLY')return blocked(review.reason,review.rows);
 // The fields below are an explicit synthetic display projection; not a certified raw API mapping.
 const meta=input.displayFixture;
 const title=clean(meta?.title,240),city=clean(meta?.city,160);
 if(!title||!city)return blocked('DISPLAY_METADATA_REQUIRED',review.rows);
 const lat=meta.latitude,lon=meta.longitude;
 const valid=Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180&&(lat!==0||lon!==0);
 const drafts=review.rows.map(r=>({
  source:'openagenda',sourceIdentity:{originAgenda:r.originAgenda,eventUid:r.eventUid,timingId:r.timingId},
  title:'[FICTIF] '+title,start_at:r.start,end_at:r.end,
  venues:{city,address:clean(meta.address,300),timezone:r.timezone,latitude:valid?lat:null,longitude:valid?lon:null},
  synthetic:true,admission:'review-only',publicationAllowed:false,photoRights:false
 }));
 return {...blocked('DOCUMENTED_SHAPE_ONLY'),drafts};
}
