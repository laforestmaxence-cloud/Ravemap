import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,readdir,symlink,chmod,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {archive709} from '../design-system/import-archive-v709.mjs';
import {saveArchive709,readArchive709} from '../design-system/import-archive-store-v709.mjs';
const sealed=archive709({sessions:[],pairs:[],tickets:[],attempts:[],actions:[]});
async function root(t){const d=await mkdtemp(join(tmpdir(),'b05-archive709-'));t.after(()=>rm(d,{recursive:true,force:true}));return d;}
test('V709 file archive publishes exclusively, fsyncs and restores from a new read',async t=>{const d=await root(t),result=await Promise.all([saveArchive709(d,sealed),saveArchive709(d,sealed)]);assert.equal(result.filter(x=>x.created).length,1);assert.deepEqual(await readdir(d),[sealed.sha256+'.json']);assert.equal(await readFile(join(d,sealed.sha256+'.json'),'utf8'),sealed.bytes);assert.deepEqual(await readArchive709(d,sealed.sha256),{sessions:[],pairs:[],tickets:[],attempts:[],actions:[]});});
test('V709 existing corrupt archive is never overwritten and pending evidence stays available',async t=>{const d=await root(t),file=join(d,sealed.sha256+'.json');await writeFile(file,'partial',{mode:0o600});await assert.rejects(saveArchive709(d,sealed));assert.equal(await readFile(file,'utf8'),'partial');const files=await readdir(d),pending=files.find(x=>x.startsWith('.pending-'));assert.ok(pending);assert.equal(await readFile(join(d,pending),'utf8'),sealed.bytes);await assert.rejects(readArchive709(d,sealed.sha256));});
test('V709 file archive refuses symlinks, permissive directory and invalid digest',async t=>{const d=await root(t),outside=await root(t),target=join(outside,'original');await writeFile(target,sealed.bytes,{mode:0o600});await symlink(target,join(d,sealed.sha256+'.json'));await assert.rejects(readArchive709(d,sealed.sha256));await assert.rejects(saveArchive709(d,sealed));assert.equal(await readFile(target,'utf8'),sealed.bytes);await assert.rejects(readArchive709(d,'../original'));await chmod(d,0o755);await assert.rejects(saveArchive709(d,sealed));});
