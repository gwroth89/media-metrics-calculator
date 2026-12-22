// Checks that the page is safe to host publicly: self-contained, CSP-ready, subpath-friendly.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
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
