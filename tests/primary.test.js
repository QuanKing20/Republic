// The primary, explained: the same model the engine uses at resolution, surfaced so a challenger can see what to change.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness.js");
function begin(seed = 8) {
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:${seed},nm:"Primary Tester",ix:-40,start:"citizen",pri:["edu","hlt"],se:"comp"})`);
  g.run("render=function(){}");
  return g;
}
const inRace = g => g.run("G.run='seat';ensureCamp(1);G.me.gr&&(G.me.gr.sig=200);1");

test("the primary field is a real distribution over the named candidates, including the player", () => {
  const g = begin(); inRace(g);
  const r = g.run("(()=>{const C=G.camp,L=C.hop[G.me.p],pst=primShares(C,L,G.me.p);return{sum:Object.values(pst).reduce((a,b)=>a+b,0),ids:Object.keys(pst).map(Number),field:L.map(c=>c.id),me:pst[G.me.id]}})()");
  assert.ok(Math.abs(r.sum - 100) < 1e-6, "shares are percentages that add to 100: " + r.sum);
  assert.deepEqual(r.ids.sort((a, b) => a - b), r.field.slice().sort((a, b) => a - b), "every candidate in the field is scored");
  assert.ok(r.me > 0, "the player has a share of the primary, not a blank");
});

test("the explainer names the leader and reports only gaps that are actually against the player", () => {
  const g = begin(); inRace(g);
  const w = g.run("(()=>{const C=G.camp,w=whyPrimary(C,G.me.p);return w&&{lead:w.lead.id,base:w.base,rows:w.rows.map(x=>({k:x.k,label:x.label,gain:x.gain}))}})()");
  assert.ok(w, "a contested primary produces an explanation");
  assert.ok(w.rows.length > 0, "at least one measure separates the player from the leader");
  for (const r of w.rows) {
    assert.ok(r.label.length > 3, "every row carries a readable measure: " + r.label);
    assert.ok(r.gain > 0, "a row is only shown when level terms would move the player up, not down: " + r.label + " " + r.gain);
    assert.ok(r.gain <= 100 - w.base + 1e-9, "the counterfactual cannot push the share past 100: " + r.label);
  }
});

test("building recognition and organization raises the share the engine projects", () => {
  const g = begin(); inRace(g);
  const before = g.run("primShares(G.camp,G.camp.hop[G.me.p],G.me.p)[G.me.id]");
  g.run("G.cap=8;G.cash=120000;for(let i=0;i<5;i++){appear('u');outreach()}for(let i=0;i<3;i++)fieldBuy(2)");
  const after = g.run("primShares(G.camp,G.camp.hop[G.me.p],G.me.p)[G.me.id]");
  assert.ok(after > before, `working the district moves the primary share: ${before} -> ${after}`);
});

test("the Elections tab shows the primary as its own card with the explanation and no buried standing line", () => {
  const g = begin(); inRace(g);
  const html = g.run("tab='Elections';vE()");
  assert.match(html, /The primary/, "the primary has its own card");
  assert.match(html, /Where the primary is decided/, "the card explains the gap");
  assert.doesNotMatch(html, /Your own standing in the primary/, "the old buried line is gone");
  assert.match(html, /If you win the nomination:/, "the general poll says what it is measuring");
});

test("a share below one percent reads as <1%, never as a demoralising 0.0%", () => {
  const g = begin(); inRace(g);
  const html = g.run("(()=>{const C=G.camp,pst=Object.fromEntries(C.hop[G.me.p].map(c=>[c.id,.4]));return primH(C,G.me,pst,null)})()");
  assert.match(html, /<1%/, "a real but tiny share is not rounded to zero");
  assert.doesNotMatch(html, /0\.0%/, "the card does not print 0.0% for a candidate who is on the ballot");
});

test("drawing the Elections tab does not change the game state", () => {
  const g = begin(); inRace(g);
  const before = g.run("JSON.stringify(G)");
  g.run("tab='Elections';vE();vE()");
  assert.equal(g.run("JSON.stringify(G)"), before, "rendering reads the model and never writes to it");
});

test("a live campaign hides the office ladder until the player asks to reopen it", () => {
  const g = begin(); inRace(g);
  const live = g.run("tab='Elections';vE()");
  assert.match(live, /On the ballot: State legislative seat/, "the filed race is named at the top");
  assert.doesNotMatch(live, /Choose a path/, "the ladder no longer pushes the campaign down the page");
  const open = g.run("cdOpen();vE()");
  assert.match(open, /Choose a path/, "exploring other offices is one click away");
  assert.match(open, /Back to the campaign/, "and the way back is explicit");
});

test("a first-time candidate short of signatures is told what is missing, not that the law bars them", () => {
  const g = begin();
  const h = g.run("candCard('seat',NEXTY())");
  assert.match(h, /Signatures needed/, "the card names the missing step");
  assert.doesNotMatch(h, /Barred by law/, "petition signatures are not a legal bar");
  assert.match(h, /0 of 100 signatures/, "and says what is missing in numbers");
  const barred = g.run("(()=>{const o=legal;legal=()=>({ok:false,items:[{t:'Minimum age',have:'18',need:'21',ok:false}],bar:'you must be 21'});const h=candCard('seat',NEXTY());legal=o;return h})()");
  assert.match(barred, /Barred by law/, "a genuine legal bar is still named as one");
});

test("a private citizen is not shown an empty job-approval chart", () => {
  const g = begin(); inRace(g);
  assert.doesNotMatch(g.run("tab='Elections';vE()"), /Your approval/, "no approval chart without an approval history");
  g.run("G.apH=[51,53,52]");
  assert.match(g.run("vE()"), /Your approval/, "an officeholder with a history keeps the chart");
});

test("the explainer says what to do about the largest gap it can actually close", () => {
  const g = begin(); inRace(g);
  const r = g.run("(()=>{const C=G.camp,w=whyPrimary(C,G.me.p),n=primNext(w),html=vE();return{keys:w.rows.map(x=>x.k),n:n&&{k:n.k,gain:n.gain,title:n.title,label:n.label,lead:w.lead.nm},html,shown:/What to do about it/.test(html)}})()");
  assert.ok(r.n, "a contested primary suggests an action");
  assert.equal(r.n.k, r.keys.find(k => k !== "inc"), "the suggestion takes the largest gap that has a real lever, skipping an incumbent's head start");
  assert.ok(r.n.gain > 0, "the suggestion quotes a gain from the same model as the rows");
  assert.ok(r.n.title.length > 5 && r.n.label.length > 3, "the advice names an action and the measure it moves");
  assert.equal(r.shown, true, "the primary card renders the advice");
  assert.ok(r.html.includes(r.n.lead.replace(/&/g, "&amp;").replace(/</g, "&lt;")), "the leader is named, escaped");
});

test("every measure the advice can target has a real campaign action behind it", () => {
  const g = begin();
  const rows = g.run("(()=>{const out={};for(const k of ['nid','fav','ad','gnd','end','party','rec']){const n=primNext({rows:[{k,label:k,gain:1}]});out[k]=n&&{t:n.title,x:n.text}}const none=primNext({rows:[{k:'inc',label:'Holding the seat',gain:2}]});return{out,none}})()");
  for (const k of ["nid", "fav", "ad", "gnd", "end", "party", "rec"]) {
    assert.ok(rows.out[k], "no advice for " + k);
    assert.ok(rows.out[k].t.length > 5 && rows.out[k].x.length > 30, k + " must name an action and explain it");
  }
  assert.equal(rows.none, null, "with only an incumbency gap there is nothing honest to suggest");
});
