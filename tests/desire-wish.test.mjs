import {test} from 'node:test';import assert from 'node:assert/strict';import {aggregate} from '../desire-wish.mjs';
const w={owner:'a',geoId:'FR-123',category:'art',consent:true,withdrawn:false,expires:200};
test('unique interest per owner and geography without personal fields',()=>assert.deepEqual(aggregate([w,w,{...w,owner:'b',email:'private'}],100),[{geoId:'FR-123',category:'art',count:2,status:'interest_only'}]));
test('withdrawn expired or nonconsenting wishes excluded',()=>assert.deepEqual(aggregate([{...w,withdrawn:true},{...w,expires:100},{...w,consent:false}],100),[]));
test('different places and categories never merged',()=>assert.equal(aggregate([w,{...w,geoId:'FR-456'},{...w,category:'music'}],100).length,3));
