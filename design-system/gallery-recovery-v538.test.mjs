import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const demo=readFileSync(new URL('../demo-v475.html',import.meta.url),'utf8');
const gallery=readFileSync(new URL('event-gallery-v497.html',import.meta.url),'utf8');
const bridge=demo.slice(demo.lastIndexOf('(()=>{function openLocal(path,title'),demo.lastIndexOf('</script>'));
const childCode=gallery.slice(gallery.indexOf('<script>')+8,gallery.lastIndexOf('</script>'));
assert.ok(bridge.length>100&&childCode.length>100);
function setup(){
 const queue=[],timers=new Map(),parentListeners=new Set(),childListeners=new Set();let timerId=0,drop=false,dialog,close;
 function node(tag){const listeners=new Map();return {tag,style:{},children:[],textContent:'',disabled:false,open:false,append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},querySelectorAll(){return []},setAttribute(){},addEventListener(t,f){listeners.set(t,[...(listeners.get(t)||[]),f])},showModal(){this.open=true},close(){this.open=false;for(const f of listeners.get('close')||[])f()},remove(){},contentWindow:tag==='iframe'?childWindow:undefined}}
 const childWindow={postMessage(data){queue.push(()=>{for(const f of childListeners)f({source:parentWindow,data})})}};
 const parentWindow={postMessage(data){queue.push(()=>{if(drop&&data.final===true)return;for(const f of parentListeners)f({source:childWindow,origin:'null',data})})},addEventListener(t,f){parentListeners.add(f)},removeEventListener(t,f){parentListeners.delete(f)}};
 const buttons=Object.fromEntries(['rmSocial498','rmPhoto496','rmGallery497'].map(id=>[id,node('button')]));
 const registry=new Map();const parentContext=vm.createContext({window:parentWindow,document:{getElementById:id=>buttons[id],createElement:tag=>{const n=node(tag);if(tag==='dialog')dialog=n;if(tag==='button')close=n;return n},body:node('body')},rmGalleryEvent524:'event-a',rmGallerySession524:registry,setTimeout:(fn,ms)=>{assert.equal(ms,15000);timers.set(++timerId,fn);return timerId},clearTimeout:id=>timers.delete(id)});
 vm.runInContext(bridge,parentContext);buttons.rmGallery497.onclick();
 const nodes=Object.fromEntries(['#files','#gallery','#status'].map(id=>[id,node('div')]));
 const cw={addEventListener(t,f){childListeners.add(f)}};
 const childContext=vm.createContext({window:cw,parent:parentWindow,location:{search:'?managed=1'},URLSearchParams,document:{querySelector:id=>nodes[id],createElement:node}});
 vm.runInContext(childCode,childContext);
 const flush=()=>{let n=0;while(queue.length){assert.ok(++n<100);queue.shift()()}};
 flush();const photo={url:'data:image/jpeg;base64,/9j/2Q==',visibility:'Public'};
 vm.runInContext('entries='+JSON.stringify([photo])+';publish()',childContext);flush();
 return {registry,photo,dialog,close,flush,childContext,drop:v=>drop=v,expire:()=>{const f=[...timers.values()];timers.clear();f.forEach(fn=>fn())}};
}
test('missing final response preserves unsaved gallery and enables retry',()=>{const s=setup();s.drop(true);s.close.onclick();s.flush();assert.equal(s.dialog.open,true);assert.equal(s.close.disabled,true);s.expire();assert.equal(s.dialog.open,true);assert.equal(s.close.disabled,false);assert.match(s.close.textContent,/non confirmé/);assert.equal(vm.runInContext('entries.length',s.childContext),1);assert.equal(s.registry.get('event-a')[0].visibility,'Public')});
test('retry transmits final snapshot and closes only after parent accepts',()=>{const s=setup();s.drop(true);s.close.onclick();s.flush();s.expire();s.drop(false);s.close.onclick();s.flush();assert.equal(s.dialog.open,false);assert.equal(s.registry.get('event-a')[0].url,s.photo.url);assert.equal(s.registry.get('event-a')[0].visibility,'Public')});
