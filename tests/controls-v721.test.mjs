import {test} from 'node:test';
import assert from 'node:assert/strict';
import api from '../ravemap-v721-controls.js';
const cats={music:{short:'Musique',label:'Musique et concerts',icon:'🎵',color:'#123456'},nature:{short:'Nature',label:'Nature et découvertes',icon:'🌳',color:'#654321'}};
test('V721 radius accepts only existing choices',()=>{for(const r of [10,25,50,100]){assert.equal(api.radiusValue(r),r);assert.equal(api.radiusValue(String(r)),r);}for(const r of [0,5,75,NaN,Infinity,null,true,{},'','1e1',' 10','0xA'])assert.equal(api.radiusValue(r),null);});
test('V721 center wraps longitude and rejects invalid coordinates',()=>{assert.deepEqual(api.centerValue({lat:48,lng:362}),{lat:48,lng:2});assert.deepEqual(api.centerValue({lat:0,lng:-181}),{lat:0,lng:179});for(const c of [null,{lat:91,lng:0},{lat:0,lng:Infinity},{lat:'48',lng:2}])assert.equal(api.centerValue(c),null);});
test('V721 rows preserve category order, selection and safe counts',()=>{const selected=new Set(['nature']),rows=api.categoryRows(cats,selected,{music:2,nature:0});assert.deepEqual(rows.map(x=>[x.id,x.selected,x.count]),[['music',false,2],['nature',true,0]]);assert.equal(selected.size,1);});
test('V721 unknown or invalid counts are zero, never arbitrary strings',()=>{for(const count of [undefined,-1,1.2,'8',Infinity])assert.equal(api.categoryRows(cats,new Set(),{music:count})[0].count,0);});
test('V721 all, none, and partial selections remain distinct',()=>{assert.equal(api.summary(16,0),'Aucune catégorie sélectionnée');assert.equal(api.summary(16,16),'Toutes les catégories');assert.equal(api.summary(16,1),'1 catégorie sélectionnée');assert.equal(api.summary(16,2),'2 catégories sélectionnées');});
