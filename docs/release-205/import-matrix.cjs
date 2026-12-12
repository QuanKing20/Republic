const {newGame}=require(require("node:path").resolve("tests/harness"));
const assert=require("node:assert/strict");
const g=newGame(), initial=g.run("saveText()");
const sample=newGame("CA","R",123).run("saveText()");
const changes={
 "future version":s=>s.v++,
 "missing version":s=>delete s.v,
 "fractional quarter":s=>s.G.n.q=0.5,
 "quarter beyond limit":s=>s.G.n.q=40001,
 "negative quarter":s=>s.G.n.q=-1,
 "unknown office":s=>s.G.off=6,
 "missing state":s=>delete s.G.S.CA,
 "wrong player shape":s=>s.G.me=[],
 "missing bills":s=>s.G.bills=null,
 "wrong inbox shape":s=>s.G.inbox={},
 "missing Senate":s=>s.G.sen=null,
 "negative capital":s=>s.G.cap=-1
};
const cases=[["empty",""],["truncated",sample.slice(0,-10)],["trailing text",sample+"extra"],["array","[]"],["null","null"]];
for(const [label,mutate] of Object.entries(changes)){const s=JSON.parse(sample);mutate(s);cases.push([label,JSON.stringify(s)])}
for(const [label,text] of cases){
 g.run("MN.on=1;TTL='pending';TXT='draft'");
 assert.equal(g.run("loadText(__qaData)",text),false,label);
 assert.ok(g.run("saveText()")===initial,label);
 assert.ok(g.run("MN.on===1&&TTL==='pending'&&TXT==='draft'"),label);
 console.log(label,"refused; save, menu and draft intact");
}
for(const key of ['__proto__','\\u005f_proto__']){
 const clean=JSON.parse(sample);
 clean.G.me.nm='Alex & Pat <North>';
 const encoded=JSON.stringify(clean).replace('"G":{','"G":{"'+key+'":"ignored",');
 assert.ok(g.run("loadText(__qaData)",encoded));
 assert.ok(g.run("!Object.hasOwn(G,'__proto__')"));
 assert.ok(g.run("askH().includes('Alex &amp; Pat &lt;North&gt;')"));
 console.log("reserved key filtered; punctuation escaped");
}
