import {createHash} from 'node:crypto';
import {readRegistry} from './catalog-export-v702.mjs';
const hash=s=>createHash('sha256').update(s,'utf8').digest('hex');
const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
export function pack(snapshot,now=Date.now()){
 const {version,jsonl,observations,states}=snapshot;
 if(!hex(version)||typeof jsonl!=='string'||Buffer.byteLength(jsonl)>64*1024*1024||![observations,states].every(n=>Number.isSafeInteger(n)&&n>=0)||observations>100000||states>observations)throw Error('Invalid snapshot');
 const manifest={schema:1,version,observations,states,bytes:Buffer.byteLength(jsonl),sha256:hash(jsonl)};
 verify({manifest,jsonl},now);return {manifest,jsonl};
}
export function verify({manifest:m,jsonl},now=Date.now()){
 if(!m||m.schema!==1||!hex(m.version)||!hex(m.sha256)||typeof jsonl!=='string'||Buffer.byteLength(jsonl)>64*1024*1024||m.bytes!==Buffer.byteLength(jsonl)||m.sha256!==hash(jsonl)||![m.observations,m.states].every(n=>Number.isSafeInteger(n)&&n>=0)||m.observations>100000||m.states>m.observations)throw Error('Invalid manifest');
 const lines=jsonl===''?[]:jsonl.endsWith('\n')?jsonl.slice(0,-1).split('\n'):null;if(!lines||lines.length!==m.observations+m.states)throw Error('Incomplete snapshot');
 let observations=0,states=0;for(const line of lines){const row=JSON.parse(line);if(row.kind==='observation')observations++;else if(row.kind==='state')states++;else throw Error('Unknown kind');}
 if(observations!==m.observations||states!==m.states)throw Error('Count mismatch');
 return lines.length?readRegistry(jsonl,{now}):{audit:globalThis.TodayCatalogQuality700.analyze([],{now}),provenance:[]};
}
