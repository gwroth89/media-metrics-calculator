import test from 'node:test';
import assert from 'node:assert/strict';
import {parse,GROUPS,evaluate,formula,withBase,copyName,pickBase,warnings} from '../src/metrics.js';
const all=GROUPS.flatMap(g=>g[1]),get=n=>all.find(m=>m[0]===n);
const v={spend:5000,impr:1e6,clicks:12000,conv:360,rev:18000,reach:250000,aud:2e6,views:300000,done:120000,eng:20000,viewable:650000};
const want={CPM:'$5.00',CPC:'$0.42',CPA:'$13.89',CPE:'$0.25',CTR:'1.20%','Conversion rate':'0.036%','Engagement rate':'2.00%',Viewability:'65.00%',ROAS:'3.60x',ROI:'260.00%',AOV:'$50.00','Revenue per click':'$1.50',Reach:'12.50%',Frequency:'4.00',GRPs:'50.00',CPP:'$100.00','View rate':'30.00%','Completion rate':'40.00%',CPV:'$0.0167',CPCV:'$0.0417',vCPM:'$7.69'};
test('every metric has a worked example',()=>assert.deepEqual(all.map(m=>m[0]).sort(),Object.keys(want).sort()));
for(const k in want) test(k,()=>assert.equal(evaluate(get(k),v).out,want[k]));
test('missing, zero and invalid inputs give a reason',()=>{
  assert.equal(evaluate(get('CPM'),{spend:5,impr:null}).why,'Needs impressions');
  assert.equal(evaluate(get('CPM'),{spend:5,impr:0}).why,'Impressions are 0');
  assert.equal(evaluate(get('CPM'),{spend:5,impr:null},{impr:true}).why,'Check impressions');
});
test('number entry',()=>{
  for(const [s,n] of [['$7,325.50',7325.5],['1.84m',1.84e6],['250k',250000],['.5',.5]]) assert.equal(parse(s).v,n);
  for(const s of ['abc','1,2','-4','1e5']) assert.ok(parse(s).err,s);
  assert.ok(parse('1.5',true).err);
  assert.deepEqual(parse(''),{v:null,err:''});
});
const cvr=get('Conversion rate');
test('conversion rate per base',()=>{
  assert.equal(evaluate(withBase(cvr,'impr'),v).out,'0.036%');
  assert.equal(evaluate(withBase(cvr,'clicks'),v).out,'3.00%');
  assert.equal(formula(withBase(cvr,'impr')),'Conversions ÷ impressions × 100');
  assert.equal(formula(withBase(cvr,'clicks')),'Conversions ÷ clicks × 100');
});
test('conversion rate reasons per base',()=>{
  assert.equal(evaluate(withBase(cvr,'impr'),{conv:360,impr:null}).why,'Needs impressions');
  assert.equal(evaluate(withBase(cvr,'impr'),{conv:360,impr:0}).why,'Impressions are 0');
  assert.equal(evaluate(withBase(cvr,'clicks'),{conv:360,clicks:0}).why,'Clicks are 0');
  assert.equal(evaluate(withBase(cvr,'impr'),{conv:360,impr:1e6,clicks:null}).out,'0.036%');
});
test('withBase leaves other rows alone',()=>assert.equal(withBase(get('CTR'),'clicks'),get('CTR')));
test('copyName',()=>{
  assert.equal(copyName(withBase(cvr,'impr')),'Conversion rate (from impressions)');
  assert.equal(copyName(withBase(cvr,'clicks')),'Conversion rate (from clicks)');
  assert.equal(copyName(get('CPM')),'CPM');
});
test('pickBase',()=>{
  assert.equal(pickBase('clicks'),'clicks');
  for(const x of [undefined,'x',null]) assert.equal(pickBase(x),'impr');
});
test('warnings per base',()=>{
  const clickWarn='Conversions are higher than clicks. That can happen with view-through conversions; otherwise check both numbers.';
  const imprWarn='Conversions are higher than impressions. Check both numbers.';
  const vt={...v,conv:20000,clicks:12000};
  assert.ok(!warnings(vt,'impr').some(w=>w.startsWith('Conversions')));
  assert.ok(warnings(vt,'clicks').includes(clickWarn));
  assert.ok(warnings({...v,conv:2e6},'impr').includes(imprWarn));
  assert.deepEqual(warnings(v,'impr'),[]);
});
