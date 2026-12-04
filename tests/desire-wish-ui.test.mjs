import {test} from 'node:test';import assert from 'node:assert/strict';import {mount} from '../desire-wish-ui.mjs';import {session} from '../desire-wish-private.mjs';
class N{constructor(){this.children=[];this.value='';this.checked=false;}append(...x){this.children.push(...x)}replaceChildren(){this.children=[]}setAttribute(){}}
test('UI requires consent, supports withdrawal and invalidates controls',()=>{const p=new N(),s=session('a',()=>0),ui=mount({createElement:()=>new N(),createTextNode:x=>x},p,s,[{id:'FR-123',label:'Ville'}],[{id:'art',label:'Art'}]);const body=p.children[0].children[1];body.children[1].value='FR-123';body.children[2].value='art';body.children[4].onclick();assert.equal(s.list().length,0);body.children[3].children[0].checked=true;body.children[4].onclick();assert.equal(s.list().length,1);body.children[6].onclick();assert.equal(s.list().length,0);const stale=body.children[4];ui.close();stale.onclick();assert.equal(s.list().length,0)});

import {communeIndex} from '../desire-wish-ui.mjs';

test('le sélecteur conserve les homonymes par code et écarte les données contradictoires', () => {
 const data = [
  {country:'FR',code:'00001',label:'L’Étang'}, {country:'FR',code:'00002',label:'L’Étang'},
  {country:'FR',code:'00003',label:'Un'}, {country:'FR',code:'00003',label:'Deux'},
  {country:'BE',code:'00004',label:'Ailleurs'}, {country:'FR',code:'?',label:'Inconnu'}
 ];
 const options=communeIndex(data);
 assert.deepEqual([...options.keys()],['FR-00001','FR-00002']);
 assert.equal(options.get('FR-00001').search,'l’etang 00001');
 assert.throws(()=>communeIndex(data.slice(2)));
});
