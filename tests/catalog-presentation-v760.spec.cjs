const {test,expect}=require('@playwright/test');
test('V760 dates and locations on actual demonstration detail; catalogue review remains non-destructive',async({page,baseURL})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route(url=>url.origin!==new URL(baseURL).origin,r=>r.abort());
 await page.goto('/demo-v475.html?offline=1');
 await page.locator('#rmWelcomeSkip471').click();
 await expect(page.locator('#catalogReview760')).toContainText('Doublons écartés :');
 await page.evaluate(()=>{
  const original=events.find(e=>coordinates(e));
  if(!original)throw Error('No synthetic physical event');
  openEventDetail({...original,start_at:'2027-01-01T10:00:00Z',end_at:'2027-01-01T12:00:00Z',venues:{...original.venues,name:'Salle de test',address:'Rue de test',city:'Lille',country_code:'FR',timezone:'Europe/Paris'}});
 });
 await expect(page.locator('#eventDetail')).toBeVisible();
 await expect(page.locator('.rmDetailHeadline462')).toContainText('2027');
 await expect(page.locator('.rmDetailHeadline462')).toContainText('Lille · FR');
 await expect(page.locator('#eventDetailBody')).toContainText('Salle de test · Rue de test · Lille · FR');
 await expect(page.locator('#eventDetailBody')).toContainText('Coordonnées disponibles');
 const r=await page.evaluate(()=>{const e=events.find(x=>coordinates(x));const result=RaveMap760.review([e,e,{...e,id:'different-synthetic-id'}]);return {count:result.rows.length,replays:result.replays.length,conflicts:result.conflicts.length,candidates:result.candidates.length};});
 expect(r).toEqual({count:2,replays:1,conflicts:0,candidates:1});
 expect(errors).toEqual([]);
});
