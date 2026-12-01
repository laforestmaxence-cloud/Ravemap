import {readFileSync,writeFileSync,mkdirSync,renameSync,existsSync} from 'node:fs';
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
  const js=readFileSync(resolve(root,'ravemap-v443.js'),'utf8');return {...verifyMedia((window,document)=>vm.runInNewContext(js,{window,document,URL})),webpFiles:categories.length};
 }
 throw Error('unknown check');
}
if(mode==='ci'){
 for(const name of ['frontend','geo','media'])console.log(name,JSON.stringify(await check(name)));
}else{
 if(!stateDirArg||!outDirArg||!owner||!commit||!/^[a-zA-Z0-9:-]+$/.test(owner)||!/^[a-f0-9]{40}$/.test(commit))throw Error('invalid run parameters');
 const statePath=resolve(stateDirArg,'state.json'),decisionPath=resolve(outDirArg,'decision.json'),resultPath=resolve(outDirArg,'result.json'),state=read(statePath);validate(tasks,state);
 function checkLease(decision){
  if(state.lease?.owner!==owner||state.lease.id!==decision.id||state.lease.until!==decision.leaseUntil
    ||state.entries[decision.id].attempts!==decision.attempt||state.lease.until<=Date.now())throw Error('invalid execution lease');
 }
 function checkedResult(decision){
  const result=read(resultPath);
  if(result.owner!==owner||result.commit!==commit||result.id!==decision.id
    ||result.attempt!==decision.attempt||result.leaseUntil!==decision.leaseUntil
    ||typeof result.ok!=='boolean')throw Error('invalid result');
  return result;
 }
 if(mode==='claim'){
  const r=claim(tasks,state,{owner,now:Date.now()});
  const id=r.task?.id??null;
  write(statePath,r.state);
  write(decisionPath,{status:r.status,id,recovered:r.recovered,owner,commit,
    attempt:id===null?null:r.state.entries[id].attempts,leaseUntil:id===null?null:r.state.lease.until});
 }else if(mode==='run'){
  const d=read(decisionPath);if(d.owner!==owner||d.commit!==commit)throw Error('foreign decision');
  if(d.status==='claimed'){
   checkLease(d);
   const t=tasks.find(t=>t.id===d.id);if(t?.kind!=='check')throw Error('not an allowed check');
   const identity={owner,commit,id:t.id,attempt:d.attempt,leaseUntil:d.leaseUntil};
   try{write(resultPath,{...identity,ok:true,details:await check(t.check)});}catch(e){write(resultPath,{...identity,ok:false,error:String(e.message).slice(0,300)});}
  }
 }else if(mode==='finish'){
  const d=read(decisionPath);if(d.owner!==owner||d.commit!==commit)throw Error('foreign decision');
  let next=state,result=null;
  if(d.status==='claimed'){checkLease(d);result=checkedResult(d);next=finish(tasks,state,{owner,id:d.id,ok:result.ok,now:Date.now()});write(statePath,next);}
  const report={version:1,owner,commit,at:new Date().toISOString(),decision:d.status,recovered:d.recovered,task:d.id,result,queue:overview(tasks,next,Date.now()),aiEnabled:false};
  write(resolve(stateDirArg,'latest.json'),report);console.log(JSON.stringify(report,null,2));
 }else if(mode==='status'){
  if(existsSync(resultPath)){
   const d=read(decisionPath);
   if(d.owner!==owner||d.commit!==commit)throw Error('foreign decision');
   if(d.status==='claimed'&&!checkedResult(d).ok)process.exitCode=1;
  }
 }else throw Error('unknown mode');
}
