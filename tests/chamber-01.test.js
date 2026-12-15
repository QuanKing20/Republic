"use strict";
// CHAMBER 01 contracts: the design system is an isolated overlay and must stay one.
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("fs"),path=require("path"),cp=require("child_process");
const root=path.join(__dirname,"..");
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
test("tokens pin Opening C exactly",()=>{
 const css=read("chamber/chamber.css");
 for(const t of ["--ch-paper:#10151c","--ch-panel:#1b2128","--ch-ink:#fff4d9","--ch-soft:#d3cabb","--ch-line:#59554e","--ch-accent:#f4cd85","--ch-inverse:#261a10"])assert.ok(css.includes(t),t);
});
const splitTop=s=>{const o=[];let d=0,c="";for(const ch of s){if(ch==="("||ch==="[")d++;if(ch===")"||ch==="]")d--;if(ch===","&&!d){o.push(c);c=""}else c+=ch}o.push(c);return o};
test("every rule is scoped to body.chm or the mode pill",()=>{
 const css=read("chamber/chamber.css").replace(/\/\*[\s\S]*?\*\//g,"");
 // strip @media/@keyframes wrappers, then check each top-level selector list
 for(const m of css.matchAll(/(?:^|})\s*([^{}@]+)\{/g)){
  const sel=m[1].trim();if(!sel||/^(from|to|\d+%)/.test(sel))continue;
  for(const one of splitTop(sel))assert.ok(/^(body\.chm|#chm-sw)/.test(one.trim()),"unscoped selector: "+one.trim());
 }
});
test("entry is generated from index.html and production files are untouched by the overlay",()=>{
 const gen=read("chamber/index.html"),idx=read("index.html");
 assert.ok(gen.includes('<base href="../">')&&gen.includes("chamber/chamber.css")&&gen.includes("chamber/chamber.js"));
 assert.ok(!idx.includes("chamber/"),"production index.html must not load the prototype");
 assert.ok(gen.indexOf("src/main.js")<gen.indexOf("chamber/chamber.js"));
});
test("adapter never uses randomness, game state or save keys beyond its own",()=>{
 const js=read("chamber/chamber.js").replace(/\/\*[\s\S]*?\*\//g,"");
 assert.ok(!/rnd\(|Math\.random|\bG\./.test(js));
 assert.deepEqual([...js.matchAll(/republic\.[\w.]+/g)].map(m=>m[0]).filter((v,i,a)=>a.indexOf(v)===i),["republic.chamber01.mode"]);
 assert.ok(js.includes('"original"'),"Original must remain selectable");
});
test("recorded browser evidence shows pure switching and no page errors",()=>{
 const log=JSON.parse(read("docs/chamber-01/checks.json"));
 assert.equal(log.errors.length,0);
 assert.equal(log.results.length,6);
 for(const r of log.results){assert.equal(r.statePure,true);assert.equal(r.advanced,true);assert.equal(r.firstActionVisible,true);assert.equal(r.hOverflow,0);if(r.mode!=="original")assert.ok(r.contrast.min>=4.5,r.mode+r.role)}
});
