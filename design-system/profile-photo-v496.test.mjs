import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('./profile-photo-v496.html',import.meta.url),'utf8');
const code=html.match(/<script>([\s\S]*?)<\/script>/)[1];
test('script parses',()=>new vm.Script(code));
test('no external connections or persistence',()=>{assert.match(html,/connect-src 'none'/);assert.doesNotMatch(code,/\b(fetch|XMLHttpRequest|localStorage|sessionStorage|indexedDB)\b/)});
test('crop geometry stays inside source across landscape and portrait',()=>{const fn=vm.runInNewContext(code.match(/function crop\([^\n]+/)[0]+';crop');for(const [w,h] of [[1000,600],[600,1000],[512,512]])for(const z of [1,2,3])for(const x of [-1,0,1])for(const y of [-1,0,1]){const r=fn(w,h,z,x,y);assert.ok(r.sx>=0&&r.sy>=0&&r.sx+r.side<=w+1e-8&&r.sy+r.side<=h+1e-8);assert.ok(r.side>0)}});
test('compression and mobile controls declared',()=>{assert.match(code,/canvas\.toBlob/);assert.match(code,/300\*1024/);assert.match(html,/width="512" height="512"/);assert.match(html,/type="file"/);assert.match(html,/aria-live="polite"/)});
test('avatar file signatures distinguish supported containers before image decoding',()=>{
  const detect=vm.runInNewContext(code.slice(code.indexOf('function avatarImageType'),code.indexOf("$('file').addEventListener"))+';avatarImageType');
  for(const [hex,type] of [
    ['ffd8ff','image/jpeg'],['89504e470d0a1a0a','image/png'],
    ['524946460000000057454250','image/webp'],['524946460000000057415645',null],
    ['89504e47',null],['',null],['3c737667',null]
  ]) assert.equal(detect(Buffer.from(hex,'hex')),type);
});
test('both offline entry points embed the checked avatar editor',()=>{
  for(const file of ['social-profile-v498.html','preview-social-v50.html']){
    const parent=readFileSync(new URL(file,import.meta.url),'utf8');
    const editors=JSON.parse(parent.match(/^const embeddedEditors564=(.+);$/m)[1]);
    assert.equal(editors['profile-photo-v496.html'],html);
  }
});
test('a mislabeled file is rejected by the selection handler before creating a preview URL',async()=>{
  const start=code.indexOf('function avatarImageType');
  const handlers=code.slice(start,code.indexOf("for(const id of ['zoom','x','y'])"));
  const file=new Blob(['synthetic text'],{type:'image/png'});
  let select,created=false;
  const elements={file:{files:[file],addEventListener:(_,fn)=>{select=fn}},save:{},controls:{},status:{}};
  vm.runInNewContext('let generation=0,image=null;'+handlers,{
    $:id=>elements[id],pointers:new Set(),clearSaved(){},placeholder(){},
    URL:{createObjectURL(){created=true;}}
  });
  await select();
  assert.equal(created,false);
  assert.equal(elements.save.disabled,true);
  assert.match(elements.status.textContent,/contenu du fichier/);
});
