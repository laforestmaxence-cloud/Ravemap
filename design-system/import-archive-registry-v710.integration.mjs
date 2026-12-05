import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {archive709} from './import-archive-v709.mjs';
import {manifest710,expected710,verifyCopy710} from './import-archive-manifest-v710.mjs';
import {inspectCopy710,reconcilePending710,replicateCopy710} from './import-archive-reconcile-v710.mjs';
const exec=promisify(execFile),name=process.env.B05_DISPOSABLE_NAME;
if(!/^b05-v701-[0-9]+-[0-9]+$/.test(name||'')||(await exec('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',name])).stdout.trim()!=='none')throw Error('Disposable only');
const sql=async q=>(await exec('docker',['exec',name,'psql','-XAtq','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-U','postgres','-c',q],{timeout:20000,maxBuffer:8*1024*1024})).stdout.trim();
const raw=s=>`convert_from(decode('${Buffer.from(s).toString('base64')}','base64'),'UTF8')`;
const register=(record,expected)=>sql(`SET ROLE b05_manifest_admin710; SELECT b05_stage.register_archive710(${raw(record.manifest)},'${record.sha256}',${expected})`);
const lookup=async (id,rev)=>JSON.parse(await sql(`SET ROLE b05_manifest_reader710; SELECT b05_stage.expected_archive710('${id}',${rev})`));
const empty=()=>archive709({sessions:[],pairs:[],tickets:[],attempts:[],actions:[]});
async function dir(t){const d=await mkdtemp(join(tmpdir(),'b05-manifest710-'));t.after(()=>rm(d,{recursive:true,force:true}));return d;}
test('V710 trusted SQL manifest registry is append-only, revisioned and privilege separated',async()=>{
 const archive='fixture-sql-manifest',first=manifest710(empty(),{archive});assert.equal(await register(first,0),'t');assert.equal(await register(first,0),'f');assert.deepEqual(await lookup(archive,1),first);
 const second=manifest710(empty(),{archive,revision:2,previous:first.sha256}),alternative=manifest710(archive709({sessions:[],pairs:[],tickets:['a'.repeat(64)],attempts:[],actions:[]}),{archive,revision:2,previous:first.sha256});
 const outcomes=await Promise.allSettled([register(second,1),register(alternative,1)]);assert.equal(outcomes.filter(x=>x.status==='fulfilled'&&x.value==='t').length,1);assert.equal(outcomes.filter(x=>x.status==='rejected'&&String(x.reason).includes('Stale archive revision')).length,1);const winner=await lookup(archive,2);assert.ok([second.sha256,alternative.sha256].includes(winner.sha256));assert.equal(expected710(winner,{archive,revision:2}).previous,first.sha256);assert.deepEqual(await lookup(archive,1),first);
 await assert.rejects(register(first,0),/Stale archive revision/);const wrong=manifest710(empty(),{archive,revision:3,previous:first.sha256});await assert.rejects(register(wrong,2),/Stale archive revision/);
 await assert.rejects(register({...second,sha256:'0'.repeat(64)},1),/Invalid archive manifest/);await assert.rejects(sql(`SET ROLE b05_manifest_reader710; SELECT b05_stage.register_archive710(${raw(first.manifest)},'${first.sha256}',0)`));await assert.rejects(sql('SET ROLE b05_manifest_admin710; DELETE FROM b05_stage.archive_manifest710'));await assert.rejects(sql('SET ROLE b05_pair_gateway708; SELECT b05_stage.expected_archive710(\'fixture-sql-manifest\',1)'));
 assert.equal(await sql("SELECT count(*) FROM b05_stage.archive_manifest710 WHERE archive_id='fixture-sql-manifest'"),'2');
});
test('V710 actual SQL archive expected manifest repairs pending and independent copy without deletion',async t=>{
 const archive='fixture-sql-copy',identity={archive,revision:1},snapshot=JSON.parse(await sql('SET ROLE b05_archive_reader709; SELECT b05_stage.archive709()')),sealed=archive709(snapshot),record=manifest710(sealed,identity);assert.equal(await register(record,0),'t');const expected=await lookup(archive,1);
 const one=await dir(t),two=await dir(t),pending='.pending-10000000-0000-4000-8000-000000000001',filename=sealed.sha256+'.json';await writeFile(join(one,pending),sealed.bytes,{mode:0o600});assert.equal((await reconcilePending710(one,pending,expected,identity)).state,'restored');assert.equal((await replicateCopy710(one,two,expected,identity)).state,'restored');assert.equal((await inspectCopy710(two,expected,identity)).state,'verified');assert.equal(await readFile(join(one,pending),'utf8'),sealed.bytes);assert.deepEqual(verifyCopy710(await readFile(join(two,filename),'utf8'),expected,identity),verifyCopy710(sealed.bytes,expected,identity));assert.deepEqual(await lookup(archive,1),record);
 await writeFile(join(two,filename),'conflict');assert.equal((await replicateCopy710(one,two,expected,identity)).state,'conflict');assert.equal(await readFile(join(two,filename),'utf8'),'conflict');assert.equal(archive709(JSON.parse(await sql('SET ROLE b05_archive_reader709; SELECT b05_stage.archive709()'))).sha256,sealed.sha256);
});
