// B04: historical V47.2 browser classifier compatibility fixtures, no DB writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../ravemap-v472.js',import.meta.url),'utf8');
const sandbox={};
vm.runInNewContext(source,sandbox);
const cases=[
 ['explicit music festival',{title:'Festival psytrance',category_id:'festival'},true,null],
 ['seasonal market',{title:'Marché de Noël',category_id:'festival'},false,'market'],
 ['individual concert',{title:'Concert reggae au festival',category_id:'festival'},false,'music'],
 ['uncertain source category',{title:'Rencontre locale',category_id:'festival'},false,'other'],
 ['unverified provider tags',{title:'Rencontre locale',category_id:'festival',attribute_provenance:{openagenda_details:{method:'unverified',values:{keywords:['festival']}}}},false,'other'],
 ['verified provider tags',{title:'Rencontre locale',category_id:'festival',attribute_provenance:{openagenda_details:{method:'openagenda_v371',values:{keywords:['festival']}}}},true,null],
 ['source footer is not evidence',{title:'Rencontre locale',description:'Rencontre\nSource : festival programmation musique',category_id:'festival'},false,'other']
];
for(const [name,event,include,fallback] of cases){
 test(name,()=>{
  const before=JSON.stringify(event);
  const result=sandbox.RaveMap472.classify(event);
  assert.equal(result.include,include);
  assert.equal(result.fallback,fallback);
  assert.equal(JSON.stringify(event),before);
 });
}

test('open air describes a setting; independent festivals can establish their format through programming',()=>{
  const outdoors=sandbox.RaveMap472.classify({title:'Séance de yoga open air',category_id:'wellness'});
  assert.equal(outdoors.include,false);
  const collective=sandbox.RaveMap472.classify({title:'Open air du collectif',
    description:'Programmation indépendante sur plusieurs scènes.',category_id:'festival'});
  assert.equal(collective.include,true);
  assert.equal(collective.kind,'alternative');
  const small=sandbox.RaveMap472.classify({title:'Micro-festival indépendant',category_id:'festival'});
  assert.equal(small.include,true);
  assert.equal(small.kind,'alternative');
});
