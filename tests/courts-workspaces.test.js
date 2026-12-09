// The Courts tab offers three workspaces over one judicial record: the courtroom (bench), the case file
// (casebook) and the arithmetic (bench strategy). These tests read the live model and assert that every
// number, name and control in each view is the model's own, that the three structures differ, and that
// switching views never mutates the game or persists anything.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");

// A live federal court at Q1 2031: one open case, one decided case, two precedents, and a real vacancy
// filled by ctBench() so the nomination panels and confirmation arithmetic have candidates to show.
const court = (seed = 21) => {
  const g = newGame("OH", "D", seed);
  g.run(`render=function(){};G.intro=0;G.plat=['edu','hlt'];G.inbox=[];
   for(let i=0;i<16;i++)tick(1);
   G.en=null;PRO=null;HLP=0;MNU=0;G.off=2;syncSeat();setExec('pres',G.me);
   G.ct.sc.F[1]=null;G.ct.vac=[{lv:'F',i:1,q:G.n.q-9}];ctBench();
   CTV='F';CTC=null;CTVIEW='bench'`);
  return g;
};
const view = (g, name, extra = "") => g.run(`CTVIEW=${JSON.stringify(name)};${extra}vCt()`);
const count = (h, re) => (h.match(re) || []).length;
const model = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));

test("the Court workspace opens on the existing bench renderer", () => {
  const g = court();
  assert.equal(g.run("CTVIEW"), "bench", "the default view is the courtroom the rest of the suite exercises");
  const h = g.run("vCt()");
  assert.equal(count(h, /class="ctw-toolbar"/g), 1, "one workspace switcher, not one per view");
  assert.match(h, /data-court-view="bench"/);
  assert.match(h, /class="c judicial-bench"/);
  assert.match(h, /class="bench"/);
  assert.equal(count(h, /Alignment, not predicted votes/g), 1, "the bench still states its lean once");
  assert.match(h, /role="group" aria-label="Court workspace view"/);
  assert.match(h, /Federal courts/);
  assert.match(h, /Ohio courts/);
});

