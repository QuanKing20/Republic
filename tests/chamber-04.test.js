"use strict";
// CHAMBER 04 contracts: People and Courts treatments are an isolated overlay on the Chamber 01 tokens.
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("fs"),path=require("path");
const root=path.join(__dirname,"..");const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const splitTop=s=>{const o=[];let d=0,c="";for(const ch of s){if(ch==="("||ch==="[")d++;if(ch===")"||ch==="]")d--;if(ch===","&&!d){o.push(c);c=""}else c+=ch}o.push(c);return o};
test("every pj.css rule is scoped to body.chm or the mode pill",()=>{
 const css=read("chamber/pj.css").replace(/\/\*[\s\S]*?\*\//g,"");let n=0;
 for(const m of css.matchAll(/(?:^|})\s*([^{}@]+)\{/g)){const sel=m[1].trim();if(!sel)continue;n++;
  for(const one of splitTop(sel))assert.ok(/^(body\.chm|#pj-sw)/.test(one.trim()),"unscoped selector: "+one.trim())}
 assert.ok(n>100,"rules were parsed");
});
test("styles use Chamber tokens only and add no binary assets or imports",()=>{
 const css=read("chamber/pj.css");
 assert.ok(!/@import|url\(/.test(css));
 const hex=[...css.matchAll(/#[0-9a-fA-F]{6}\b/g)].map(m=>m[0].toLowerCase());
 for(const h of hex)assert.ok(["#0c131c","#59554e","#a79f92","#d3cabb","#f4cd85"].includes(h),"off-token colour "+h);
});
test("each of the four treatments exists",()=>{
 const css=read("chamber/pj.css");
 for(const t of ["[data-pp=a]","[data-pp=b]","[data-pc=a]","[data-pc=b]"])assert.ok(css.includes("body.chm"+t),t);
});
test("adapter never touches game state, randomness or saves beyond its own keys",()=>{
 const js=read("chamber/pj.js").replace(/\/\*[\s\S]*?\*\//g,"");
 assert.ok(!/rnd\(|Math\.random|\bG\.|saveText|loadText/.test(js));
 assert.deepEqual([...new Set([...js.matchAll(/republic\.[\w.]+/g)].map(m=>m[0]))].sort(),["republic.chamber04.courts","republic.chamber04.people"]);
 assert.ok(js.includes('"off"'),"Original must stay selectable");
});
test("entry is generated, released CHAMBER 01 files are untouched, production never loads the preview",()=>{
 const e=read("chamber/people-justice.html"),idx=read("index.html");
 assert.ok(e.includes("chamber/pj.css")&&e.includes("chamber/pj.js"));
 assert.ok(e.indexOf("chamber/chamber.js")<e.indexOf("chamber/pj.js"));
 assert.ok(!idx.includes("chamber/"));
 assert.ok(!read("chamber/index.html").includes("pj."),"Chamber 01 entry must not load pj");
});
test("recorded browser checks pass at four desktop sizes",()=>{
 const R=JSON.parse(read("docs/chamber-04/checks.json"));
 assert.deepEqual(Object.keys(R.sizes),["1280x720","1440x900","1920x1080","2560x1440"]);
 assert.equal(R.errors.length,0);
 for(const [s,o] of Object.entries(R.sizes))for(const [k,r] of Object.entries(o)){
  assert.equal(r.overflowX,0,`${k}@${s} overflow`);assert.equal(r.statePure,true,`${k}@${s} state`);assert.ok(r.keyboardReach,`${k}@${s} keyboard`);
  if(!k.endsWith("-off"))assert.ok(r.minContrast>=4.5,`${k}@${s} contrast`)}
});
