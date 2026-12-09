// The Round 3 Courts and Justice candidates: six structural directions per workspace, all reading the live model.
//
// These tests load the prototype files into the real game context (the same scripts the browser loads) and assert
// that every candidate prints the model's own names and numbers, that the six differ in structure, that the
// recovered defects stay fixed (no fabricated national averages, no `undefined` in place of a field), that player
// text is escaped, and that drawing a screen neither mutates the game nor consumes the seeded RNG.
const test = require("node:test"), assert = require("node:assert"), vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const { newGame } = require("./harness.js");

const DIRS = ["A", "B", "C", "D", "E", "F"];
const FIXTURE = `render=function(){};G.intro=0;G.plat=['edu','hlt'];G.inbox=[];
  for(let i=0;i<16;i++)tick(1);
  G.en=null;PRO=null;HLP=0;MNU=0;G.off=2;syncSeat();setExec('pres',G.me);
  G.ct.sc.F[1]=null;G.ct.vac=[{lv:'F',i:1,q:G.n.q-9}];ctBench();
  CTV='F';CTC=null;JSUB='st'`;
const FILES = { Courts: "courts", Justice: "justice" };
const GLOBAL = { Courts: "COURTPROTO", Justice: "JUSTPROTO" };
const MARKER = { Courts: "data-cv-view", Justice: "data-jv-view" };

function stage(seed = 21) {
  const g = newGame("OH", "D", seed);
  g.run(FIXTURE);
  g.ctx.window = g.ctx;
  for (const [screen, file] of Object.entries(FILES)) {
    const src = fs.readFileSync(path.join(__dirname, "..", "tools", "qa", "art-director", "prototypes", file + ".js"), "utf8");
    vm.runInContext(src, g.ctx, { filename: file + ".js" });
    assert.equal(g.run(`typeof ${GLOBAL[screen]}`), "object", screen + " prototypes register a global");
  }
  return g;
}
const html = (g, screen, dir) => g.run(`${GLOBAL[screen]}.html(${JSON.stringify(dir)})`);
const count = (h, re) => (h.match(re) || []).length;
const model = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));

