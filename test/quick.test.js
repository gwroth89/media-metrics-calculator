import test from 'node:test';
import assert from 'node:assert/strict';
import {solve,parseRate,rough,withSuffix} from '../src/quick.js';

test('meeting example: 5% CTR on 50M impressions',()=>{
  const r=solve({impr:50e6,ctr:5},'impr');
  assert.equal(r.values.clicks,2.5e6);
  assert.ok(r.derived.has('clicks'));
});
test('chain through shared numbers',()=>{
  const r=solve({spend:1e5,cpm:8,ctr:.1},'impr');
  assert.equal(r.values.impr,12.5e6);
  assert.ok(Math.abs(r.values.clicks-12500)<1e-6);
  assert.ok(r.derived.has('impr')&&r.derived.has('clicks'));
});
test('solves any one of three',()=>{
  assert.equal(solve({spend:1e5,impr:12.5e6},'impr').values.cpm,8);
  assert.equal(solve({cpm:8,impr:12.5e6},'impr').values.spend,1e5);
});
test('typed values stay; disagreement is reported',()=>{
  const r=solve({spend:1e5,cpm:8,impr:10e6},'impr');
  assert.equal(r.values.impr,10e6);
  assert.equal(r.values.cpm,8);
  assert.equal(r.conflicts.cpm,10);
});
test('routes that disagree',()=>{
  const r=solve({spend:1e5,cpm:8,clicks:1000,ctr:1},'impr');
  assert.ok(Math.abs(r.conflicts.ctr-.008)<1e-9);
});
test('within 1% is not a conflict',()=>{
  assert.equal(solve({spend:1e5,cpm:8.05,impr:12.5e6},'impr').conflicts.cpm,undefined);
});
test('zero never divides',()=>{
  const a=solve({impr:0,ctr:5},'impr'),b=solve({spend:100,cpm:0},'impr');
  assert.equal(a.values.clicks,undefined);
  assert.equal(b.values.impr,undefined);
  for(const r of [a,b]) assert.ok(Object.values(r.values).every(Number.isFinite));
});
test('conversion base',()=>{
  assert.equal(solve({clicks:1000,cvr:2},'clicks').values.conv,20);
  assert.equal(solve({clicks:1000,cvr:2},'impr').values.conv,undefined);
});
test('parseRate',()=>{
  assert.equal(parseRate('5%').v,5);
  assert.equal(parseRate('0.1').v,.1);
  assert.equal(parseRate('5 %').v,5);
  assert.ok(parseRate('abc').err);
});
test('rough',()=>{
  for(const [n,s] of [[2.5e6,'2.5M'],[12500,'12.5k'],[840,'840'],[1234,'1.23k'],[1.5e9,'1.5B']]) assert.equal(rough(n,'count'),s);
  for(const [n,s] of [[8,'$8.00'],[.42,'$0.42'],[12500,'$12.5k'],[1.25e6,'$1.25M']]) assert.equal(rough(n,'money'),s);
  assert.equal(rough(.036,'pct'),'0.036%');
});
test('withSuffix',()=>{
  assert.equal(withSuffix('50','m'),'50m');
  assert.equal(withSuffix('50m','k'),'50k');
  assert.equal(withSuffix('$1.5','M'),'$1.5m');
  assert.equal(withSuffix('1,200 K','b'),'1,200b');
  assert.equal(withSuffix('','m'),'');
});
test('worked-out money has no false cents from $1,000 up',()=>{
  assert.equal(rough(4320,'money'),'$4.32k');
  assert.equal(rough(4321.99,'money'),'$4.32k');
  assert.equal(rough(999.5,'money'),'$999.50');
});
