import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {verifiedJSON,importCommunes} from './travel-geo-v673.mjs';
import {spatialIndex} from './travel-spatial-v674.mjs';
export function validatedIndex(features){
 
 const result=spawnSync('python3',[fileURLToPath(new URL('./travel-topology-v675.py',import.meta.url))],{input:JSON.stringify(features),encoding:'utf8',timeout:120000,maxBuffer:1048576});
 if(result.error||result.status!==0)throw Error('Topology validation failed: '+(result.stderr||result.error?.message||'unknown'));
 if(JSON.parse(result.stdout).validated!==features.length)throw Error('Incomplete validation');
 return spatialIndex(features);
}
export function importValidatedCommunes(exports,manifest){
 const zones=verifiedJSON(exports.zones,manifest.zones);
 if(zones?.type!=='FeatureCollection'||!Array.isArray(zones.features))throw Error('Invalid collection');
 // Validate even when no commune is eligible. Return original feature identity to the V673 join.
 const index=validatedIndex(zones.features);
 const ids=new Map(zones.features.map((f,i)=>[f,i]));
 return importCommunes(exports,manifest,(point,features)=>index.locate(point).map(m=>({...m,feature:features[ids.get(m.feature)]})));
}
