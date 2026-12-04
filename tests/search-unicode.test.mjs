import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const normalizers = ['index.html','demo-v475.html'].map(name=>{
  const html = readFileSync(new URL('../'+name,import.meta.url),'utf8');
  const source = html.match(/function normalize\(value\)\{[\s\S]*?\n\}/)?.[0];
  assert.ok(source,name);
  return [name,runInNewContext(source+';normalize')];
});
const cases=[['Été à Séville','ete a seville'],['Cafe\u0301','cafe'],['東京 音楽','東京 音楽'],['МОСКВА','москва'],['नमस्ते','नमस्ते'],['العَرَبِيَّة','العَرَبِيَّة'],['한글','한글'],['Αθήνα','αθήνα'],['  Jazz / 2027 🎵 ','jazz 2027'],[null,'']];
for (const [name,normalize] of normalizers) {
  for (const [input,expected] of cases)
    test(name+' '+JSON.stringify(input),()=>assert.equal(normalize(input),expected));
  test(name+' preserves non-Latin filters',()=>{
    assert.ok(normalize('東京'));
    assert.equal(normalize('Paris').includes(normalize('東京')),false);
  });
}
