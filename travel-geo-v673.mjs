import {createHash} from 'node:crypto';
import {prepareCommunes} from './travel-geo-v672.mjs';
// Verify the exact normalized export bytes before parsing, not just metadata.
export function verifiedJSON(bytes,meta){
 if(!Buffer.isBuffer(bytes)||!meta||! /^[a-f0-9]{64}$/.test(meta.sha256??'')||createHash('sha256').update(bytes).digest('hex')!==meta.sha256)throw Error('Source digest mismatch');
 return JSON.parse(bytes.toString('utf8'));
}
function uniquePositions(rows){const counts=new Map();for(const p of rows)counts.set(p?.code,(counts.get(p?.code)||0)+1);return rows.filter(p=>p&&counts.get(p.code)===1);}
// Delegate polygon topology to a spatial engine; boundary and overlapping matches fail closed.
export function joinZones(positions,zones,locate){
 if(!Array.isArray(positions)||!Array.isArray(zones)||typeof locate!=='function')throw Error('Invalid spatial inputs');
 return uniquePositions(positions).flatMap(p=>{
  if(!Number.isFinite(p.latitude)||!Number.isFinite(p.longitude)||Math.abs(p.latitude)>90||Math.abs(p.longitude)>180) return [];
  const matches=locate([p.longitude,p.latitude],zones);
  if(!Array.isArray(matches)||matches.length!==1||matches[0].relation!=='interior'||!zones.includes(matches[0].feature))return [];
  return [{...p,timezone:matches[0].feature.properties?.tzid,zoneMatches:1}];
 });
}
export function importCommunes(exports,manifest,locate){
 const reference=verifiedJSON(exports.reference,manifest.reference),positions=verifiedJSON(exports.positions,manifest.positions),zones=verifiedJSON(exports.zones,manifest.zones);
 if(!Array.isArray(reference)||!Array.isArray(positions)||zones?.type!=='FeatureCollection'||!Array.isArray(zones.features))throw Error('Invalid normalized exports');
 const joined=joinZones(positions,zones.features,locate);
 const result=prepareCommunes(reference,joined,manifest);
 return {...result,excluded:positions.length-result.rows.length};
}
