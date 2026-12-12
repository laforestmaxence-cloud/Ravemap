// Run: node --test tests/v321-reliability.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const extract=(start,end)=>{const a=html.indexOf(start),b=html.indexOf(end,a);assert.ok(a>=0&&b>a);return html.slice(a,b);};
const retry=extract('async function retryRead','async function loadEvents');
const lock=html.match(/let profileWriteBusy=false;/);assert.ok(lock);const save=lock[0]+'\n'+extract('async function saveAccountProfile','async function accountFavorite');
const periodValidation=extract('function validCalendarDay','function formatEventDate');
const catalog=periodValidation+extract('function catalogActive813(','function matchesDate(')+extract('let catalogInFlight=false','function showView(view)');
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
function harness(code,extra={}){const timers=new Map();let serial=0;const ctx=vm.createContext({AbortController,console,navigator:{onLine:false},setTimeout:(f,ms)=>{const id=++serial;timers.set(id,{f,ms});if(ms<15000)queueMicrotask(()=>{if(timers.has(id)){timers.delete(id);f();}});return id;},clearTimeout:id=>timers.delete(id),...extra});vm.runInContext(code,ctx);return {ctx,timers,run:s=>vm.runInContext(s,ctx)};}
test('temporary network failure recovers on third attempt',async()=>{let n=0;const {ctx}=harness(retry);const r=await ctx.retryRead(async()=>{n++;if(n<3)throw Error('network');return {data:[1],error:null};});assert.equal(n,3);assert.deepEqual(r.data,[1]);});
test('403 is not retried',async()=>{let n=0;const {ctx}=harness(retry);await assert.rejects(ctx.retryRead(async()=>{n++;return {status:403,error:Error('forbidden')};}),/forbidden/);assert.equal(n,1);});
test('persistent outage stops after three attempts',async()=>{let n=0;const {ctx}=harness(retry);await assert.rejects(ctx.retryRead(async()=>{n++;throw Error('offline');}),/offline/);assert.equal(n,3);});
test('429 is retried',async()=>{let n=0;const {ctx}=harness(retry);await ctx.retryRead(async()=>++n===1?{status:429,error:Error('rate limit')}:{data:[],error:null});assert.equal(n,2);});
test('stale profile save rejected on account switch',async()=>{const d=deferred();const {ctx,run}=harness(save,{accountUser:{id:'A'},accountEpoch:1,accountReady:true,authKnown:true,accountBusy:false,db:{from:()=>({upsert:()=>d.promise})}});const p=ctx.saveAccountProfile({pseudo:'A'});run("accountUser={id:'B'};accountEpoch++");d.resolve({error:null});await assert.rejects(p,/compte a changé/);});
test('concurrent profile saves do not duplicate writes',async()=>{const d=deferred();let calls=0;const {ctx}=harness(save,{accountUser:{id:'A'},accountEpoch:1,accountReady:true,authKnown:true,accountBusy:false,db:{from:()=>({upsert:()=>{calls++;return d.promise;}})}});const p=ctx.saveAccountProfile({pseudo:'A'});await assert.rejects(ctx.saveAccountProfile({pseudo:'B'}),/déjà en cours/);d.resolve({error:null});await p;assert.equal(calls,1);assert.equal(vm.runInContext('profileWriteBusy',ctx),false);});
function fakeDb(handler){return {from(table){let offset=0;const q={select:()=>q,eq:()=>q,or:()=>q,order:()=>q,gte:()=>q,limit:()=>q,range:(n)=>{offset=n;return q;},abortSignal:()=>handler(table,offset)};return q;}};}
test('complete catalog retained if refresh fails, next refresh recovers',async()=>{let fail=true;const {ctx,run}=harness(catalog,{events:[{id:'old'}],loading:false,capped:false,loadError:'',applyFilters:()=>{},db:fakeDb(async(table)=>{if(fail)throw Error('offline');return {data:table==='events'?[{id:'new',start_at:'2030-01-01T10:00:00Z'}]:[],error:null};})});run('catalogComplete=true');await ctx.loadEvents();assert.equal(ctx.events[0].id,'old');assert.ok(ctx.loadError);assert.equal(run('catalogInFlight'),false);fail=false;await ctx.loadEvents();assert.equal(ctx.events[0].id,'new');assert.equal(ctx.loadError,'');});
test('parallel catalog calls are coalesced',async()=>{let n=0;const d=deferred();const {ctx}=harness(catalog,{events:[],loading:false,capped:false,loadError:'',applyFilters:()=>{},db:fakeDb(async(table)=>{if(table==='events'){n++;return d.promise;}return {data:[],error:null};})});const p=ctx.loadEvents();await ctx.loadEvents();assert.equal(n,1);d.resolve({data:[{id:'one',start_at:'2030-01-01T10:00:00Z'}],error:null});await p;assert.equal(ctx.events.length,1);});
const eventDates = extract('function localDay441', 'function getPrice');
test('calendar periods reject impossible, partial and reversed dates', () => {
  const {ctx} = harness(eventDates);
  const format = (start, end) => ctx.formatEventDate({period_start:start, period_end:end});
  for (const [start,end] of [['2026-02-29','2026-03-02'],['2028-02-29',null],
    ['2026-09-05','2026-09-01'],['2026-9-01','2026-09-05']]) {
    assert.equal(format(start,end), 'Période inconnue');
  }
  assert.match(format('2028-02-29','2028-03-02'), /29 février 2028.*2 mars 2028/);
});
test('date precision follows the venue across midnight and handles incomplete metadata', () => {
  const {ctx} = harness(eventDates);
  const event = {start_at:'2026-05-01T22:30:00Z', venues:{timezone:'Europe/Paris'},
    ravemap_v274_date_precision:[null,{local_date:'2026-05-02'}]};
  assert.match(ctx.formatEventDate(event), /2 mai 2026 · Horaire non communiqué/);
  event.ravemap_v274_date_precision = {};
  assert.match(ctx.formatEventDate(event), /00:30/);
  event.venues.timezone = 'Unknown/Zone';
  event.ravemap_v274_date_precision = [{local_date:null}];
  assert.match(ctx.formatEventDate(event), /Fuseau du lieu non confirmé/);
});
test('whole-day events span the short and long Paris DST days', () => {
  const {ctx} = harness(eventDates);
  for (const [start_at,end_at] of [
    ['2026-03-28T23:00:00Z','2026-03-29T21:59:59Z'],
    ['2026-10-24T22:00:00Z','2026-10-25T22:59:59Z']
  ]) {
    assert.match(ctx.formatEventDate({venues:{timezone:'Europe/Paris'},start_at,end_at}),
      /Horaire non communiqué/);
  }
});
test('catalog retains a valid period beside a calendar error from the same source', async () => {
  const valid = {source_uri:'https://example.test/event', period_start:'2028-02-29', period_end:'2028-03-02'};
  const invalid = {...valid, period_start:'2026-02-29'};
  const db = fakeDb(async table => ({data:table==='events' ? [] : [invalid,valid], error:null}));
  const {ctx} = harness(catalog,{db,events:[],loading:false,capped:false,loadError:'',applyFilters(){}});
  await ctx.loadEvents();
  assert.equal(ctx.loadError,'');
  assert.equal(ctx.events.length,1);
  assert.equal(ctx.events[0].period_start,valid.period_start);
});
test('a remote calendar day shows the device date only for a precisely timed event', () => {
  const {ctx}=harness(eventDates);
  const date=new Date('2030-04-15T10:30:00Z');
  const west='Pacific/Pago_Pago', east='Pacific/Kiritimati';
  const event={start_at:date.toISOString(),venues:{timezone:west}};
  const westLabel=ctx.formatEventDate(event);
  event.venues.timezone=east;
  const eastLabel=ctx.formatEventDate(event);
  assert.match(westLabel,/14 avril/);
  assert.match(eastLabel,/16 avril/);
  const check=(text,venueDay)=>assert.equal(text.includes('sur ton appareil'),date.getDate()!==venueDay);
  check(westLabel,14);
  check(eastLabel,16);
  event.ravemap_v274_date_precision=[{local_date:'2030-04-16'}];
  assert.doesNotMatch(ctx.formatEventDate(event),/sur ton appareil|00:30/);
});

