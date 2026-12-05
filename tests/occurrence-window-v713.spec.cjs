const {test,expect}=require('@playwright/test');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const source=readFileSync(join(__dirname,'../design-system/occurrence-window-v713.mjs'),'utf8');
test('V713 civil dates preserve DST, half-open boundaries and rights on mobile',async({page})=>{
 const result=await page.evaluate(async source=>{
  const {occurrenceWindow713:check}=await import('data:text/javascript;charset=utf-8,'+encodeURIComponent(source));
  const ms=Date.parse,w={from:ms('2026-03-29T00:00Z'),until:ms('2026-03-30T00:00Z')};
  const o=(start,end,zone='Europe/Paris')=>({start:ms(start),end:ms(end),zone});
  const spring=check(w,o('2026-03-28T23:00Z','2026-03-29T22:00Z')),east=check(w,o('2026-03-29T00:15Z','2026-03-29T00:30Z')),west=check(w,o('2026-03-29T00:15Z','2026-03-29T00:30Z','America/New_York'));
  const boundary=check(w,o('2026-03-28T22:00Z','2026-03-29T00:00Z'));
  let refused=false;try{check(w,o('2026-03-29T00:00Z','2026-03-29T01:00Z','+01:00'));}catch{refused=true;}
  return {spring,east,west,boundary,refused};
 },source);
 expect(result.spring).toMatchObject({startDay:'2026-03-29',lastDay:'2026-03-29',overlaps:true,contained:false,photoRights:false,publication:false,providerSignature:false});
 expect(result.east.startDay).toBe('2026-03-29');expect(result.west.startDay).toBe('2026-03-28');expect(result.boundary.overlaps).toBe(false);expect(result.refused).toBe(true);
});
