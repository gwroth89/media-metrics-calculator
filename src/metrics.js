// Number entry, metric definitions and formulas. No page code here.
// Returns {v:number|null, err:string}. Blank is v:null with no error.
export const parse=(s,whole)=>{
  s=s.trim(); if(!s) return {v:null,err:''};
  if(/^[-−(]/.test(s)) return {v:null,err:"Can't be negative"};
  const m=s.replace(/^[$€£¥₹]\s*/,'').match(/^(\d{1,3}(?:,\d{3})+(?:\.\d*)?|\d+(?:\.\d*)?|\.\d+)\s*([kmb]?)$/i);
  if(!m) return {v:null,err:'Enter a number, like 12,500'};
  let v=parseFloat(m[1].replace(/,/g,''))*({k:1e3,m:1e6,b:1e9}[m[2].toLowerCase()]||1);
  if(v>1e15) return {v:null,err:'That number is too large'};
  if(whole){ if(Math.abs(v-Math.round(v))>1e-6) return {v:null,err:'Use a whole number'}; v=Math.round(v); }
  return {v,err:''};
};
export const FIELDS=[['spend','Spend','5,000'],['impr','Impressions','1,000,000'],['clicks','Clicks','12,000'],['conv','Conversions','360'],['rev','Revenue','18,000'],['reach','People reached','250,000'],['aud','Target audience size','2,000,000'],['views','Video views','300,000'],['done','Completed views','120,000'],['eng','Engagements','20,000'],['viewable','Viewable impressions','650,000']];
export const NAME=Object.fromEntries(FIELDS.map(f=>[f[0],f[1]]));
// [short name, long name, numerator, denominator, multiplier, format, formula in words]; ROI is the one special case
export const GROUPS=[
 ['Cost',[
  ['CPM','cost per 1,000 impressions','spend','impr',1000,'money'],
  ['CPC','cost per click','spend','clicks',1,'money'],
  ['CPA','cost per conversion','spend','conv',1,'money'],
  ['CPE','cost per engagement','spend','eng',1,'money']]],
 ['Response',[
  ['CTR','click-through rate','clicks','impr',100,'pct'],
  ['Conversion rate','from impressions','conv','impr',100,'pct'],
  ['Engagement rate','from impressions','eng','impr',100,'pct']]],
 ['Return',[
  ['ROAS','return on ad spend','rev','spend',1,'x'],
  ['ROI','on media spend only','rev','spend',100,'pct','(Revenue − spend) ÷ spend × 100'],
  ['AOV','average order value','rev','conv',1,'money'],
  ['Revenue per click','','rev','clicks',1,'money']]],
 ['Reach',[
  ['Reach','share of target audience','reach','aud',100,'pct'],
  ['Frequency','average exposures per person','impr','reach',1,'num'],
  ['GRPs','gross rating points','impr','aud',100,'num'],
  ['CPP','cost per rating point','spend','aud',1,'money','Spend ÷ (impressions ÷ target audience size × 100)']]],
 ['Video',[
  ['View rate','from impressions','views','impr',100,'pct'],
  ['Completion rate','from views','done','views',100,'pct'],
  ['CPV','cost per view','spend','views',1,'money'],
  ['CPCV','cost per completed view','spend','done',1,'money']]],
 ['Viewability',[
  ['Viewability','share of impressions seen','viewable','impr',100,'pct'],
  ['vCPM','cost per 1,000 viewable impressions','spend','viewable',1000,'money']]]
];
export const NEEDS={CPP:['spend','impr','aud']}, ZERO={CPP:['impr','aud']};
export const calc=(m,v)=>m[0]==='ROI'?(v.rev-v.spend)/v.spend*100:m[0]==='CPP'?v.spend/(v.impr/v.aud*100):v[m[2]]/v[m[3]]*m[4];
export const low=s=>s[0].toLowerCase()+s.slice(1);
export const formula=m=>m[6]||`${NAME[m[2]]} ÷ ${low(NAME[m[3]])}${m[4]>1?' × '+m[4].toLocaleString('en-US'):''}`;
export const num=(n,d=2)=>{const a=Math.abs(n);return (a>0&&a<.1?n.toLocaleString('en-US',{maximumSignificantDigits:3,minimumSignificantDigits:2}):n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})).replace('-','−')};
export const show=(n,f,currency='USD')=>{
  if(f==='money'){const s=new Intl.NumberFormat('en-US',{style:'currency',currency,currencyDisplay:'narrowSymbol'}).formatToParts(0).find(p=>p.type==='currency').value;return (n<0?'−':'')+s+num(Math.abs(n))}
  return num(n)+(f==='pct'?'%':f==='x'?'x':'');
};
// Works out one metric. Returns {out} on success, or {why} explaining what is missing.
// v holds the parsed values (null when blank); bad flags fields that failed to parse.
export const evaluate=(m,v,bad={},currency='USD')=>{
  const need=NEEDS[m[0]]||[m[2],m[3]],zero=ZERO[m[0]]||[m[3]];
  const b=need.find(i=>bad[i]),miss=need.filter(i=>v[i]===null||v[i]===undefined),z=zero.find(i=>v[i]===0);
  if(b) return {out:'–',why:'Check '+low(NAME[b])};
  if(miss.length) return {out:'–',why:'Needs '+miss.map(i=>low(NAME[i])).join(' and ')};
  if(z) return {out:'–',why:NAME[z]+(/s$/.test(NAME[z])?' are 0':' is 0')};
  return {out:show(calc(m,v),m[5],currency),why:'',ok:true};
};
// Conversion rate can be counted from impressions (default: third-party served media) or from clicks.
export const DEFAULT_BASE='impr';
export const pickBase=x=>x==='impr'||x==='clicks'?x:DEFAULT_BASE;
export const withBase=(m,base)=>m[0]==='Conversion rate'?[m[0],'from '+low(NAME[base]),m[2],base,...m.slice(4)]:m;
export const copyName=m=>m[0]==='Conversion rate'?`${m[0]} (${m[1]})`:m[0];
// Inputs that can't both be right. v holds parsed values (null when blank).
export const warnings=(v,base)=>{
  const over=(a,b,t)=>v[a]!=null&&v[b]!=null&&v[a]>v[b]?[t]:[];
  return [...over('clicks','impr','Clicks are higher than impressions. Check both numbers.'),
   ...(base==='impr'?over('conv','impr','Conversions are higher than impressions. Check both numbers.')
     :over('conv','clicks','Conversions are higher than clicks. That can happen with view-through conversions; otherwise check both numbers.')),
   ...over('reach','impr','People reached is higher than impressions, which is not possible.'),
   ...over('reach','aud','People reached is higher than the target audience size, which is not possible.'),
   ...over('done','views','Completed views are higher than video views, which is not possible.'),
   ...over('views','impr','Video views are higher than impressions. Check both numbers.'),
   ...over('viewable','impr','Viewable impressions are higher than impressions, which is not possible.')];
};