test('catalog prices respect supplied currency units and preserve unknown currency',()=>{
 const context={window:{},URL,Intl};
 vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../ravemap-v443.js'),'utf8'),context);
 const label=(lo,hi,currency)=>context.window.RaveMap443.priceLabel({price_min:lo,price_max:hi,currency_code:currency});
 for(const code of [null,'','XXX','invalid'])assert.equal(label(5,8,code),'De 5 à 8 · Devise non communiquée');
 assert.equal(label(0,0,null),'Gratuit');
 assert.equal(label(null,null,null),'Tarif non communiqué');
 assert.equal(label(8,5,'EUR'),'Tarif à vérifier');
 for(const [code,value] of [['EUR',3.5],['JPY',500],['KWD',1.125]]){
  const expected=new Intl.NumberFormat('fr-FR',{style:'currency',currency:code}).format(value);
  assert.equal(label(value,value,code),expected);
  assert.equal(label(value,null,code),'À partir de '+expected);
 }
});

test('unknown venue timezone falls back to explicitly labelled UTC in both interfaces', () => {
  const demo = fs.readFileSync(require('node:path').join(__dirname,'../demo-v475.html'),'utf8');
  for (const source of [html,demo]) {
    const a=source.indexOf('function localDay441'), b=source.indexOf('function getPrice',a);
    assert.ok(a>=0 && b>a);
    const {ctx}=harness(source.slice(a,b),{RaveMap743:require('../ravemap-v743-render.js'),RaveMap760:require('../ravemap-v760-catalog.js')});
    const event={start_at:'2026-05-01T22:30:00Z',venues:{timezone:'Unknown/Zone'}};
    assert.match(ctx.formatEventDate(event), /1 mai.*22:30.*Fuseau du lieu non confirmé/);
    event.venues.timezone='Asia/Tokyo';
    assert.match(ctx.formatEventDate(event), /2 mai.*07:30/);
    event.venues.timezone='America/Los_Angeles';
    assert.match(ctx.formatEventDate(event), /1 mai.*15:30/);
    event.venues.timezone=undefined;
    assert.match(ctx.formatEventDate(event), /1 mai.*22:30.*Fuseau du lieu non confirmé/);
  }
});