test("the three views are structurally distinct, not recoloured copies", () => {
  const g = court();
  const views = {
    bench: ["ctw-bench-hero", "ctw-bench-grid"],
    casebook: ["ctw-casebook-mast", "ctw-casebook-shell", "ctw-casebook-reference"],
    strategy: ["ctw-strategy-mast", "ctw-strategy-grid", "ctw-map", "ctw-pipeline"]
  };
  for (const [name, markers] of Object.entries(views)) {
    const h = view(g, name);
    assert.match(h, new RegExp(`data-court-view="${name}"`), name + " identifies itself");
    assert.equal(count(h, /class="ctw-toolbar"/g), 1, name + " keeps the one shared switcher");
    assert.equal(count(h, /class="ctw-view /g), 1, name + " renders exactly one workspace");
    for (const marker of markers) assert.ok(h.includes(marker), name + " has " + marker);
    for (const [other, otherMarkers] of Object.entries(views)) {
      if (other === name) continue;
      for (const marker of otherMarkers) assert.ok(!h.includes(marker), name + " does not contain " + other + "'s " + marker);
    }
    assert.match(h, /Federal courts/);
    assert.match(h, /Ohio courts/);
    assert.equal(count(h, /ctw-decisions/g), 1, name + " shows the live decisions once");
  }
  assert.match(view(g, "casebook"), /<h2>Casebook<\/h2>/);
  assert.match(view(g, "strategy"), /<h2>Bench strategy<\/h2>/);
  assert.match(view(g, "bench"), /<h2>U\.S\. Supreme Court<\/h2>/);
});

test("the casebook keeps one selected case on file, pending or decided", () => {
  const g = court();
  const open = model(g, "G.ct.cs.find(c=>c.lv==='F'&&c.st!=='closed')");
  const h = view(g, "casebook", `CTC=${open.id};`);
  assert.match(h, new RegExp(`data-case="${open.id}"`), "the selected case is the one on file");
  assert.ok(h.includes(g.run(`esc(${JSON.stringify(open.nm)})`)), "the file carries the real caption");
  assert.equal(count(h, /class="ctw-docket-row on"/g), 1, "one row in the index is selected");
  assert.equal(count(h, /class="ctw-steps"/g), 1);
  assert.equal(count(h, /aria-current="step"/g), 1, "the procedural record marks one stage");
  assert.match(h, /<dt>Plaintiff<\/dt>/);
  assert.match(h, /<dt>Question<\/dt>/);
  assert.match(h, /Provisions at issue/);
  assert.match(h, /Procedural record/);

  const done = model(g, "G.ct.cs.filter(c=>c.lv==='F'&&c.st==='closed').slice(-1)[0]");
  const closed = view(g, "casebook", `CTC=${done.id};`);
  assert.match(closed, new RegExp(`data-case="${done.id}"`));
  assert.match(closed, /ctw-disposition/, "a decided case keeps its disposition");
  assert.ok(closed.includes(g.run(`esc(${JSON.stringify(done.nm)})`)));
});

test("casebook counts and rows are the docket's own", () => {
  const g = court();
  const m = model(g, `({open:G.ct.cs.filter(c=>c.lv==='F'&&c.st!=='closed').length,
    done:G.ct.cs.filter(c=>c.lv==='F'&&c.st==='closed').length,
    vac:G.ct.vac.filter(v=>v.lv==='F').length})`);
  const h = view(g, "casebook");
  const reg = h.match(/<dt>Pending<\/dt><dd>(\d+)<\/dd>[\s\S]*?<dt>Decided<\/dt><dd>(\d+)<\/dd>[\s\S]*?<dt>Seats open<\/dt><dd>(\d+)<\/dd>/);
  assert.ok(reg, "the register renders the three counts");
  assert.deepEqual(reg.slice(1).map(Number), [m.open, m.done, m.vac], "the register reads the model");
  assert.equal(count(h, /class="ctw-docket-row/g), m.open + Math.min(m.done, 8), "one row per listed case");
  assert.equal(count(h, /ctw-index-group">\s*<h4>Pending<\/h4>/g), 1);
});

test("the strategy map, table and pipeline read the sitting bench", () => {
  const g = court();
  const bench = model(g, "benchOf('F').map(m=>m&&({nm:m.nm,ph:m.ph,rs:m.rs,age:jAge(m)}))");
  const sitting = bench.filter(Boolean);
  const open = model(g, "G.ct.cs.filter(c=>c.lv==='F'&&c.st!=='closed').length");
  const claims = model(g, "new Set(G.ct.pr.filter(p=>p.lv==='F').map(p=>p.claim)).size");
  const h = view(g, "strategy");
  assert.equal(count(h, /class="ctw-justice /g), sitting.length, "one point per sitting justice");
  assert.equal(count(h, /<th scope="row">/g), 9, "the roster accounts for every seat, including a vacancy");
  for (const m of sitting) {
    assert.ok(h.includes(`>${g.run(`esc(${JSON.stringify(m.nm)})`)}<`), m.nm + " is named in the record");
    assert.ok(h.includes(g.run(`ctwPh(${m.ph})`)), m.nm + "'s philosophy is the stored value");
  }
  assert.ok(h.includes(`median ${g.run("ctwPh(ctwMedianPh('F'))")}`), "the map marks the real median");
  assert.equal(count(h, /class="ctw-pipe-card/g), open, "every pending case appears once in the pipeline");
  assert.equal(count(h, /class="ctw-prec-balance-row/g), claims, "one balance row per decided claim area");
  assert.match(h, /role="img" aria-label="The U\.S\. Supreme Court on two axes/);
});

test("the confirmation desk publishes the model's own projections", () => {
  const g = court();
  const nom = model(g, "G.ex.nom.find(n=>n.jud&&n.l==='F'&&n.st==='pick')");
  const bench = model(g, "benchOf('F').map(m=>m?m.ph:null)");
  const medianOf = vals => {
    const a = vals.filter(v => typeof v === "number").sort((x, y) => x - y), n = a.length;
    return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2;
  };
  const fmt = v => (v >= 0 ? "+" : "") + v.toFixed(2);
  const need = g.run("ctwVoteNeed('F')"), before = g.run("ctwPh(ctwMedianPh('F'))");
  const h = view(g, "strategy");
  assert.ok(h.includes("Confirmation arithmetic"));
  assert.equal(count(h, new RegExp(`<dt>Votes needed</dt><dd>${need}</dd>`, "g")), nom.cands.length, "the chamber's arithmetic is repeated per nominee");
  for (let i = 0; i < nom.cands.length; i++) {
    const p = nom.proj[i], after = fmt(medianOf(bench.map((v, j) => j === nom.seat ? nom.cands[i].ph : v)));
    assert.ok(h.includes(g.run(`esc(${JSON.stringify(nom.cands[i].nm)})`)), "candidate " + i + " is named");
    assert.equal(count(h, new RegExp(`<dt>Projected vote</dt><dd>${p.y}–${p.n}</dd>`, "g")), 1, "projection " + i + " is the stored range");
    assert.ok(h.includes(`${before} → ${after}`), "candidate " + i + " shows the median shift it would cause");
  }
});

test("every view keeps the live docket, nomination and decision controls", () => {
  const g = court();
  for (const name of ["bench", "casebook", "strategy"]) {
    const h = view(g, name);
    assert.ok(h.includes("Your decisions"), name + " keeps the pending decision");
    assert.ok(count(h, /onclick="xNom\(/g) >= 3, name + " keeps the nomination buttons");
    assert.ok(count(h, /onclick="openPro\(/g) >= 8, name + " keeps the justice profile links");
    assert.match(h, /Take my staff.{0,3}s pick/, name + " keeps the staff option");
  }
  assert.match(view(g, "casebook"), /onclick="CTC=\d+;render\(\)"/, "the index still selects a case");
  assert.match(view(g, "strategy"), /onclick="CTC=\d+;CTVIEW='casebook';render\(\)"/, "the pipeline opens the case file");
  assert.match(view(g, "bench"), /class="n judicial-case"/, "the existing case card is still used on the bench");
});

test("the state court is the same workspace over its own bench, not a copy of the federal one", () => {
  const g = court();
  const names = model(g, "benchOf('S').filter(Boolean).map(m=>m.nm)");
  const m = model(g, "({open:G.ct.cs.filter(c=>c.lv==='S'&&c.st!=='closed').length,closed:G.ct.cs.filter(c=>c.lv==='S'&&c.st==='closed').length})");
  const strategy = view(g, "strategy", "CTV='S';CTC=null;");
  assert.match(strategy, /OH Supreme Court/);
  assert.equal(count(strategy, /class="ctw-justice /g), names.length, "one point per state judge");
  assert.equal(count(strategy, /<th scope="row">/g), 7, "the state bench has seven seats");
  assert.match(strategy, /The State Senate has 33 members; 17 votes confirm a nominee\./);

  const casebook = view(g, "casebook", "CTV='S';CTC=null;");
  assert.match(casebook, /OH Supreme Court/);
  assert.ok(!casebook.includes("U.S. Supreme Court"), "the state casebook never borrows the federal court's name");
  assert.equal(count(casebook, /class="ctw-docket-row/g), m.open + Math.min(m.closed, 8), "the state index lists its own docket");
  assert.equal(count(casebook, /<dt>Decided<\/dt><dd>\d+<\/dd>/g), 1);
});

test("hostile case and nominee text is escaped in all three views", () => {
  const g = court();
  const id = model(g, "G.ct.cs.find(c=>c.lv==='F'&&c.st!=='closed').id");
  g.run(`(function(){const c=G.ct.cs.find(x=>x.id===${id});c.nm="<img src=x onerror=alert(1)>";c.sub="<b>hostile subject</b>";c.pl="<i>plaintiff</i>";c.df="<u>defendant</u>";
    const n=G.ex.nom.find(x=>x.jud&&x.st==='pick');n.cands[0].nm="<script>alert(1)</script>";n.cands[0].job="<img src=y>";})()`);
  for (const name of ["bench", "casebook", "strategy"]) {
    const h = view(g, name, `CTC=${id};`);
    assert.ok(!/<img src=x/.test(h), name + " never emits the case tag");
    assert.ok(!/<b>hostile subject<\/b>/.test(h), name + " never emits the subject tag");
    assert.ok(!/<script>alert\(1\)<\/script>/.test(h), name + " never emits the nominee tag");
    assert.ok(!/<img src=y>/.test(h), name + " never emits the job tag");
    assert.match(h, /&lt;img src=x onerror=alert\(1\)&gt;/, name + " escapes the case caption");
    assert.match(h, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/, name + " escapes the nominee name");
  }
});

test("rendering any view does not change the court, the nomination or the quarter", () => {
  const g = court();
  const before = g.run("JSON.stringify({ct:G.ct,nom:G.ex.nom,inbox:G.inbox,q:G.n.q})");
  for (const name of ["bench", "casebook", "strategy"]) view(g, name);
  const after = g.run("JSON.stringify({ct:G.ct,nom:G.ex.nom,inbox:G.inbox,q:G.n.q})");
  assert.equal(after, before, "views read the state; they never write or advance it");
});

test("each workspace exposes its structure to assistive technology", () => {
  const g = court();
  const bench = view(g, "bench");
  const views = bench.match(/<div class="subnav ctw-views" role="group" aria-label="Court workspace view">[\s\S]*?<\/div>/)[0];
  assert.equal(count(views, /<button/g), 3, "three announced views");
  assert.equal(count(views, /aria-pressed="true"/g), 1, "one pressed view");
  assert.equal(count(bench, /aria-label="PHILOSOPHY OF THE BENCH"/g), 1, "the bench codex names its alignment group");
  assert.ok(count(bench, /aria-label="Portrait of /g) >= 1, "a portrait announces whose face it is");

  const casebook = view(g, "casebook");
  assert.equal(count(casebook, /aria-current="true"/g), 1, "the selected docket row is announced");
  assert.equal(count(casebook, /aria-current="step"/g), 1);

  const strategy = view(g, "strategy");
  assert.equal(count(strategy, /<caption class="ctw-sr">/g), 1);
  assert.match(strategy, /<desc>\d+ sitting (justices|judges); median philosophy [+-]?\d\.\d\d\./);
});