test("each workspace offers six directions that identify themselves", () => {
  const g = stage();
  for (const screen of ["Courts", "Justice"]) {
    const P = g.run(GLOBAL[screen]);
    assert.deepEqual(P.dirs, DIRS, screen + " declares six directions");
    assert.equal(Object.keys(P.labels).length, 6, screen + " describes all six");
    const views = new Set();
    for (const dir of DIRS) {
      const h = html(g, screen, dir);
      assert.ok(h.length > 2000, screen + " " + dir + " renders a full screen");
      assert.ok(h.includes(`${MARKER[screen]}="${dir}"`), screen + " " + dir + " marks itself");
      assert.ok(!/undefined|NaN|\[object Object\]/.test(h.replace(/data-t="[^"]*"/g, "")), screen + " " + dir + " prints no missing field");
      views.add(h);
    }
    assert.equal(views.size, 6, screen + " directions are six distinct documents");
  }
});

test("the Court directions read the docket, the bench and the record", () => {
  const g = stage();
  const open = model(g, "G.ct.cs.filter(c=>c.lv==='F'&&c.st!=='closed')");
  const all = model(g, "G.ct.cs.filter(c=>c.lv==='F')");
  const bench = model(g, "sitting('F').map(m=>m.nm)");
  assert.ok(open.length > 0, "the fixture has a pending case");
  const casebook = html(g, "Courts", "B");
  assert.ok(casebook.includes(g.run(`esc(${JSON.stringify(open[0].nm)})`)), "the casebook carries the real caption");
  assert.match(casebook, /Provisions at issue/);
  const ledger = html(g, "Courts", "D");
  for (const c of all) assert.ok(ledger.includes(`>${c.id}</td>`), "the ledger lists case " + c.id);
  const strategy = html(g, "Courts", "C");
  assert.equal(count(strategy, /class="cv-justice /g), bench.length, "one map point per sitting justice");
  for (const nm of bench) assert.ok(strategy.includes(g.run(`esc(${JSON.stringify(nm)})`)), nm + " is named");
  const atlas = html(g, "Courts", "F");
  assert.equal(count(atlas, /class="cv-lode /g), model(g, "Object.keys(CLAIM).length"), "one lode per claim area");
  const succession = html(g, "Courts", "E");
  assert.equal(count(succession, /class="cv-seat /g), model(g, "benchOf('F').length"), "one seat per bench seat");
  assert.ok(succession.includes(g.run("esc(CTN('F'))")), "the court's own name");
});

test("the Justice directions read the live justice model", () => {
  const g = stage();
  const J = model(g, "G.S[G.home].jx");
  const operations = html(g, "Justice", "A");
  assert.ok(operations.includes(String(Math.round(J.O.v))), "the violent-crime rate is the model's");
  assert.ok(operations.includes(String(Math.round(J.bl * 12))), "the backlog in months is the model's");
  const report = html(g, "Justice", "B");
  for (const k of ["v", "p", "d"]) assert.ok(report.includes(String(Math.round(J.O[k]))), "offence rate " + k + " appears");
  const analyst = html(g, "Justice", "C");
  assert.ok(analyst.includes(g.run("Math.round(G.S[G.home].jx.cvA).toLocaleString('en-US')")), "convictions are the model's own flow");
  assert.equal(count(analyst, /class="jv-funnel-name"/g), 5, "the funnel has five stages");
  const ledger = html(g, "Justice", "D");
  assert.ok(ledger.includes(g.run("f2(G.S[G.home].jx.b.p)")), "the police appropriation is the model's");
  const brief = html(g, "Justice", "E");
  assert.ok(brief.includes(g.run("esc(sn(G.home))")), "the state is named");
  const lab = html(g, "Justice", "F");
  assert.equal(count(lab, /class="jv-lever"/g), model(g, "jTpl(G.S[G.home]).length"), "every ready bill is a lever");
});

test("the recovered defects stay fixed: no invented national averages, no flat trend line", () => {
  const raw = fs.readFileSync(path.join(__dirname, "..", "tools", "qa", "art-director", "prototypes", "justice.js"), "utf8");
  // Comments may name the defect they fix; the code and the rendered text must not carry the invention.
  const code = raw.split("\n").filter(line => !/^\s*(\/\/|\*)/.test(line)).join("\n");
  assert.ok(!/Nat\.?\s*avg/i.test(code), "no invented national average label");
  assert.ok(!/National average/i.test(code), "no invented national average label");
  // Kilo's clearance sparkline drew one constant value for every point, which is a flat line pretending to be a trend.
  assert.ok(!/60 - \(J\.clr\[c\][^)]*\)/.test(code), "no constant-value sparkline");
  const g = stage();
  for (const dir of DIRS) assert.ok(!/Nat\.?\s*avg|National average/i.test(html(g, "Justice", dir)), "Justice " + dir + " carries no invented average");
});

test("player-visible text is escaped in every direction", () => {
  const g = stage();
  const hostile = '<img src=x onerror="alert(1)">';
  g.run(`G.ct.cs[0].nm=${JSON.stringify(hostile)};G.ct.cs[0].sub=${JSON.stringify(hostile)}`);
  try {
    const escaped = g.run(`esc(${JSON.stringify(hostile)})`);
    for (const dir of DIRS) {
      const h = html(g, "Courts", dir);
      assert.ok(!h.includes(hostile), "Courts " + dir + " does not inject the raw string");
      if (h.includes("img src=x")) assert.ok(h.includes(escaped), "Courts " + dir + " shows the escaped caption");
    }
  } finally {
    g.run(`G.ct.cs[0].nm="Restored";G.ct.cs[0].sub="Restored"`);
  }
  const jh = '<b onmouseover="alert(1)">capture</b>';
  g.run(`G.S[G.home].jx.nm=${JSON.stringify(jh)}`);
  for (const dir of DIRS) assert.ok(!html(g, "Justice", dir).includes("<b onmouseover"), "Justice " + dir + " does not inject text");
});

test("drawing the screens changes nothing and consumes no randomness", () => {
  const g = stage();
  const beforeCt = g.run("JSON.stringify(G.ct)");
  const beforeNom = g.run("JSON.stringify(G.ex.nom)");
  const beforeJx = g.run("JSON.stringify(G.S[G.home].jx)");
  const beforeR = g.run("R");
  for (const screen of ["Courts", "Justice"]) for (const dir of DIRS) html(g, screen, dir);
  assert.equal(g.run("JSON.stringify(G.ct)"), beforeCt, "the court is unchanged");
  assert.equal(g.run("JSON.stringify(G.ex.nom)"), beforeNom, "nominations are unchanged");
  assert.equal(g.run("JSON.stringify(G.S[G.home].jx)"), beforeJx, "the justice model is unchanged");
  assert.equal(g.run("R"), beforeR, "the seeded RNG was not consumed");
});

test("every Court direction keeps the federal/state switch and the live docket controls", () => {
  const g = stage();
  for (const dir of DIRS) {
    const h = html(g, "Courts", dir);
    assert.match(h, /aria-label="Court system"/, "Courts " + dir + " keeps the jurisdiction switch");
    assert.match(h, /onclick="CTV='S'/, "Courts " + dir + " can reach the state courts");
    assert.match(h, /onclick="CTC=/, "Courts " + dir + " can open a case");
  }
});

test("every control names a handler the game actually defines", () => {
  const g = stage();
  for (const screen of ["Courts", "Justice"]) {
    const names = new Set();
    for (const dir of DIRS) {
      for (const m of html(g, screen, dir).matchAll(/onclick="\s*([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
    }
    assert.ok(names.size >= 2, screen + " offers real actions");
    for (const nm of names) assert.notEqual(g.run(`typeof ${nm}`), "undefined", screen + " control " + nm + " is defined");
  }
});
