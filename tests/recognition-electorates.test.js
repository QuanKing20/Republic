// Recognition is a share of a stated electorate (#169 finding 4). Research: docs/research/recognition-electorates.md
const test = require("node:test"), assert = require("node:assert"), { newGame } = require("./harness.js");
const q = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const world = (st = "OH", seed = 8) => { const g = newGame(st, "D", seed); for (let i = 0; i < 8; i++) g.run("tick(1);G.inbox=[];G.cap=4;G.en=null"); return g; };

test("denominators are derived from the world: district size, chamber size and state population", () => {
  for (const st of ["OH", "CA", "VT", "TX"]) {
    const g = world(st), pop = q(g, `G.S.${st}.pop`) * 1e6 * .779, sz = q(g, `SIZES.${st}`);
    const E = q(g, "({sh:elcOf('seat','SH'),ss:elcOf('ss'),ush:elcOf('ush'),uss:elcOf('uss'),gov:elcOf('gov'),pres:elcOf('pres'),ap:G.ap." + st + "})");
    assert.ok(Math.abs(E.sh.n * sz[0] - pop) < 1, st + " house districts add up to the state");
    assert.ok(Math.abs(E.ss.n * sz[1] - pop) < 1, st + " senate districts add up to the state");
    assert.ok(Math.abs(E.ush.n * E.ap - pop) < 1, st + " U.S. House districts add up to the state");
    assert.equal(E.uss.n, pop); assert.equal(E.gov.n, pop);
    assert.ok(E.sh.n < E.ss.n && E.ss.n < pop && pop < E.pres.n, st + " electorates grow with the office");
  }
  const g = world();
  const nat = q(g, "Object.values(G.S).reduce((a,s)=>a+s.pop,0)*1e6*.779");
  assert.ok(Math.abs(q(g, "elcOf('pres').n") - nat) < 1, "the nation is the sum of the states");
  assert.equal(q(g, "elcText(elcOf('uss'))"), "about 9.3 million voting-age residents of Ohio");
  assert.match(q(g, "elcOf('ush').nm"), /^an Ohio U\.S\. House district$/); assert.match(q(g, "elcOf('ss').nm"), /^an Ohio State Senate district$/);
  assert.match(q(g, "elcText(elcOf('seat','SH'))"), /^about 94,000 voting-age residents of .+ district$/);
});

test("recognition earned in a district does not carry into a larger electorate at full size", () => {
  const g = world(); g.run("G.me.nid=45;G.me.hi=0");
  const H = q(g, "elcHome()"), own = 45;
  assert.equal(H.lv, "SH");
  for (const k of ["ss", "ush", "uss", "gov", "pres"]) {
    const T = q(g, `elcOf('${k}','USS')`), n = q(g, `nidFor({k:'${k}',ch:'${k}'=='ss'?'SS':null,st:'OH'})`);
    assert.ok(n < own, k + " starts below the home figure: " + n);
    assert.ok(n >= own * H.n / T.n - 1e-9, k + " is never below the people who already know you");
  }
  assert.equal(q(g, "nidFor({k:'seat',ch:'SH',st:'OH'})"), 45, "re-election: same electorate, same recognition");
  // a person known statewide keeps it in a smaller race and for the same electorate
  g.run("G.me.hi=2");
  assert.equal(q(g, "elcHome().lv"), "state");
  assert.equal(q(g, "nidFor({k:'uss',ch:null,st:'OH'})"), 45); assert.equal(q(g, "nidFor({k:'ss',ch:'SS',st:'OH'})"), 45);
  const nat = q(g, "nidFor({k:'pres',ch:null,st:'OH'})");
  assert.ok(nat <= 45 && nat >= 45 * q(g, "elcOf('uss').n") / q(g, "elcOf('pres').n"), "into the nation it never exceeds the home figure and never falls below the people already counted: " + nat);
});

