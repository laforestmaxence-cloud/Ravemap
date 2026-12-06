import {test} from 'node:test';
import assert from 'node:assert/strict';
import ui from '../ravemap-v734-navigation.js';
const rail=(label,left=0,width=500,client=200)=>({getAttribute:()=>label,scrollLeft:left,scrollWidth:width,clientWidth:client});
const section=(...rails)=>({querySelectorAll:()=>rails});
test('V734 view positions and preview IDs are independent; unknown view ignored',()=>{
 const calls=[],w={scrollY:380,scrollTo:o=>calls.push(o)};const agenda=rail('Popular',120);const nav=ui.create(w,v=>v==='agenda'?section(agenda):section());
 nav.capture('agenda');w.scrollY=25;nav.capture('map','demo-3');w.scrollY=90;nav.capture('favorites');agenda.scrollLeft=0;
 nav.restore('agenda');assert.equal(agenda.scrollLeft,120);assert.equal(calls.at(-1).top,380);
 nav.restore('map',{preview:id=>calls.push(id)});assert.equal(calls.at(-2),'demo-3');assert.equal(calls.at(-1).top,25);
 nav.restore('favorites');assert.equal(calls.at(-1).top,90);assert.equal(nav.restore('unknown'),false);
});
test('V734 no replay of closed preview, no scroll when explicitly disabled',()=>{
 const calls=[],w={scrollY:10,scrollTo:o=>calls.push(o)};const nav=ui.create(w,()=>section());nav.capture('map','old');nav.capture('map',null);nav.restore('map',{preview:id=>calls.push(id),scroll:false});assert.deepEqual(calls,[]);
});
test('V734 rail positions clamp and duplicate labels are not restored',()=>{
 const a=rail('A',300),b=rail('B',80),c=rail('B',20);const state=ui.captureRails(section(a,b,c));assert.deepEqual([...state],[['A',300]]);const fresh=rail('A',0,230,200),freshB=rail('B');ui.restoreRails(section(fresh,freshB),state);assert.equal(fresh.scrollLeft,30);assert.equal(freshB.scrollLeft,0);
 const duplicate=rail('A');fresh.scrollLeft=0;ui.restoreRails(section(fresh,duplicate),state);assert.equal(fresh.scrollLeft,0);assert.equal(duplicate.scrollLeft,0);
});
test('V734 focus recovery is exact and refuses ambiguous or hidden controls',()=>{
 const make=(id,label,visible=true)=>({dataset:{rmDetailKey734:id},className:'title',closest:s=>s==='.rmDiscoveryRail445'?{getAttribute:()=>label}:null,getClientRects:()=>visible?[{}]:[]});
 const old=make('a','Shelf'),good=make('a','Shelf'),other=make('a','Else'),hidden=make('a','Shelf',false);assert.equal(ui.locate(section(good,other,hidden),old),good);assert.equal(ui.locate(section(good,good),old),null);assert.equal(ui.locate(section(other),old),null);
 const button={dataset:{}};ui.tag(button,{id:'x[1]'});assert.equal(button.dataset.rmDetailKey734,'x[1]');
});
