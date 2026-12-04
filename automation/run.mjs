import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import vm from 'node:vm';
import {claim,finish,overview,validate} from './queue.mjs';
import {verifyFrontend,verifyGeo,verifyMedia,categories} from './checks.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const write=(p,x)=>{mkdirSync(dirname(p),{recursive:true});writeFileSync(p+'.tmp',JSON.stringify(x,null,2)+'\n');renameSync(p+'.tmp',p);};
const [mode,stateDirArg,outDirArg,owner,commit]=process.argv.slice(2);
const tasks=read(resolve(root,'automation/tasks.json'));
async function check(which){
 if(which==='frontend')return verifyFrontend(readFileSync(resolve(root,'index.html'),'utf8'),readFileSync(resolve(root,'demo-v475.html'),'utf8'),s=>new vm.Script(s));
 if(which==='geo')return verifyGeo((await import(pathToFileURL(resolve(root,'design-system/geo-review-v493.mjs')))).reviewVenue);
 if(which==='media'){
  for(const k of categories){const b=readFileSync(resolve(root,'assets/categories',k+'.webp'));if(b.length<12||b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP')throw Error('invalid WebP: '+k);}
  const js=readFileSync(resolve(root,'ravemap-v443.js'),'utf8');return {...verifyMedia((window,document)=>vm.runInNewContext(js,{window,document,URL,HTMLElement:window.HTMLElement,setTimeout,clearTimeout})),webpFiles:categories.length};
 }
 throw Error('unknown check');
}
if(mode==='ci'){
 for(const name of ['frontend','geo','media'])console.log(name,JSON.stringify(await check(name)));
}else{
 if(!stateDirArg||!outDirArg||!owner||!commit||!/^[a-zA-Z0-9:-]+$/.test(owner)||!/^[a-f0-9]{40}$/.test(commit))throw Error('invalid run parameters');
 const statePath=resolve(stateDirArg,'state.json'),decisionPath=resolve(outDirArg,'decision.json'),resultPath=resolve(outDirArg,'result.json'),state=read(statePath);validate(tasks,state);
 function readDecision(){
  const d=read(decisionPath);
  if(d.owner!==owner||d.commit!==commit||d.claimId!==state.claimId)throw Error('foreign decision');
  if(d.status==='busy'&&!state.lease)throw Error('expired busy decision');
  if(!['claimed','busy','paused','idle'].includes(d.status))throw Error('invalid decision status');
  return d;
 }
 function checkLease(decision){
  if(state.lease?.owner!==owner||state.lease.id!==decision.id||state.lease.until!==decision.leaseUntil
    ||state.entries[decision.id].attempts!==decision.attempt||state.lease.until<=Date.now())throw Error('invalid execution lease');
 }
 function checkedResult(decision){
  const result=read(resultPath);
  if(result.owner!==owner||result.commit!==commit||result.claimId!==decision.claimId||result.id!==decision.id
    ||result.attempt!==decision.attempt||result.leaseUntil!==decision.leaseUntil
    ||typeof result.ok!=='boolean')throw Error('invalid result');
  if(state.lastReport && !isDeepStrictEqual(result,state.lastReport.result))throw Error('stale completion');
  return result;
 }
 const reportPath=resolve(stateDirArg,'latest.json');
 if(mode==='claim'){
  if(state.lastReport)write(reportPath,state.lastReport);
  const r=claim(tasks,state,{owner,now:Date.now()});
  const id=r.task?.id??null;
  delete r.state.lastReport;
  if(r.status!=='busy')r.state.claimId=randomUUID();
  write(statePath,r.state);
  write(decisionPath,{claimId:r.state.claimId,status:r.status,id,recovered:r.recovered,owner,commit,
    attempt:id===null?null:r.state.entries[id].attempts,leaseUntil:id===null?null:r.state.lease.until});
 }else if(mode==='run'){
  const d=readDecision();
  if(d.status==='claimed'){
   checkLease(d);
   const t=tasks.find(t=>t.id===d.id);if(t?.kind!=='check')throw Error('not an allowed check');
   const identity={owner,commit,claimId:d.claimId,id:t.id,attempt:d.attempt,leaseUntil:d.leaseUntil};
   try{write(resultPath,{...identity,ok:true,details:await check(t.check)});}catch(e){write(resultPath,{...identity,ok:false,error:String(e.message).slice(0,300)});}
  }
 }else if(mode==='finish'){
  const d=readDecision();
  let report=state.lastReport;
  if(d.status==='claimed' && report && !state.lease){
   checkedResult(d);
   if(report.decision!=='claimed')throw Error('stale completion');
  }else{
   let next=state,result=null;
   const now=Date.now();
   if(d.status==='claimed'){
    checkLease(d);
    result=checkedResult(d);
    next=finish(tasks,state,{owner,id:d.id,ok:result.ok,now});
   }
   report={version:1,owner,commit,at:new Date(now).toISOString(),decision:d.status,recovered:d.recovered,task:d.id,result,queue:overview(tasks,next,now),aiEnabled:false};
   if(d.status==='claimed')write(statePath,{...next,lastReport:report});
  }
  write(reportPath,report);
  console.log(JSON.stringify(report,null,2));
 }else if(mode==='status'){
  const d=readDecision();
  if(d.status==='claimed'&&!checkedResult(d).ok)process.exitCode=1;
 }else throw Error('unknown mode');
}
