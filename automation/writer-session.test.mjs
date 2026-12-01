import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,execFile} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {writer} from './writer-session.mjs';

const branch='codex/continuous-development';
const lock='refs/heads/automation/session-writer-v1';
function fixture(t) {
  const root=mkdtempSync(join(tmpdir(),'today-lease-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  const origin=join(root,'origin.git');
  git(root,'init','--bare',origin);
  const clients=['a','b'].map(n=>{
    const cwd=join(root,n);
    git(root,'clone','--quiet',origin,cwd);
    git(cwd,'config','user.name','Test');
    git(cwd,'config','user.email','test@example.invalid');
    return cwd;
  });
  const [a,b]=clients;
  git(a,'switch','-c',branch);
  git(a,'commit','--allow-empty','-m','base');
  git(a,'push','origin',branch);
  git(b,'fetch','origin',branch);
  git(b,'switch','-c',branch,'FETCH_HEAD');
  function change(cwd,label) {
    writeFileSync(join(cwd,'app.txt'),label);
    git(cwd,'add','app.txt');git(cwd,'commit','-m',label);
    return git(cwd,'rev-parse','HEAD');
  }
  return {a,b,origin,git,change};
}

test('two independent clones race for the first lease and exactly one succeeds',async t=>{
  const {a,b,git,origin}=fixture(t);
  const cli=fileURLToPath(new URL('./writer-session.mjs',import.meta.url));
  const results=await Promise.allSettled([a,b].map(cwd=>promisify(execFile)(process.execPath,[cli,'acquire'],{cwd})));
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
  assert.equal(git(origin,'rev-list','--count',lock),'1');
});
test('expiry and takeover fence the previous owner even after fetching the new lease',t=>{
  const {a,b,origin,git,change}=fixture(t);
  let millis=1000;
  const run=(cwd,action,target)=>writer(action,target,{cwd,now:()=>millis});
  assert.throws(()=>run(a,'acquire','main'),/non autorisée/);
  const first=run(a,'acquire');
  assert.throws(()=>run(b,'acquire'),/actif/);
  millis+=1000;
  const renewed=run(a,'renew');
  assert.ok(renewed.expires>first.expires);
  change(a,'ancien');
  millis=renewed.expires;
  assert.throws(()=>run(a,'publish'),/expiré/);
  run(b,'acquire');
  for(const action of ['renew','publish','release']) assert.throws(()=>run(a,action),/réattribué/);
  assert.equal(git(origin,'rev-parse',branch),first.base);
  const newHead=change(b,'nouveau');
  const published=run(b,'publish');
  assert.equal(published.base,newHead);
  assert.equal(git(origin,'rev-parse',branch),newHead);
  assert.equal(run(b,'status').lease.base,newHead);
  run(b,'release');
  assert.equal(run(a,'status').active,false);
  assert.equal(run(a,'acquire').base,newHead);
});
test('an unrelated code push blocks publication and neither remote reference moves',t=>{
  const {a,b,origin,git,change}=fixture(t);
  const acquired=writer('acquire',null,{cwd:a});
  change(a,'local');
  const other=change(b,'another writer');
  git(b,'push','origin',branch);
  assert.throws(()=>writer('publish',null,{cwd:a}),/Base distante/);
  assert.equal(git(origin,'rev-parse',lock),acquired.lock);
  assert.equal(git(origin,'rev-parse',branch),other);
});
test('server rejection on the code ref rolls back the lease update atomically',t=>{
  const {a,origin,git,change}=fixture(t);
  const acquired=writer('acquire',null,{cwd:a});
  change(a,'reviewed');
  writeFileSync(join(origin,'hooks','update'),
    '#!/bin/sh\n[ "$1" != "refs/heads/codex/continuous-development" ]\n',{mode:0o755});
  assert.throws(()=>writer('publish',null,{cwd:a}));
  assert.equal(git(origin,'rev-parse',lock),acquired.lock);
  assert.equal(git(origin,'rev-parse',branch),acquired.base);
});
test('a session cannot publish unrelated work after switching local branches', t=>{
  const {a,origin,git,change}=fixture(t);
  const acquired=writer('acquire',null,{cwd:a});
  git(a,'switch','-c','unrelated');
  change(a,'other project work');
  assert.throws(()=>writer('publish',null,{cwd:a}),/branche locale/);
  assert.equal(git(origin,'rev-parse',branch),acquired.base);
  writer('release',null,{cwd:a});
  assert.throws(()=>writer('acquire',null,{cwd:a}),/branche locale/);
});
