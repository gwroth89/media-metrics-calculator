// Page wiring: reads inputs, draws results, remembers entries in this browser.
import {parse,FIELDS,NAME,GROUPS,formula,evaluate,num,low,DEFAULT_BASE,pickBase,withBase,copyName,warnings} from './metrics.js';
import {LEVELS,pval,score,interval} from './significance.js';
import {QTY,RATES,cardsFor,solve,parseRate,rough,withSuffix} from './quick.js';

const $=i=>document.getElementById(i);
// Position chart marks through el.style: the CSP blocks inline style attributes but allows the CSSOM.
const place=root=>{for(const n of root.querySelectorAll('[data-l]')){n.style.left=n.dataset.l+'%';if(n.dataset.wd)n.style.width=n.dataset.wd+'%'}};
// Conversions counted from impressions or clicks: one setting, a switch in each view.
let base=DEFAULT_BASE;
const seg=name=>`<span class="seg" role="radiogroup" aria-label="Conversions counted from">${[['impr','Impressions'],['clicks','Clicks']].map(([v,t])=>`<label><input type="radio" name="${name}" value="${v}">${t}</label>`).join('')}</span>`;
const syncBase=()=>{for(const n of ['base-m','base-s','base-q'])document.querySelector(`[name="${n}"][value="${base}"]`).checked=true};
// ---------- metrics ----------
const field=([id,label,val])=>`<div class="f"><label for="${id}" id="l-${id}">${label}</label><input type="text" inputmode="text" autocomplete="off" spellcheck="false" id="${id}" value="${val}" aria-describedby="e-${id}"><small id="e-${id}"></small></div>`;
$('fields').innerHTML=FIELDS.map(field).join('');
$('groups').innerHTML=GROUPS.map(([g,ms])=>`<section><h3>${g}</h3>${ms.map(m=>`<div class="m"><div><b>${m[0]}</b>${m[0]==='Conversion rate'?seg('base-m'):m[1]?`<span>${m[1][0].toUpperCase()+m[1].slice(1)}</span>`:''}<span data-f="${m[0]}">${formula(m)}</span></div><div><div class="val" data-m="${m[0]}"></div><span data-w="${m[0]}" class="tr-right"></span></div></div>`).join('')}</section>`).join('');
const read=(id,whole)=>{const r=parse($(id).value,whole),e=$('e-'+id);e.textContent=r.err;$(id).setAttribute('aria-invalid',!!r.err);return r};
let lines=[];
const metrics=()=>{
  const v={},bad={};
  for(const [id] of FIELDS){const r=read(id,id!=='spend'&&id!=='rev'&&id!=='conv');v[id]=r.v;bad[id]=!!r.err}
  lines=[];
  for(const [,ms] of GROUPS) for(const m of ms){
    const mb=withBase(m,base),{out,why,ok}=evaluate(mb,v,bad,$('cur').value);
    if(ok) lines.push([copyName(mb),out,formula(mb)]);
    document.querySelector(`[data-f="${m[0]}"]`).textContent=formula(mb);
    const el=document.querySelector(`[data-m="${m[0]}"]`);el.textContent=out;el.classList.toggle('none',out==='–');
    document.querySelector(`[data-w="${m[0]}"]`).textContent=why;
  }
  const w=warnings(v,base);
  $('warn').hidden=!w.length;const html=w.map(t=>`<li>${t}</li>`).join('');if($('warn').innerHTML!==html)$('warn').innerHTML=html;
  $('ex').hidden=!FIELDS.every(f=>$(f[0]).value===f[2]);
  $('b-copy').disabled=!lines.length;
};
// ---------- significance ----------
const SF=[['an','','50,000'],['ax','','600'],['bn','','50,000'],['bx','','675']];
$('f-base').insertAdjacentHTML('beforeend',seg('base-s'));
$('fa').innerHTML=SF.slice(0,2).map(field).join('');$('fb').innerHTML=SF.slice(2).map(field).join('');
$('levels').innerHTML='<div class="lvs">'+LEVELS.map(([l])=>`<label class="lv" id="r${l}"><span><input type="radio" name="lvl" id="lvl${l}" value="${l}"${l===95?' checked':''}>${l}%</span><div class="tr"></div><span class="rg"></span><span class="sg"></span></label>`).join('')+'<span class="band" aria-hidden="true"></span></div><div class="lv ax" id="axis" aria-hidden="true"><span></span><div class="tr"></div><span class="rg"></span><span></span></div>';
const level=()=>+document.querySelector('[name=lvl]:checked').value;
const sig=()=>{
  const ctr=$('kind').value==='ctr',N=ctr||base==='impr'?'Impressions':'Clicks',X=ctr?'Clicks':'Conversions',R=ctr?'CTR':'conversion rate';
  $('f-base').hidden=ctr;
  for(const s of 'ab'){$('l-'+s+'n').textContent=N;$('l-'+s+'x').textContent=X}
  $('sex').hidden=!SF.every(f=>$(f[0]).value===f[2]);
  const r={};let stop='';
  for(const [id] of SF){r[id]=read(id,true);if(r[id].err)stop='Fix the highlighted number to see a result.'}
  for(const s of 'ab'){const n=r[s+'n'],x=r[s+'x'];
    if(n.v===0){$('e-'+s+'n').textContent='Must be more than 0';$(s+'n').setAttribute('aria-invalid',true);stop='Fix the highlighted number to see a result.'}
    else if(n.v!==null&&x.v!==null&&x.v>n.v){$('e-'+s+'x').textContent=`Can't be more than ${low(N)}`;$(s+'x').setAttribute('aria-invalid',true);stop='Fix the highlighted number to see a result.'}}
  if(!stop&&SF.some(([i])=>r[i].v===null))stop=`Enter ${low(N)} and ${low(X)} for both versions.`;
  const na=r.an.v,xa=r.ax.v,nb=r.bn.v,xb=r.bx.v;
  if(!stop&&xa+xb===0)stop=`Neither version has any ${low(X)} yet, so there is nothing to compare.`;
  if(!stop&&xa===na&&xb===nb)stop='Both versions are at 100%, so there is nothing to compare.';
  const L=level();
  for(const [l] of LEVELS)$('r'+l).classList.toggle('on',l===L);
  $('kpis').hidden=!!stop;$('axis').hidden=!!stop;
  if(stop){$('verdict').textContent='No result yet';$('why').textContent=stop;
    for(const [l] of LEVELS){const e=$('r'+l);e.querySelector('.tr').innerHTML='';e.querySelector('.rg').textContent='';e.querySelector('.sg').textContent=''}return}
  const pa=xa/na,pb=xb/nb,z=score(xa,na,xb,nb,0),p=pval(z),crit=LEVELS.find(l=>l[0]===L)[1],ok=Math.abs(z)>crit;
  const pool=(xa+xb)/(na+nb),few=Math.min(na,nb)*Math.min(pool,1-pool)<5;
  const pt=p<.0001?'less than 0.01%':'about '+(p*100).toLocaleString('en-US',{maximumSignificantDigits:p<.01?2:3})+'%';
  $('verdict').textContent=ok?`${z>0?'B':'A'} has the higher ${R}, significant at ${L}% confidence`:`No significant difference at ${L}% confidence`;
  $('why').textContent=(pa===pb?`Both versions have the same ${R}.`:`If A and B truly performed the same, a gap this big would appear by chance ${pt} of the time.`)+(few?` There are too few ${low(X)} here for a reliable answer. Collect more data before you act on it.`:'');
  const pc=n=>num(n*100)+'%',sg=n=>(n>0?'+':'');
  $('kpis').innerHTML=[['A '+R,pc(pa)],['B '+R,pc(pb)],['Relative lift, B over A',pa?sg(pb-pa)+num((pb/pa-1)*100,1)+'%':'–'],['p-value',p<.0001?'< 0.0001':p.toFixed(4)],['z-score',num(z)]].map(k=>`<div><span>${k[0]}</span><div class="val">${k[1]}</div></div>`).join('');
  const ci=LEVELS.map(([l,c])=>[l,c,...interval(xa,na,xb,nb,c).map(d=>d*100)]);
  let lo=Math.min(0,...ci.map(c=>c[2])),hi=Math.max(0,...ci.map(c=>c[3]));const pad=(hi-lo)*.06;lo-=pad;hi+=pad;
  const at=x=>(x-lo)/(hi-lo)*100,wid=ci[3][3]-ci[3][2],dg=Math.max(1,Math.min(6,2-Math.floor(Math.log10(wid)))),f=(n,d=dg)=>{const t=n.toFixed(d);return (+t>0?'+':'')+(+t===0?(0).toFixed(d):t).replace('-','−')};
  for(const [l,c,a,b] of ci){const e=$('r'+l);
    const tr=e.querySelector('.tr');tr.innerHTML=`<s data-l="${at(0)}"></s><i data-l="${at(a)}" data-wd="${at(b)-at(a)}"></i><u data-l="${at((pb-pa)*100)}"></u>`;place(tr);
    e.querySelector('.rg').textContent=`${f(a)} to ${f(b)}`;
    e.querySelector('.sg').textContent=Math.abs(z)>c?'Significant':'Not significant';}
  const raw=(hi-lo)/3,mag=10**Math.floor(Math.log10(raw)),st=[1,2,5,10].map(k=>k*mag).find(s=>s>=raw),td=Math.max(0,-Math.floor(Math.log10(st)+1e-9));
  let t='';for(let k=Math.ceil(lo/st);k*st<=hi;k++){const x=at(k*st);if(x>5&&x<95||k===0)t+=`<em data-l="${x}">${k?f(k*st,td)+' pts':'0'}</em>`}
  $('axis').querySelector('.tr').innerHTML=t;place($('axis'));
};
// ---------- quick check ----------
// One typed text per quantity or rate; boxes showing the same quantity in different cards stay in step.
let qtext={};
const qkind=k=>k==='spend'?'money':QTY.includes(k)?'count':cardsFor(base).find(c=>c.rate===k).kind;
const qlabel={spend:'Spend',impr:'Impressions',clicks:'Clicks',conv:'Conversions',cpm:'CPM',ctr:'CTR %',cvr:'Rate %',cpc:'CPC',cpa:'CPA'};
const renderQuick=()=>{
  $('qcards').innerHTML=cardsFor(base).map(c=>`<div class="panel qcard"><h3>${c.name}</h3>${c.id==='cvr'?`<div class="qbase"><span class="note">Counted from</span>${seg('base-q')}</div>`:''}${[c.num,c.rate,c.den].map(k=>`<div class="qf"><label for="q-${c.id}-${k}">${qlabel[k]}</label><input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" id="q-${c.id}-${k}" data-q="${k}" aria-describedby="qe-${c.id}-${k}"><small id="qe-${c.id}-${k}"></small></div>`).join('')}<p class="qnote" id="qn-${c.id}" role="status"></p></div>`).join('');
  for(const el of document.querySelectorAll('[data-q]'))el.value=qtext[el.dataset.q]||'';
};
const quick=()=>{
  const typed={},cur=$('cur').value;
  for(const k of [...QTY,...RATES]){
    const r=(RATES.includes(k)?parseRate:parse)(qtext[k]||'');typed[k]=r.v;
    for(const el of document.querySelectorAll(`[data-q="${k}"]`)){el.nextElementSibling.textContent=r.err;el.setAttribute('aria-invalid',!!r.err)}
  }
  const {values,derived,conflicts}=solve(typed,base);
  for(const el of document.querySelectorAll('[data-q]')){const k=el.dataset.q;el.placeholder=derived.has(k)?'≈ '+rough(values[k],qkind(k),cur):''}
  for(const c of cardsFor(base))$('qn-'+c.id).textContent=c.id in conflicts?`These give a ${c.name} of ${rough(conflicts[c.id],c.kind,cur)}`:'';
};
// k/M/B row: the phone number keypad has no letters. One row moves to the focused count or spend box.
// Preventing the press default keeps focus (and the keypad) in the box.
const sfx=document.createElement('div');sfx.className='sfx';sfx.hidden=true;
sfx.innerHTML=[['k','thousand'],['M','million'],['B','billion']].map(([s,w])=>`<button type="button" data-s="${s}" aria-label="Times a ${w}">${s}</button>`).join('');
for(const ev of ['pointerdown','mousedown'])sfx.addEventListener(ev,e=>e.preventDefault());
sfx.addEventListener('click',e=>{const b=e.target.closest('button'),inp=sfx.parentElement?.querySelector('input');if(!b||!inp)return;
  inp.value=withSuffix(inp.value,b.dataset.s);inp.dispatchEvent(new Event('input',{bubbles:true}));inp.focus()});
document.addEventListener('focusin',e=>{const q=e.target.dataset?.q;if(q&&QTY.includes(q)){e.target.closest('.qf').append(sfx);sfx.hidden=false}else if(!sfx.contains(e.target))sfx.hidden=true});
document.addEventListener('focusout',e=>{if(e.target.dataset?.q&&!sfx.contains(e.relatedTarget))sfx.hidden=true});
// ---------- saving, buttons, views ----------
const IDS=[...FIELDS,...SF].map(f=>f[0]).concat('cur','kind'),KEY='media-metrics-calculator:v1';
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({...Object.fromEntries(IDS.map(i=>[i,$(i).value])),lvl:level(),base,qc:qtext}))}catch{}};
try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');for(const i of IDS)if(typeof s[i]==='string'){const o=$(i).value;$(i).value=s[i];if($(i).value!==s[i])$(i).value=o}if(LEVELS.some(l=>l[0]===s.lvl))$('lvl'+s.lvl).checked=true;base=pickBase(s.base);if(s.qc&&typeof s.qc==='object')for(const k of [...QTY,...RATES])if(typeof s.qc[k]==='string')qtext[k]=s.qc[k]}catch{}
renderQuick();syncBase();
const all=()=>{metrics();sig();quick();save()};
let old=null;
// Keep every copy of a shared quick-check number in step. Runs on input and on change (autofill, clear buttons).
const qsync=t=>{const q=t.dataset?.q;if(!q)return;qtext[q]=t.value;for(const el of document.querySelectorAll(`[data-q="${q}"]`))if(el!==t)el.value=t.value};
document.addEventListener('input',e=>{qsync(e.target);
  if(e.target.closest('#fields')&&old){old=null;$('b-clear').textContent='Clear'}all()});
