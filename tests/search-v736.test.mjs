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
test('V737 fix hands clear control to the visible smart input, never to the hidden original',()=>{
 const doc={defaultView:{Event:class{constructor(type){this.type=type;}}}};
 const make=()=>{const listeners=new Map();return {ownerDocument:doc,tagName:'INPUT',hidden:false,value:'',addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:(k,f)=>{if(listeners.get(k)===f)listeners.delete(k);},dispatchEvent(e){listeners.get(e.type)?.(e);this.dispatched=e.type;},focus(){this.focused=true;}};};
 const original=make(),smart=make(),clear=make();const panel={querySelectorAll:()=>[],querySelector:()=>null};doc.getElementById=id=>({'rmQuick736':panel,search:original,rmClearSearch736:clear})[id];
 const binding=ui.bind(doc,{getPeriod:()=> 'all',getPrice:()=> 'all'});original.hidden=true;assert.equal(binding.attachInput(original),false);assert.equal(binding.attachInput(smart),true);
 smart.value='concert';smart.dispatchEvent({type:'input'});assert.equal(clear.disabled,false);original.value='legacy';clear.dispatchEvent({type:'click'});assert.equal(smart.value,'');assert.equal(original.value,'legacy');assert.equal(smart.focused,true);assert.equal(smart.dispatched,'input');assert.equal(clear.disabled,true);
});
