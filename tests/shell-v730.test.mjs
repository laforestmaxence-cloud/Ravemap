import {test} from 'node:test';
import assert from 'node:assert/strict';
import shell from '../ravemap-v730-shell.js';
const cats={music:{short:'Musique',label:'Concerts et musique',icon:'🎵'},nature:{short:'Nature',label:'Sorties nature',icon:'🌳'}};
test('V730 all categories and partial selection are distinguished',()=>{assert.deepEqual(shell.quickRows(cats,new Set(['music','nature'])).map(r=>r.active),[true,false,false]);assert.deepEqual(shell.quickRows(cats,new Set(['nature'])).map(r=>r.active),[false,false,true]);assert.deepEqual(shell.quickRows(cats,new Set()).map(r=>r.active),[false,false,false]);});
test('V730 keeps complete accessible category labels and stable order',()=>{assert.deepEqual(shell.quickRows(cats,new Set(['music'])).map(r=>[r.id,r.name]),[['all','Toutes les catégories'],['music','Concerts et musique'],['nature','Sorties nature']]);});
test('V730 Ember Noir default preserves explicitly selected themes',()=>{for(const t of ['dark','light','sunset'])assert.equal(shell.initialTheme(t),t);for(const t of [undefined,null,'','broken'])assert.equal(shell.initialTheme(t),'dark');});
