import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixture704,now} from '../design-system/import-terminal-v704.fixture.mjs';
import {verifyTerminal704} from '../design-system/import-terminal-v704.mjs';
const day=86400000;
const batch=f=>f.batch('clock-test',[[f.event()]]);
test('V723 default fixture remains deterministic and stale signatures remain refused',()=>{
 const f=fixture704(),b=batch(f);assert.equal(f.options.now,now);assert.equal(f.event().observed,'2026-12-05T09:00:00.000Z');
 assert.equal(verifyTerminal704(b,{...f.options,now:now+day}).observations,1);
 assert.throws(()=>verifyTerminal704(b,{...f.options,now:now+day+1}));
});
test('V723 fixture signed against disposable database clock verifies without weakening age or future guards',()=>{
 const clock=now+7*day,f=fixture704(clock),b=batch(f);assert.equal(f.options.now,clock);
 assert.equal(Date.parse(f.event().observed),clock-3600000);
 assert.equal(verifyTerminal704(b,{...f.options,now:clock+1000}).observations,1);
 assert.throws(()=>verifyTerminal704(b,{...f.options,now:clock-1}));
 assert.throws(()=>verifyTerminal704(b,{...f.options,now:clock+day+1}));
});
test('V723 reject invalid fixture clock',()=>{for(const clock of [NaN,-1,'123',1.2])assert.throws(()=>fixture704(clock));});
