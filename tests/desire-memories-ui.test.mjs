import {test} from 'node:test';import assert from 'node:assert/strict';import '../desire-memories-ui.js';
const now=Date.parse('2026-12-02T10:00:00Z'),entry={event_id:'e',created_at:'2026-11-01T10:00:00Z'};
test('counts declaration dates only and flags incomplete history',()=>{assert.deepEqual(TodayMemoriesUI.declarations({entries:[entry,entry],visits:101},2026,now),{year:2026,count:1,partial:true});assert.equal(TodayMemoriesUI.declarations({entries:[{...entry,created_at:'2027-01-01T00:00:00Z'}],visits:1},2026,now).count,0)});
class N{constructor(){this.children=[];}append(...x){this.children.push(...x)}}
test('private display and voluntary sharing guarded against account transition',()=>{let active=true;const calls=[],p=new N();TodayMemoriesUI.mount({createElement:()=>new N()},p,{entries:[entry],visits:1},()=>active,t=>calls.push(t),now);const nodes=p.children[0].children;assert.match(nodes[2].textContent,/non calculable/);assert.deepEqual(calls,[]);nodes[3].onclick();assert.equal(calls.length,1);active=false;nodes[3].onclick();assert.equal(calls.length,1)});

import '../desire-memories.js';
const owner = 'a';
const eventRow = (id, y=2026) => ({user_id: owner,event_id:id,created_at:'2026-11-03T10:00:00Z',events:{id,title:'Sortie privée '+id,publication_status:'published',visibility:'public',event_status:'scheduled',start_at:`${y}-10-15T10:00:00Z`,end_at:`${y}-10-15T12:00:00Z`,venues:{name:'Lieu',country_code:'FR',city:'Ville',latitude:48.2,longitude:2}}});
function fakeDatabase(rows, fault) {
  const calls = [];
  return {calls,from(table){assert.equal(table,'ravemap_exploration_log'); return {
    select(columns){assert.match(columns,/events\(/); return this},eq(key,value){assert.equal(key,'user_id');assert.equal(value,owner);return this},
    order(key){assert.equal(key,'event_id');return this},limit(size){this.size=size;return this},gt(key,id){assert.equal(key,'event_id');this.last=id;return this},
    then(resolve,reject){calls.push(this.last);const page=rows.filter(row=>!this.last||row.event_id>this.last).slice(0,this.size); return Promise.resolve(fault ? fault(page,calls.length) : {data:page}).then(resolve,reject)}
  }}};
}
class Element {
  constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.textContent=''}
  append(...nodes){this.children.push(...nodes)} replaceChildren(...nodes){this.children=nodes} setAttribute(k,v){this.attrs[k]=String(v)}
  all(){return [this,...this.children.flatMap(n=>n.all())]} text(){return this.all().map(n=>n.textContent).join(' ')}
}
const documentMock = {createElement:t=>new Element(t),createElementNS:(_,t)=>new Element(t)};
test('lecture par curseur après cent déclarations, réponse du précédent compte rejetée', async () => {
  const rows=Array.from({length:104},(_,n)=>eventRow(String(n).padStart(3,'0')));
  const db=fakeDatabase(rows); assert.equal((await TodayMemoriesUI.load(db,owner,()=>true)).length,104);
  assert.deepEqual(db.calls,[undefined,'099']);
  let current=true;
  const stale=fakeDatabase(rows,(page,n)=>{if(n===2)current=false;return {data:page}});
  assert.equal(await TodayMemoriesUI.load(stale,owner,()=>current),null);
  await assert.rejects(TodayMemoriesUI.load(fakeDatabase([{...rows[0],user_id:'other'}]),owner,()=>true));
});
test('souvenirs par année, carte privée, collection existante, partage du seul total à la demande', async () => {
  const parent=new Element('root'), db=fakeDatabase([eventRow('001',2025),eventRow('002')]), shares=[]; let current=true;
  await TodayMemoriesUI.show(documentMock,parent,{entries:[],visits:2},()=>current,text=>shares.push(text),db,owner,now);
  const select=parent.all().find(n=>n.tag==='select');select.value='2025';select.onchange();
  assert.match(parent.text(),/2025.*1 sortie\(s\) déclarée\(s\)/);assert.match(parent.text(),/Sortie privée 001/);assert.doesNotMatch(parent.text(),/Sortie privée 002/);
  assert.equal(parent.all().filter(n=>n.tag==='circle').length,1);assert.match(parent.text(),/2 sortie\(s\) déclarée\(s\)/);
  assert.equal(parent.all().filter(n=>n.tag==='img').length,18); assert.match(parent.text(),/0 point Prestige/);
  const button=parent.all().find(n=>n.tag==='button' && n.textContent.startsWith('Partager'));assert.deepEqual(shares,[]);
  await button.onclick();assert.equal(shares.length,1);assert.doesNotMatch(shares[0],/privée|Ville|Lieu|001|002/);current=false;await button.onclick();assert.equal(shares.length,1);
});
test('panne après une première page, aucune carte partielle publiée, nouvelle lecture par bouton', async () => {
  const rows=Array.from({length:104},(_,n)=>eventRow(String(n).padStart(3,'0'))), parent=new Element('root');
  const db=fakeDatabase(rows,(page,n)=>n===2?{error:'private-provider-detail'}:{data:page});
  await TodayMemoriesUI.show(documentMock,parent,{entries:[entry],visits:104},()=>true,null,db,owner,now);
  assert.match(parent.text(),/non calculable/);assert.doesNotMatch(parent.text(),/provider-detail|Sortie privée/);
  const retry=parent.all().find(n=>n.tag==='button'&&n.textContent.startsWith('Réessayer'));
  const loading=retry.onclick();
  await retry.onclick();
  await loading;
  assert.deepEqual(db.calls,[undefined,'099',undefined,'099']);
  assert.equal(retry.disabled,true);
  assert.match(parent.text(),/30 \/ 30/);assert.match(parent.text(),/104 sortie\(s\) déclarée\(s\)/);
});
