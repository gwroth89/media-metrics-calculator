// Quick check: three-number cards (spend, rate, count) that share their counts.
// Type any two in a card and the third is worked out. Typed values are never changed.
import {parse,show} from './metrics.js';

export const QTY=['spend','impr','clicks','conv'];
export const RATES=['cpm','ctr','cvr','cpc','cpa'];

// rate = num ÷ den × k
export const cardsFor=base=>[
  {id:'cpm',name:'CPM',rate:'cpm',num:'spend',den:'impr',k:1000,kind:'money'},
  {id:'ctr',name:'CTR',rate:'ctr',num:'clicks',den:'impr',k:100,kind:'pct'},
  {id:'cvr',name:'Conversion rate',rate:'cvr',num:'conv',den:base,k:100,kind:'pct'},
  {id:'cpc',name:'CPC',rate:'cpc',num:'spend',den:'clicks',k:1,kind:'money'},
  {id:'cpa',name:'CPA',rate:'cpa',num:'spend',den:'conv',k:1,kind:'money'}];

const known=x=>typeof x==='number'&&Number.isFinite(x);

// typed: {key: number|null}. Returns worked-out values, which keys were worked out,
// and, for cards whose three values disagree by more than 1%, the rate the other two imply.
export const solve=(typed,base)=>{
  const values={};for(const k in typed)if(known(typed[k]))values[k]=typed[k];
  const derived=new Set(),cards=cardsFor(base);
  for(let changed=true;changed;){
    changed=false;
    for(const c of cards){
      const n=values[c.num],r=values[c.rate],d=values[c.den];
      const have=[n,r,d].filter(known).length;
      if(have!==2)continue;
      let key,v;
      if(!known(n)){if(d===0)continue;key=c.num;v=r*d/c.k}
      else if(!known(d)){if(r===0)continue;key=c.den;v=n*c.k/r}
      else{if(d===0)continue;key=c.rate;v=n/d*c.k}
      if(!known(v))continue;
      values[key]=v;derived.add(key);changed=true;
    }
  }
  const conflicts={};
  for(const c of cards){
    const n=values[c.num],r=values[c.rate],d=values[c.den];
    if(!known(n)||!known(r)||!known(d)||d===0)continue;
    const implied=n/d*c.k;
    if(Math.abs(implied-r)>.01*Math.abs(r)||(r===0&&implied!==0))conflicts[c.id]=implied;
  }
  return {values,derived,conflicts};
};

// Like parse(), but a trailing % is allowed: "5" and "5%" both mean 5%.
export const parseRate=s=>parse(s.replace(/\s*%\s*$/,''));

const UNITS=[[1e9,'B'],[1e6,'M'],[1e3,'k']];
const roughCount=n=>{
  const a=Math.abs(n);
  for(let i=0;i<UNITS.length;i++){
    const [u,s]=UNITS[i];
    if(a>=u){const v=Number((n/u).toPrecision(3));
      if(Math.abs(v)>=1000&&i>0)return Number((n/UNITS[i-1][0]).toPrecision(3))+UNITS[i-1][1];
      return v+s}
  }
  const v=Number(n.toPrecision(3));
  return Math.abs(v)>=1000?'1k':v.toLocaleString('en-US',{maximumFractionDigits:2});
};
// Display only, rounded the way you'd say it. The app adds the "≈".
export const rough=(n,kind,currency='USD')=>{
  if(kind==='count')return roughCount(n);
  if(kind==='money'){
    if(Math.abs(n)<1e4)return show(n,'money',currency);
    return show(0,'money',currency).replace(/[\d.,]/g,'')+roughCount(n);
  }
  return show(n,'pct');
};
// k/M/B buttons: replace any existing suffix rather than stacking ("50m" + k → "50k").
export const withSuffix=(text,s)=>{const t=text.trim().replace(/\s*[kmb]\s*$/i,'');return t?t+s.toLowerCase():''};
