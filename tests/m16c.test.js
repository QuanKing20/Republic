// M16: candidacy interface: legal eligibility is separate from political viability, declaration is deliberate.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness");
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const html = g => g.el("app").innerHTML;
const fresh = seed => { const g = newGame("OH", "D", seed); g.run("render=function(){}"); return g; };

test("M16 legal eligibility never depends on achievements; viability is reported separately", () => {
  const g = fresh(22); g.run("G.me.acc=[];G.yrs=0;G.cash=60");
  const lg = J(g, "legal('ush')"), age = g.run("plAge()");
  assert.equal(lg.ok, age >= 25, "the House needs only the constitutional age");
  assert.equal(J(g, "eligP('ush')")==="", age >= 25);
  const v = J(g, "viab('uss')"); assert.ok(["Long shot", "Underdog"].includes(v.lbl), "a newcomer is a long shot for the Senate: " + v.lbl);
  assert.ok(v.items.length >= 3 && v.items.every(i => i.t !== "Eligibility"), "viability lists experience, laws, allies");
  assert.equal(J(g, "viab('seat')").lbl, "Incumbent");
});

test("M16 a legally eligible newcomer may declare for higher office; inexperience only lowers viability", () => {
  const g = fresh(22); g.run("G.me.acc=[];G.yrs=0;G.me.age0=Math.max(G.me.age0||0,40)");
  const el = J(g, "eligP('gov')===''"); assert.equal(el, true, "age 40 is eligible for governor");
  g.run("G.n.q=12;G.cash=60"); assert.equal(g.run("NEXTY()"), 2030, "a governor's election year");
  assert.equal(J(g, "viab('gov')").lbl === "Long shot" || J(g, "viab('gov')").lbl === "Underdog", true, "newcomer is an underdog, not locked out");
  g.run("setRun('gov')"); assert.equal(g.run("G.run"), "gov", "declaring is accepted");
  assert.equal(g.run("G.camp&&G.camp.k"), "gov", "a real campaign for governor exists");
});

test("M16 the screen separates law from readiness, shows dates, and declaring needs a deliberate confirmation", () => {
  const g = fresh(22); g.run("G.me.age0=45;tab='Elections';CD.sel=null;CD.ask=null");
  g.run("render0()"); let h = html(g);
  assert.match(h, /Legal eligibility/); assert.match(h, /Political viability/); assert.match(h, /General election:/); assert.match(h, /November \d+, \d{4}/);
  assert.ok(!/<select/.test(h.slice(h.indexOf("election</h3>"), h.indexOf("election</h3>") + 3000)), "no dropdown");
  const before = g.run("G.run"); g.run("cdAsk('none')"); assert.equal(g.run("G.run"), before, "asking does not change the plan");
  assert.match(html(g), /Confirm/); g.run("cdCancel()"); assert.equal(g.run("CD.ask"), null);
  g.run("cdFile('none')"); assert.equal(g.run("G.run"), "none");
});

test("M16 sounding out party leaders costs a slot and reports real relationships", () => {
  const g = fresh(23); g.run("G.cap=2;sound('uss')");
  assert.equal(g.run("G.cap"), 1); const x = J(g, "G.exp"); assert.equal(x.k, "uss"); assert.ok(x.rep.length >= 1 && x.rep.every(r => /would|open|reserved/.test(r.t)));
  g.run("G.cap=0;G.exp=null;sound('uss')"); assert.equal(g.run("G.exp"), null, "no slot, no meeting");
});

test("M16 the header never calls an independent a Democrat or Republican", () => {
  const g = fresh(24); g.run("G.me.aff='I';tab='Office'"); g.run("render0()");
  const top = g.el("app").innerHTML.match(/<div class="sub">([^<]*)<\/div>/)[1];
  assert.match(top, /Independent, caucuses with the (Democrats|Republicans)/); assert.ok(!/· (Democrat|Republican)$/.test(top));
  g.run("G.me.aff=''"); g.run("render0()"); assert.match(g.el("app").innerHTML.match(/<div class="sub">([^<]*)<\/div>/)[1], /· (Democrat|Republican)$/);
});

test("M16 the Energy tab shows the inherited grid on day one without changing the game", () => {
  const g = fresh(25); assert.equal(g.run("!G.S[G.home].en"), true, "no grid history yet");
  const before = g.run("JSON.stringify(G)");
  g.run("tab='Energy';render0()"); const h = g.el("app").innerHTML;
  assert.match(h, /Opening grid report/); assert.match(h, /Power plants/); assert.match(h, /generates \d+ TWh/);
  assert.equal(g.run("!G.S[G.home].en"), true, "viewing creates no state");
  assert.equal(g.run("JSON.stringify(G)"), before, "viewing the tab leaves the game unchanged");
});

