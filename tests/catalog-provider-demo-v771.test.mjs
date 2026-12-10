import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {generateProviderDemo771} from '../catalog-provider-demo-v771.mjs';
const generated=generateProviderDemo771();
test('browser data is exactly reproduced by the offline provider review pipeline',()=>{const c={};runInNewContext(readFileSync('catalog-provider-demo-v771.js','utf8'),c);assert.equal(JSON.stringify(c.RaveMapProviderDemo771),JSON.stringify(generated));});
test('only three nonconflicting synthetic drafts are displayed; missing coordinates remain missing',()=>{assert.equal(generated.events.length,3);assert.equal(generated.events.filter(e=>e.venues.latitude!==null&&e.venues.longitude!==null).length,2);assert.equal(generated.reviewCount,2);assert.equal(generated.conflictingIdentities,1);assert.equal(generated.replayedIdentities,1);assert.ok(generated.events.every(e=>e.synthetic&&e.admission==='review-only'&&e.publicationAllowed===false&&e.photoRights===false&&e.title.startsWith('[FICTIF]')&&!e.ticket_url));assert.equal(generated.publicationAllowed,false);assert.equal(generated.providerAdmission,false);assert.equal(generated.photoRights,false);});
