import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,readdir,symlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {archive709} from '../design-system/import-archive-v709.mjs';
import {manifest710} from '../design-system/import-archive-manifest-v710.mjs';
import {inventory710} from '../design-system/import-archive-inventory-v710.mjs';
const identity={archive:'fixture-inventory',revision:1},sealed=archive709({sessions:[],pairs:[],tickets:[],attempts:[],actions:[]}),record=manifest710(sealed,identity),a='.pending-10000000-0000-4000-8000-000000000001',b='.pending-10000000-0000-4000-8000-000000000002',c='.pending-10000000-0000-4000-8000-000000000003';
async function root(t){const d=await mkdtemp(join(tmpdir(),'b05-inventory710-'));t.after(()=>rm(d,{recursive:true,force:true}));return d;}
test('V710 inventory distinguishes verified, conflicting and unknown files without writes or raw disclosure',async t=>{const d=await root(t);await writeFile(join(d,a),sealed.bytes,{mode:0o600});await writeFile(join(d,b),'PRIVATE_CORRUPTION',{mode:0o600});await symlink(join(d,a),join(d,c));await writeFile(join(d,'untrusted.json'),sealed.bytes,{mode:0o600});const before=(await readdir(d)).sort();const x=await inventory710(d,record,identity);assert.deepEqual(x.final,{state:'missing'});assert.deepEqual(x.pending,[{name:a,state:'verified'},{name:b,state:'conflict'},{name:c,state:'conflict'}]);assert.equal(x.unrecognized,1);assert.ok(!JSON.stringify(x).includes('PRIVATE_CORRUPTION'));assert.deepEqual((await readdir(d)).sort(),before);assert.equal(await readFile(join(d,b),'utf8'),'PRIVATE_CORRUPTION');});
test('V710 inventory refuses excessive directory size without partial results or changes',async t=>{const d=await root(t);for(let i=0;i<129;i++)await writeFile(join(d,'unknown-'+i),'x',{mode:0o600});await assert.rejects(inventory710(d,record,identity),/Archive inventory capacity/);assert.equal((await readdir(d)).length,129);});
