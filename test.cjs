'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {analyze,unionLength}=require('./engine.js');
const demo='1,-,root,10,110\n2,1,db,20,70\n3,1,db,50,100';
test('union handles overlaps and nesting',()=>assert.equal(unionLength([[4,8],[1,6],[2,3],[9,11]]),9));
test('overlap is subtracted once',()=>assert.equal(analyze(demo,10).ordered[0].self,20));
test('shared service aggregates work',()=>assert.deepEqual(analyze(demo,10).services[0],{service:'db',self:100}));
test('concurrent spans include root',()=>assert.equal(analyze(demo,10).peak,3));
test('touching intervals do not overlap',()=>assert.equal(analyze(demo.replace('50,100','70,100'),50).peak,2));
test('order independent and nonzero origin',()=>assert.equal(analyze(demo.split('\n').reverse().join('\n'),200).duration,100));
test('invalid trees fail',()=>{
  for(const bad of ['a,-,X,0,100','a,1,X,0,120','a,x,X,10,20','a,a,X,10,20','2,1,X,10,20'])
    assert.throws(()=>analyze(demo+'\n'+bad,100));
});
test('sweep counts integrate to summed work',()=>{
  const r=analyze(demo,100);
  assert.equal(r.profile.reduce((s,p)=>s+(p.end-p.start)*p.active,0),200);
});
