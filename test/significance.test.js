import test from 'node:test';
import assert from 'node:assert/strict';
import {LEVELS,pval,score,interval} from '../src/significance.js';
const near=(a,b,e)=>assert.ok(Math.abs(a-b)<=e,`${a} is not within ${e} of ${b}`);
test('p-values match the normal table',()=>{for(const [l,c] of LEVELS) near(pval(c),1-l/100,1e-6)});
test('z-test worked example: 600 vs 675 clicks on 50,000 impressions each',()=>{
  const z=score(600,50000,675,50000,0);near(z,2.114,.001);near(pval(z),.0345,.0001);
});
test('score interval for 48/80 vs 56/70',()=>{const [a,b]=interval(48,80,56,70,1.959964);near(a,.053,.001);near(b,.338,.001)});
test('swapping versions mirrors the interval',()=>{
  const a=interval(50,1000,80,1000,1.96),b=interval(80,1000,50,1000,1.96);near(a[0],-b[1],1e-9);near(a[1],-b[0],1e-9);
});
test('the interval excludes zero exactly when the test is significant',()=>{
  for(const [xa,na,xb,nb] of [[600,50000,675,50000],[0,1000,10,1000],[2,30,4,40],[360,12000,300,9000],[80,1000,50,1000]])
    for(const [,c] of LEVELS){const [lo,hi]=interval(xa,na,xb,nb,c);assert.equal(lo>0||hi<0,Math.abs(score(xa,na,xb,nb,0))>c)}
});
