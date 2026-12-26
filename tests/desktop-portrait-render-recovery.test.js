"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const {runtime,ROOT}=require("./lib/desktop-runtime");
test("batch headline name matching preserves old roster order, earliest match, and save/RNG",()=>{
 const run=runtime(ROOT);
 run('render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:83,nm:"Name QA",start:"office",age:40,se:"comp"});G.intro=0;MN.on=0');
 const result=JSON.parse(run(`JSON.stringify((()=>{
  const old=text=>{const t=String(text||"");let best=null,bi=1e9;const look=m=>{if(!m||!m.nm||m.nm.length<=5)return;const i=t.indexOf(m.nm);if(i>=0&&i<bi){best=m;bi=i}};for(const c of CHALL)for(const m of members(c))look(m);const pl=G.pool||{};for(const id in pl)look(pl[id]);look(G.gov);look(G.prs);return best};
  const people=CHALL.flatMap(c=>members(c)).filter(m=>m&&m.nm.length>5),a=people[1],b=people[2];
  G.pool.__duplicate={id:"duplicate",nm:a.nm}; // roster entry must win exact-name tie
  const titles=[null,"","No matching name in this headline",a.nm,b.nm+" meets "+a.nm,"Before "+a.nm+" and "+b.nm,...people.map(m=>"A hearing involving "+m.nm),...(G.news||[]).map(x=>x.h)];
  const before=JSON.stringify(G),r=R,match=cpNameMatcher();
  const differences=titles.filter(t=>old(t)!==match(t)).length;
  const parity=before===JSON.stringify(G)&&r===R;
  delete G.pool.__duplicate;
  const orig=a.nm;a.nm="Revised QA Name";const later=cpNameMatcher()("Revised QA Name");a.nm=orig;
  return {differences,parity,checked:titles.length,refresh:later===a}
 })())`));
 assert.ok(result.checked>500);assert.equal(result.differences,0);assert.equal(result.parity,true);assert.equal(result.refresh,true);
});
test("age-image recovery applies the replacement crop, preserves other style and never switches identity",()=>{
 const run=runtime(ROOT);
 const result=JSON.parse(run(`JSON.stringify((()=>{
  const e=pfIdx().get("cast075"),stages=pfStages(e),from="e",next=[...stages].filter(x=>x!==from).sort((a,b)=>Math.abs(stages.indexOf(a)-stages.indexOf(from))-Math.abs(stages.indexOf(b)-stages.indexOf(from)))[0];
  const img={parentNode:{},src:"assets/portraits/cast075e.webp",alt:"Portrait of QA",dataset:{},attrs:{width:"120"},style:{props:{"object-view-box":pfCrop("cast075e",120),color:"red"},setProperty(k,v){this.props[k]=v},removeProperty(k){delete this.props[k]}},getAttribute(k){return k==="src"?this.src:this.attrs[k]},removeAttribute(k){delete this.attrs[k]}};
  const before=img.style.props["object-view-box"];pfRecover(img);
  const first=img.src,crop=img.style.props["object-view-box"]||"",expected=pfCrop("cast075"+next,120);
  const visited=[first];for(let i=0;i<stages.length-1;i++){pfRecover(img);if(!img.outerHTML)visited.push(img.src)}
  return {before,first,expected,crop,color:img.style.props.color,unique:new Set(visited).size,count:visited.length,same:visited.every(x=>x.startsWith("assets/portraits/cast075")),fallback:!!img.outerHTML}
 })())`));
 assert.ok(result.before);assert.equal(result.crop,result.expected);assert.equal(result.color,"red");assert.equal(result.same,true);assert.equal(result.unique,result.count);assert.equal(result.fallback,true);
});
