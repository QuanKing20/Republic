"use strict";
// CHAMBER 05 contracts: Stories, Laws and Draft treatments are an isolated overlay on the Chamber 01 tokens.
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("fs"),path=require("path");
const root=path.join(__dirname,"..");const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const splitTop=s=>{const o=[];let d=0,c="";for(const ch of s){if(ch==="("||ch==="[")d++;if(ch===")"||ch==="]")d--;if(ch===","&&!d){o.push(c);c=""}else c+=ch}o.push(c);return o};
test("every sl.css rule is scoped to body.chm or the mode pill",()=>{
 const css=read("chamber/sl.css").replace(/\/\*[\s\S]*?\*\//g,"");let n=0;
 for(const m of css.matchAll(/(?:^|})\s*([^{}@]+)\{/g)){const sel=m[1].trim();if(!sel)continue;n++;
  for(const one of splitTop(sel))assert.ok(/^(body\.chm|#sl-sw)/.test(one.trim()),"unscoped selector: "+one.trim())}
 assert.ok(n>100,"rules were parsed");
});
test("styles use Chamber tokens only and add no binary assets or imports",()=>{
 const css=read("chamber/sl.css");
 assert.ok(!/@import|url\(/.test(css));
 for(const h of [...css.matchAll(/#[0-9a-fA-F]{6}\b/g)].map(m=>m[0].toLowerCase()))assert.ok(["#0c131c","#59554e","#d3cabb","#f4cd85"].includes(h),"off-token colour "+h);
});
test("each of the four treatments exists",()=>{
 const css=read("chamber/sl.css");
 for(const t of ["[data-ss=a]","[data-ss=b]","[data-sl=a]","[data-sl=b]"])assert.ok(css.includes("body.chm"+t),t);
});
test("adapter never touches game state, randomness or saves beyond its own keys",()=>{
 const js=read("chamber/sl.js").replace(/\/\*[\s\S]*?\*\//g,"");
 assert.ok(!/rnd\(|Math\.random|\bG\.|saveText|loadText/.test(js));
 assert.deepEqual([...new Set([...js.matchAll(/republic\.[\w.]+/g)].map(m=>m[0]))].sort(),["republic.chamber05.laws","republic.chamber05.stories"]);
 assert.ok(js.includes('"off"'),"Original must stay selectable");
});
test("entry is generated, released files are untouched, production never loads the preview",()=>{
 const e=read("chamber/stories-laws.html");
 assert.ok(e.includes("chamber/sl.css")&&e.includes("chamber/sl.js"));
 assert.ok(e.indexOf("chamber/chamber.js")<e.indexOf("chamber/sl.js"));
 assert.ok(!read("index.html").includes("chamber/"));
 assert.ok(!read("chamber/index.html").includes("sl.")&&!read("chamber/people-justice.html").includes("sl."));
});
test("recorded browser checks pass at four desktop sizes",()=>{
 const R=JSON.parse(read("docs/chamber-05/checks.json"));
 assert.deepEqual(Object.keys(R.sizes),["1280x720","1440x900","1920x1080","2560x1440"]);
 assert.equal(R.errors.length,0);
 for(const [s,o] of Object.entries(R.sizes)){assert.equal(Object.keys(o).length,9);
  for(const [k,r] of Object.entries(o)){
   assert.equal(r.overflowX,0,`${k}@${s} overflow`);assert.equal(r.statePure,true,`${k}@${s} state`);assert.ok(r.keyboardReach,`${k}@${s} keyboard`);
   const base=o[k.split("-")[0]+"-off"];assert.equal(r.controls,base.controls,`${k}@${s} controls`);assert.equal(r.docs,base.docs,`${k}@${s} documents`);
   if(!k.endsWith("-off")){assert.ok(r.minContrast>=4.5,`${k}@${s} contrast`);assert.ok(r.renderMs<40,`${k}@${s} render`)}}}
 assert.ok(R.sizes["1440x900"]["Draft-a"].analysed&&R.sizes["1440x900"]["Draft-a"].typed,"drafting still works");
});
