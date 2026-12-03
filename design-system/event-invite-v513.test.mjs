import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
const html=readFileSync(new URL('../demo-v475.html',import.meta.url),'utf8');
test('event detail wires selected event into invitation sheet',()=>{assert.match(html,/invite\.onclick=\(\)=>rmInviteSheet513\(event,inviteStatus\)/);assert.match(html,/socialActions\.append\(fav\)/)});
test('actual invite sheet isolates events and excludes duplicate recipients',()=>{
 const nodes=[];function element(tag){return {tag,children:[],textContent:'',value:'',append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(){},addEventListener(){},showModal(){},close(){},remove(){}}}
 const document={createElement:element,createTextNode:x=>x,body:{append:x=>nodes.push(x)}};
 const start=html.indexOf('const rmInviteLedger513='),end=html.indexOf('function openEventDetail(',start);
 assert.ok(start>=0 && end>start,'invite sheet source boundaries');
 const context=vm.createContext({document});vm.runInContext(html.slice(start,end),context);
 function open(id){const status=element('p');context.event={id,title:'Demo'};context.status=status;vm.runInContext('rmInviteSheet513(event,status)',context);const sheet=nodes.at(-1),list=sheet.children[3],send=sheet.children[4];return {status,list,send}}
 let a=open('a');for(const row of a.list.children.slice(0,2)){row.children[0].checked=true;row.children[0].onchange()}a.send.onclick();assert.match(a.status.textContent,/2 invitation/);
 a=open('a');assert.equal(a.list.children[0].children[0].disabled,true);assert.equal(a.list.children[1].children[0].disabled,true);assert.equal(a.send.disabled,true);
 const b=open('b');assert.equal(b.list.children[0].children[0].disabled,false);
});
