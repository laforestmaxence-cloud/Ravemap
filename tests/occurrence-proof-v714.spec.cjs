const {test,expect}=require('@playwright/test');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const read=n=>readFileSync(join(__dirname,'../design-system',n),'utf8');
const source=url(read('occurrence-proof-v714.mjs').replace('./occurrence-window-v713.mjs',url(read('occurrence-window-v713.mjs'))));
test('V714 explicit occurrence transitions preserve scope and rights',async({page})=>{
 const r=await page.evaluate(async url=>{
  const {occurrenceProof714:check}=await import(url);
  const ms=Date.parse,w={from:ms('2026-03-29T00:00Z'),until:ms('2026-03-30T00:00Z')};
  const a={start:ms('2026-03-28T23:00Z'),end:ms('2026-03-29T22:00Z'),zone:'Europe/Paris',startDay:'2026-03-29',lastDay:'2026-03-29'};
  const b={start:ms('2026-03-31T10:00Z'),end:ms('2026-03-31T11:00Z'),zone:'Europe/Paris',startDay:'2026-03-31',lastDay:'2026-03-31'};
  const p=(kind,previous,current)=>({kind,previous,current,identity:'fixture-occurrence-1',evidence:'a'.repeat(64)});
  let refused=false;try{check(w,p('observed',null,b));}catch{refused=true;}
  return {cancel:check(w,p('cancelled',a,null)),withdraw:check(w,p('withdrawn',a,null)),report:check(w,p('rescheduled',a,b)),refused};
 },source);
 expect(r.cancel).toMatchObject({review:'cancellation-review',delete:false,publication:false,photoRights:false,providerSignature:false});
 expect(r.withdraw.review).toBe('withdrawal-review');
 expect(r.report).toMatchObject({review:'reschedule-review',previousInWindow:true,currentInWindow:false});
 expect(r.refused).toBe(true);
});
