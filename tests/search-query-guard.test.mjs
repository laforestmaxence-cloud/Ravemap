import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const js=readFileSync(new URL('../search-v290.js',import.meta.url),'utf8');
const extract=(text,name)=>text.match(new RegExp(`function ${name}\\(value\\)\\{[\\s\\S]*?\\n\\}`))?.[0];
const norm=extract(html,'normalize'), guard=extract(js,'searchableQuery');
assert.ok(norm && guard);
const searchable=runInNewContext(norm+'\n'+guard+';searchableQuery');
test('punctuation, emoji and orphan marks do not become broad searches',()=>{
 for(const value of ['!!','🎵🎪','\u0301\u0301',' — ',null,'','  '])assert.equal(searchable(value),false);
});
test('French accents and non-Latin queries remain searchable',()=>{
 for(const value of ['été','東京','موسيقى','नमस्ते','한글','Αθήνα','2027'])assert.equal(searchable(value),true);
});
test('the existing two-character threshold remains unchanged',()=>{
 assert.equal(searchable('a'),false);assert.equal(searchable('  a '),false);assert.equal(searchable('ab'),true);
});