test('festival fallback only accepts known physical categories in both interfaces', () => {
  const demo = fs.readFileSync(require('node:path').join(__dirname,'../demo-v475.html'),'utf8');
  for(const source of [html,demo]) {
    const a=source.indexOf('function isOnline407'),b=source.indexOf('function getCategory',a);
    assert.ok(a>=0 && b>a);
    let classification={include:false,fallback:'music'}, calls=0;
    const {ctx}=harness(source.slice(a,b),{CATEGORIES:{festival:{},music:{},other:{},online:{}},RaveMap472:{classify(){calls++;return classification;}}});
    assert.equal(ctx.categoryId({category_id:'music'}),'music');
    assert.equal(calls,0);
    assert.equal(ctx.categoryId({category_id:'festival'}),'music');
    for(const fallback of ['online','festival','__proto__','unrecognized',null]) {
      classification={include:false,fallback};
      assert.equal(ctx.categoryId({category_id:'festival'}),'other');
    }
    classification={include:true};
    assert.equal(ctx.categoryId({category_id:'festival'}),'festival');
    assert.equal(ctx.categoryId({category_id:'festival',attribute_provenance:{online_v407:{mode:'online'}}}),'online');
  }
});


test('catalog failure diagnostics identify stage without leaking provider error', async () => {
  const warnings=[];
  const secret='synthetic-private-provider-token';
  const db=fakeDb(async table=>{if(table==='events')return {data:[],error:null};throw Error(secret);});
  const {ctx}=harness(catalog,{db,events:[],loading:false,capped:false,loadError:'',applyFilters(){},console:{warn:(...args)=>warnings.push(args)}});
  await ctx.loadEvents();
  assert.equal(warnings.length,1);
  assert.equal(warnings[0][1].stage,'periods');
  assert.equal(warnings[0][1].retainedCompleteCatalog,false);
  assert.ok(!JSON.stringify(warnings).includes(secret));
});
