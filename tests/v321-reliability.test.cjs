// Run: node --test tests/v321-reliability.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const extract=(start,end)=>{const a=html.indexOf(start),b=html.indexOf(end,a);assert.ok(a>=0&&b>a);return html.slice(a,b);};
const retry=extract('async function retryRead','async function loadEvents');
const save=extract('async function saveAccountProfile','async function accountFavorite');
const catalog=extract('let catalogInFlight=false','function showView(view)');
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
function harness(code,extra={}){const timers=new Map();let serial=0;const ctx=vm.createContext({AbortController,console,navigator:{onLine:false},setTimeout:(f,ms)=>{const id=++serial;timers.set(id,{f,ms});if(ms<15000)queueMicrotask(()=>{if(timers.has(id)){timers.delete(id);f();}});return id;},clearTimeout:id=>timers.delete(id),...extra});vm.runInContext(code,ctx);return {ctx,timers,run:s=>vm.runInContext(s,ctx)};}
test('temporary network failure recovers on third attempt',async()=>{let n=0;const {ctx}=harness(retry);const r=await ctx.retryRead(async()=>{n++;if(n<3)throw Error('network');return {data:[1],error:null};});assert.equal(n,3);assert.deepEqual(r.data,[1]);});
test('403 is not retried',async()=>{let n=0;const {ctx}=harness(retry);await assert.rejects(ctx.retryRead(async()=>{n++;return {status:403,error:Error('forbidden')};}),/forbidden/);assert.equal(n,1);});
test('persistent outage stops after three attempts',async()=>{let n=0;const {ctx}=harness(retry);await assert.rejects(ctx.retryRead(async()=>{n++;throw Error('offline');}),/offline/);assert.equal(n,3);});
test('429 is retried',async()=>{let n=0;const {ctx}=harness(retry);await ctx.retryRead(async()=>++n===1?{status:429,error:Error('rate limit')}:{data:[],error:null});assert.equal(n,2);});
test('stale profile save rejected on account switch',async()=>{const d=deferred();const {ctx,run}=harness(save,{accountUser:{id:'A'},accountEpoch:1,accountReady:true,authKnown:true,accountBusy:false,db:{from:()=>({upsert:()=>d.promise})}});const p=ctx.saveAccountProfile({pseudo:'A'});run("accountUser={id:'B'};accountEpoch++");d.resolve({error:null});await assert.rejects(p,/compte a changé/);});
test('concurrent profile saves do not duplicate writes',async()=>{const d=deferred();let calls=0;const {ctx}=harness(save,{accountUser:{id:'A'},accountEpoch:1,accountReady:true,authKnown:true,accountBusy:false,db:{from:()=>({upsert:()=>{calls++;return d.promise;}})}});const p=ctx.saveAccountProfile({pseudo:'A'});await assert.rejects(ctx.saveAccountProfile({pseudo:'B'}),/déjà en cours/);d.resolve({error:null});await p;assert.equal(calls,1);assert.equal(ctx.accountBusy,false);});
function fakeDb(handler){return {from(table){let offset=0;const q={select:()=>q,eq:()=>q,or:()=>q,order:()=>q,gte:()=>q,range:(n)=>{offset=n;return q;},abortSignal:()=>handler(table,offset)};return q;}};}
test('complete catalog retained if refresh fails, next refresh recovers',async()=>{let fail=true;const {ctx,run}=harness(catalog,{events:[{id:'old'}],loading:false,capped:false,loadError:'',applyFilters:()=>{},db:fakeDb(async(table)=>{if(fail)throw Error('offline');return {data:table==='events'?[{id:'new'}]:[],error:null};})});run('catalogComplete=true');await ctx.loadEvents();assert.equal(ctx.events[0].id,'old');assert.ok(ctx.loadError);assert.equal(run('catalogInFlight'),false);fail=false;await ctx.loadEvents();assert.equal(ctx.events[0].id,'new');assert.equal(ctx.loadError,'');});
test('parallel catalog calls are coalesced',async()=>{let n=0;const d=deferred();const {ctx}=harness(catalog,{events:[],loading:false,capped:false,loadError:'',applyFilters:()=>{},db:fakeDb(async(table)=>{if(table==='events'){n++;return d.promise;}return {data:[],error:null};})});const p=ctx.loadEvents();await ctx.loadEvents();assert.equal(n,1);d.resolve({data:[{id:'one'}],error:null});await p;assert.equal(ctx.events.length,1);});