test("M16 the voting record can be searched and filtered without redrawing the page", () => {
  const g = fresh(26);
  g.run(`recOf=()=>[{t:"Sales Tax Increase Act",y:1,u:1,q:2,own:0},{t:"School Funding Act",y:0,u:0,q:3,own:0},{t:"Harbor Safety Act",y:1,u:1,q:4,own:1,st:"law"},{t:"Budget Act <b>",y:3,u:1,q:5}]`);
  g.run("VQ='';VT='all';VL=25");
  assert.equal((g.run("vrList()").match(/class="vr"/g) || []).length, 4);
  g.run("VQ='school'"); assert.equal((g.run("vrList()").match(/class="vr"/g) || []).length, 1);
  g.run("VQ='';VT='split'"); assert.match(g.run("vrList()"), /School Funding/);
  g.run("VT='own'"); assert.match(g.run("vrList()"), /Harbor/); g.run("VT='law'"); assert.match(g.run("vrList()"), /became law/);
  g.run("VT='3'"); assert.ok(!/<b>/.test(g.run("vrList()").replace(/<b class[^>]*>[^<]*<\/b>/g, "")), "titles are escaped");
  g.run("VQ='zzz';VT='all'"); assert.match(g.run("vrList()"), /No roll call matches/);
});

test("M16 the 30-year stress test leaves the live game, its people and committee chairs intact", () => {
  const g = fresh(27); const before = g.run("JSON.stringify(G)"), rBefore = g.run("R");
  g.run("stress()");
  assert.equal(g.run("JSON.stringify(G)"), before, "the game is untouched");
  assert.equal(g.run("R"), rBefore, "the random stream is untouched");
  assert.equal(g.run("G.bills.every(b=>{const C=cmte(b.ch,b.cm);return C&&who(C.chair)})"), true, "every bill's committee chair is a real person");
  assert.match(g.run("STX"), /30 years from this save/);
  g.run("tick(1)"); assert.equal(g.run("G.n.q"), 1, "the game still advances");
});

test("M16 losing a multi-round primary in an early round is reported, not a crash", () => {
  const g = fresh(1); g.run("render=function(){}");
  g.run("G.me.age0=45;G.n.q=12;G.cash=60;setRun('gov')");
  assert.equal(g.run("G.camp&&G.camp.k"), "gov");
  // force a primary in which the player was eliminated in round one and absent from the final round
  g.run(`(()=>{const C=G.camp,me=G.me,w=C.hop[me.p].find(x=>x!==me)||C.hop[me.p][0];
    C.prim=C.prim||{};C.prim[me.p]={rounds:[{n:"Round 1",res:[{id:w.id,sh:55},{id:me.id,sh:20}],drop:[me.id]},{n:"Final",res:[{id:w.id,sh:100}]}]};
    primStage=function(){C.nom[me.p]=w};primResolve(C)})()`);
  assert.equal(g.run("G.camp.out"), "primary");
  assert.match(g.run("G.news[0]?G.news[0].b||G.news[0].t||JSON.stringify(G.news[0]):''"), /you finish with 20\.0%/);
});

test("M16 House floor paths: suspension needs two thirds and a failed suspension returns under a rule; state bills carry readings", () => {
  const g = fresh(31); g.run("render=function(){}");
  assert.equal(g.run("fpath({ch:'USH',sc:{all:.8}})"), "susp");
  assert.equal(g.run("fpath({ch:'USH',sc:{all:.5}})"), "rule");
  assert.equal(g.run("fpath({ch:'USH',sc:{all:.8},susp:1})"), "rule", "after a failed suspension the bill goes by rule");
  assert.equal(g.run("fpath({ch:'USH',sc:{all:.8},disch:1})"), null, "discharged bills are not scheduled by leaders");
  assert.equal(g.run("fpath({ch:'USS',sc:{all:.9}})"), null);
  assert.equal(g.run("suspOK({y:290,n:145,p:0,nv:0,M:new Array(435)})"), true);
  assert.equal(g.run("suspOK({y:280,n:155,p:0,nv:0,M:new Array(435)})"), false, "280 of 435 is under two thirds");
  assert.equal(g.run("suspOK({y:2,n:1,p:0,nv:0,M:new Array(435)})"), false, "no quorum, no suspension");
  // a state bill's history uses the chamber's reading language; a federal one does not
  const h = g.run("G.bills.filter(b=>!FEDQ(b.ch)).map(b=>b.hist.map(x=>x.t||x).join(' ')).join(' | ')");
  assert.match(h, /read the first time/);
});