test("a campaign for a larger office opens with the scaled figure, and the loss is recorded as a cause", () => {
  const g = world(); g.run("G.me.nid=45;G.me.hi=0");
  const r = q(g, "(()=>{G.run='uss';G.camp=null;ensureCamp(1);const C=G.camp;return {k:C.k,nid:cs(C,G.me).nid,nl:G.me.nl,home:G.me.nid}})()");
  assert.equal(r.k, "uss"); assert.ok(r.nid < 30 && r.nid >= 10, "a state representative is not statewide-famous: " + r.nid);
  assert.equal(r.home, 45, "opening a race does not rewrite home recognition");
  assert.equal(r.nl.length, 1); assert.match(r.nl[0].w, /larger electorate/); assert.ok(Math.abs(r.nl[0].d - (r.nid - 45)) < .11);
  const s = q(g, "(()=>{G.run='seat';G.camp=null;ensureCamp(1);return {nl:G.me.nl,nid:cs(G.camp,G.me).nid}})()");
  assert.equal(s.nid, 45); assert.equal(s.nl.length, 0, "re-targeting a same-size race clears the stale cause");
});

test("a defeat in a larger electorate never lowers recognition at home", () => {
  const g = world(); g.run("G.me.nid=45;G.me.hi=0");
  g.run("G.run='uss';G.camp=null;ensureCamp(1)");
  assert.equal(q(g, "nidAfter(G.camp,false,45,22)"), 45, "lost statewide: the district still knows you");
  assert.equal(q(g, "nidAfter(G.camp,false,45,70)"), 70, "a better statewide figure raises it");
  assert.equal(q(g, "nidAfter(G.camp,true,45,22)"), 22, "winning moves you to the new electorate's figure");
  g.run("G.run='seat';G.camp=null;ensureCamp(1)");
  assert.equal(q(g, "nidAfter(G.camp,false,45,30)"), 30, "a same-size defeat is the race's figure");
});

test("every change is attributed: the record equals what happened, merges, ignores noise and is bounded", () => {
  const g = world(); g.run("G.me.nid=10;G.me.nl=[]");
  g.run("G.cap=4;G.camp=null"); const before = q(g, "G.me.nid"); g.run("ooC('nid',3);ooC('nid',2)");
  const after = q(g, "G.me.nid"), nl = q(g, "G.me.nl");
  assert.equal(nl.length, 1, "same cause in the same quarter is one line"); assert.equal(nl[0].w, "your work in the community");
  assert.ok(Math.abs(nl[0].d - (after - before)) < .11, "recorded " + nl[0].d + " for a real change of " + (after - before));
  g.run("nidNote(.2,'noise')"); assert.equal(q(g, "G.me.nl.length"), 1, "under 0.4 points is not recorded");
  g.run("for(let i=0;i<80;i++){G.n.q=100+i;nidNote(1,'cause '+i)}"); assert.equal(q(g, "G.me.nl.length"), 60);
  g.run("G.n.q=180;G.me.nl=[{q:179,d:3,w:'a'},{q:178,d:-1,w:'a'},{q:170,d:9,w:'old'},{q:180,d:1.5,w:'b'}]");
  assert.deepEqual(q(g, "nidWhy(4)"), [["a", 2], ["b", 1.5]], "four quarters, summed by cause, largest first; old entries drop out");
});

test("the poll screen states the electorate and what moved the number", () => {
  const g = world(); g.run("G.me.nid=30;G.me.nl=[{q:G.n.q,d:2.5,w:'town halls'}]");
  const h = g.run("pollWatchH()");
  assert.match(h, /of about 9\d,000 voting-age residents of .+ district can place your name/);
  assert.match(h, /What moved your name recognition in the last four quarters: town halls \(\+2\.5 points\)/);
  assert.doesNotMatch(h, /NaN|undefined/);
  g.run("G.run='uss';G.camp=null;ensureCamp(1)");
  assert.match(g.run("pollWatchH()"), /voting-age residents of Ohio can place your name/);
});

test("saves without the cause record load and render; older saves keep their recognition", () => {
  const g = world(); g.run("delete G.me.nl");
  assert.deepEqual(q(g, "nidWhy(4)"), []); assert.doesNotMatch(g.run("pollWatchH()"), /What moved your name recognition|NaN|undefined/);
  const n = q(g, "G.me.nid"); g.run("loadText(JSON.stringify(G))"); assert.equal(q(g, "G.me.nid"), n);
});
