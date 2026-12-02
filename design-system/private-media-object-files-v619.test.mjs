import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openLedger} from './private-media-ledger-v615.mjs';
import {objectFilesAbsent,reconcileRetiredFile} from './private-media-object-files-v619.mjs';

const name = '10000000-0000-0000-0000-000000000001.png';
test('probe checks all versions of the specific object and retains neighboring files',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'object-files-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const sibling=join(dir,name.replace('1.png','2.png'));
  await writeFile(sibling,'private sibling');
  await mkdir(join(dir,name));
  assert.equal(await objectFilesAbsent(dir,name),true);
  await writeFile(join(dir,name,'old-version'),'residue');
  assert.equal(await objectFilesAbsent(dir,name),false);
  await rm(join(dir,name),{recursive:true});
  for(const filename of [name,name+'-$v-version']){
    await writeFile(join(dir,filename),'residue');
    assert.equal(await objectFilesAbsent(dir,name),false);
    await rm(join(dir,filename));
  }
  assert.equal(await objectFilesAbsent(dir,name),true);
  await assert.rejects(objectFilesAbsent(join(dir,'missing'),name),{code:'ENOENT'});
  await assert.rejects(objectFilesAbsent(dir,'../'+name),/Invalid/);
});

test('quota waits for matching tombstone, physical absence and current generation',async t=>{
  const root=await mkdtemp(join(tmpdir(),'quota-files-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const account='00000000-0000-0000-0000-000000000001';
  const directory=join(root,account);
  const ledger=openLedger(':memory:');
  t.after(()=>ledger.close());
  ledger.account(account,1);
  const digest='b'.repeat(64);
  ledger.reserve(account,name,1,digest);
  const upload=ledger.begin(account,name,1,'upload');
  ledger.reconcile(account,name,{account,id:name,generation:upload.generation,authoritative:true,kind:'present',bytes:1,digest});
  const first=ledger.begin(account,name,ledger.get(account,name).generation,'delete');
  const keys=new Set([account+'/'+name]);
  assert.equal(await reconcileRetiredFile(ledger,first,root,keys),'review');
  await mkdir(directory);
  assert.equal(await reconcileRetiredFile(ledger,first,root,new Set()),'review');
  await writeFile(join(directory,name),'x');
  assert.equal(await reconcileRetiredFile(ledger,first,root,keys),'review');
  assert.equal(ledger.usage(account),1);
  await rm(join(directory,name));
  const current=ledger.begin(account,name,first.generation,'delete');
  assert.equal(await reconcileRetiredFile(ledger,first,root,keys),'review');
  assert.equal(ledger.usage(account),1);
  assert.equal(await reconcileRetiredFile(ledger,current,root,keys),'release');
  assert.equal(ledger.usage(account),0);
});
