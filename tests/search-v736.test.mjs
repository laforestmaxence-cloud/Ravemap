import {test} from 'node:test';
import assert from 'node:assert/strict';
import ui from '../ravemap-v736-search.js';
test('V736 date shortcuts toggle only known periods',()=>{
 assert.equal(ui.nextPeriod('all','today'),'today');assert.equal(ui.nextPeriod('today','today'),'all');assert.equal(ui.nextPeriod('week','weekend'),'weekend');assert.equal(ui.nextPeriod('all','invalid'),null);
});
const button=(visible=true)=>({isConnected:true,disabled:false,closest:()=>visible?null:{},getClientRects:()=>visible?[{}]:[],focus(o){this.focused=o;}});
test('V736 restores exact opener then clears session',()=>{const state=ui.returnFocus(),a=button(),b=button();state.remember(a);assert.equal(state.close(b,true),true);assert.deepEqual(a.focused,{preventScroll:true});assert.equal(b.focused,undefined);state.close(b,true);assert.ok(b.focused);});
test('V736 hidden or disabled opener falls back, navigation does not steal focus',()=>{const state=ui.returnFocus(),a=button(false),b=button();state.remember(a);assert.equal(state.close(b,true),true);assert.ok(b.focused);delete b.focused;state.remember(b);assert.equal(state.close(null,false),false);assert.equal(b.focused,undefined);assert.equal(state.close(null,true),false);});
test('V736 absent controls are harmless',()=>{assert.equal(ui.bind({getElementById:()=>null}),null);});
