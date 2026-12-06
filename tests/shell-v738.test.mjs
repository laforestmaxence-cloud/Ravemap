import {test} from 'node:test';
import assert from 'node:assert/strict';
import ui from '../ravemap-v738-shell.js';
test('V738 measured navigation height is rounded up and invalid geometry ignored',()=>{assert.equal(ui.navHeight(73.25),74);for(const n of [0,-5,NaN,Infinity,'73'])assert.equal(ui.navHeight(n),null);});
const button=(id,visible=true)=>({dataset:{favoriteId:id},disabled:false,closest:()=>visible?null:{},getClientRects:()=>visible?[{}]:[],focus(o){this.focused=o;}});
const fixture=(buttons,active=null,empty=null)=>({ownerDocument:{activeElement:active},querySelectorAll:()=>buttons,querySelector:()=>empty});
test('V738 captures only a focused favorite and restores exact surviving control',()=>{const a=button('a'),b=button('b'),fresh=button('a');const state=ui.capture(fixture([a,b],a));assert.deepEqual(state,{id:'a',index:0});assert.equal(ui.restore(fixture([b,fresh]),state,null),true);assert.deepEqual(fresh.focused,{preventScroll:true});assert.equal(ui.capture(fixture([a,b],{})),null);});
test('V738 removed favorite moves focus to nearest surviving control or empty action',()=>{const a=button('a'),b=button('b'),empty=button('empty');assert.equal(ui.restore(fixture([a,b]),{id:'gone',index:2},null),true);assert.ok(b.focused);assert.equal(ui.restore(fixture([],null,empty),{id:'gone',index:0},null),true);assert.ok(empty.focused);});
test('V738 hidden controls and unrelated renders never steal focus',()=>{const a=button('a',false),b=button('b');assert.equal(ui.restore(fixture([a]),{id:'a',index:0},b),true);assert.ok(b.focused);delete b.focused;assert.equal(ui.restore(fixture([b]),null,b),false);assert.equal(b.focused,undefined);assert.equal(ui.restore(fixture([a]),{id:'a',index:0},null),false);});
