import test from 'node:test';import assert from 'node:assert/strict';import {recommendationScope} from './travel-revoke-v672.mjs';
test('old capabilities revoked on reset, fresh capabilities remain usable',()=>{const s=recommendationScope();let n=0;const old=s.guard(()=>++n);assert.equal(old(),1);s.revoke();assert.equal(old(),undefined);assert.equal(s.guard(()=>++n)(),2);});
test('independent scopes do not revoke each other',()=>{const a=recommendationScope(),b=recommendationScope();const f=a.guard(()=>1),g=b.guard(()=>2);a.revoke();assert.equal(f(),undefined);assert.equal(g(),2);});