document.addEventListener('change',e=>{qsync(e.target);if(e.target.name?.startsWith('base-')){base=pickBase(e.target.value);renderQuick();syncBase()}all()});
$('b-qclear').onclick=()=>{qtext={};renderQuick();syncBase();all()};
$('b-clear').onclick=()=>{
  if(old){for(const i in old)$(i).value=old[i];old=null}
  else{old=Object.fromEntries(FIELDS.map(f=>[f[0],$(f[0]).value]));for(const i in old)$(i).value='';$('spend').focus()}
  $('b-clear').textContent=old?'Undo clear':'Clear';all()};
$('b-copy').onclick=async()=>{let ok=true;try{await navigator.clipboard.writeText([['Metric','Value','Formula'],...lines].map(l=>l.join('\t')).join('\n'))}catch{ok=false}
  $('b-copy').textContent=ok?'Copied':'Copy was blocked';setTimeout(()=>$('b-copy').textContent='Copy results',1800)};
const view=()=>{const v=location.hash==='#significance'?'significance':location.hash==='#quick'?'quick':'metrics';
  for(const n of ['metrics','significance','quick']){$('v-'+n).hidden=n!==v;n===v?$('t-'+n).setAttribute('aria-current','page'):$('t-'+n).removeAttribute('aria-current')}scrollTo(0,0)};
addEventListener('hashchange',view);view();all();
