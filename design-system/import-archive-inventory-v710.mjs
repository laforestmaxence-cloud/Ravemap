// Read-only bounded inventory of one independently expected diagnostic archive.
import {lstat,opendir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {expected710} from './import-archive-manifest-v710.mjs';
import {inspectCopy710,inspectPending710} from './import-archive-reconcile-v710.mjs';
const pending=x=>/^\.pending-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x);
export async function inventory710(root,record,identity){
 const m=expected710(record,identity);if(typeof root!=='string'||!root)throw Error('Archive inventory refused');const d=resolve(root),s=await lstat(d);if(!s.isDirectory()||(s.mode&0o077)!==0)throw Error('Archive inventory refused');
 const names=[],dir=await opendir(d);let count=0,unrecognized=0;
 for await(const entry of dir){if(++count>128)throw Error('Archive inventory capacity');if(pending(entry.name))names.push(entry.name);else if(entry.name!==m.payloadHash+'.json')unrecognized++;}
 const rows=[];for(const name of names.sort())rows.push({name,...await inspectPending710(d,name,record,identity)});
 return {archive:m.archive,revision:m.revision,manifestHash:m.manifestHash,final:await inspectCopy710(d,record,identity),pending:rows,unrecognized};
}
