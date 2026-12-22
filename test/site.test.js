// Checks that the page is safe to host publicly: self-contained, CSP-ready, subpath-friendly.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {LEVELS} from '../src/significance.js';
const root=fileURLToPath(new URL('..',import.meta.url));
export const read=p=>readFileSync(root+p,'utf8');
const html=read('index.html'),css=read('src/styles.css'),app=read('src/app.js');

test('csp meta is present and exact',()=>{
  assert.ok(html.includes(`<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'">`));
  assert.ok(html.includes('<meta name="referrer" content="no-referrer">'));
});
test('no inline styles',()=>{
  assert.doesNotMatch(html,/style=/);
  assert.doesNotMatch(app,/style=/);
});
test('no third-party urls',()=>{
  for(const s of [html,css,app]) assert.doesNotMatch(s,/https?:\/\//);
});
test('no root-absolute paths',()=>{
  for(const s of [html,css]) assert.doesNotMatch(s,/(href|src)="\/|url\(["']?\//);
});
test('fonts exist',()=>{
  const urls=[...css.matchAll(/url\(["']?([^"')]+)/g)].map(m=>m[1]);
  assert.ok(urls.length>=4,'expected @font-face urls');
  for(const u of urls) assert.ok(existsSync(root+'src/'+u),u);
});
test('storage key is app-specific',()=>assert.ok(app.includes("KEY='media-metrics-calculator:v1'")));
test('deploy is gated on tests',()=>{
  const p='.github/workflows/pages.yml';
  assert.ok(existsSync(root+p),p+' missing');
  const y=read(p);
  assert.match(y,/on:\s*\n\s*push:\s*\n\s*branches:\s*\[\s*main\s*\]/);
  assert.match(y,/permissions:[\s\S]*pages:\s*write[\s\S]*id-token:\s*write/);
  const jobs=y.split(/\n  (?=[\w-]+:\s*\n)/);
  const test=jobs.find(j=>/^test:/.test(j)),deploy=jobs.find(j=>/^deploy:/.test(j));
  assert.ok(test&&/node --test/.test(test),'test job must run node --test');
  assert.ok(deploy&&/needs:\s*test/.test(deploy),'deploy must need test');
  assert.match(deploy,/actions\/deploy-pages/);
});
test('switch markup is shared',()=>{
  assert.ok(app.includes("seg('base-m')")&&app.includes("seg('base-s')"),'one seg() generator used for both views');
  assert.ok(html.includes('id="f-base"'));
});
test('motion respects reduced-motion',()=>assert.match(css,/prefers-reduced-motion:\s*reduce/));
test('every level moves the band',()=>{
  for(const [l] of LEVELS) assert.ok(css.includes(`#lvl${l}:checked`),'no band rule for '+l);
  assert.ok(app.includes('class="lvs"')&&app.includes('class="band"'));
});
test('level rows are forced to equal height',()=>{
  // The band is 1/5 of .lvs and moves in whole-row steps, so one wrapped row would misplace it.
  assert.match(css,/\.lvs\{[^}]*display:grid[^}]*grid-auto-rows:1fr/);
});
test('quick check view exists',()=>{
  assert.ok(html.includes('id="v-quick"')&&html.includes('href="#quick"'));
  assert.ok(app.includes("seg('base-q')")&&app.includes("'#quick'"));
});
