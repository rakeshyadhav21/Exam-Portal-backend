import test from 'node:test';
import assert from 'node:assert/strict';
import {pagination,pageInfo} from './pagination.js';
import {areResultsVisible} from './results.js';

test('pagination applies safe page and limit bounds',()=>{
 assert.deepEqual(pagination({page:'2',limit:'500'}),{page:2,limit:100,skip:100});
 assert.deepEqual(pagination({page:'-4',limit:'0'}),{page:1,limit:20,skip:0});
});
test('pageInfo calculates page count',()=>{
 assert.deepEqual(pageInfo(41,2,20),{total:41,page:2,limit:20,pages:3});
});
test('manual results stay private until released',()=>{
 assert.equal(areResultsVisible({resultRelease:'manual',resultsPublished:false}),false);
 assert.equal(areResultsVisible({resultRelease:'manual',resultsPublished:true}),true);
});
test('immediate and scheduled result policies',()=>{
 assert.equal(areResultsVisible({resultRelease:'immediate'}),true);
 assert.equal(areResultsVisible({resultRelease:'scheduled',endAt:'2026-12-10T00:00:00.000Z'},new Date('2026-12-11T00:00:00.000Z')),true);
 assert.equal(areResultsVisible({resultRelease:'scheduled',endAt:'2026-12-12T00:00:00.000Z'},new Date('2026-12-11T00:00:00.000Z')),false);
});
