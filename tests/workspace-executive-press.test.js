// U5: the Executive workspace opens with its own masthead plate and five engraved instruments (the U1 strip
// became the shared kit's instrument row), and the Press wire is a feed of distinct filings. Both replaced
// duplicate presentation — a painted scene shown twice, and wire items reprinted in the lead column — so these
// tests assert the duplicates are gone and the numbers are the state's own.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");

const pres = (seed = 61) => {
  const g = newGame("OH", "D", seed);
  g.run("render=function(){};lbills=function(){};scandal=function(){};G.bills=[];G.off=2;syncSeat();setExec('pres',G.me);tab='Executive'");
  return g;
};
// read one instrument out of the rendered strip, by its label
const fact = (h, label) => {
  const m = h.match(new RegExp('<div class="rp-stat[^"]*"><small>' + label + '</small><b>(\\d+)</b>', "i"));
  return m ? +m[1] : null;
};

// A reader is never shown the wire's internal kind. Every desk label on the Press screen comes from one map,
// and the map is chosen from the filing's own words, so a governor's signing is a New law and not a MISC.
test("the paper prints editorial desks, never the news generator's keys", () => {
  const g = pres(81);
  g.run(`G.news=[
    {id:1,h:"Federal law: Schools Act",b:"The House and Senate have passed the Schools Act."},
    {id:2,h:"Roads Act dies in the Senate",b:"The Roads Act failed on a procedural vote."},
    {id:3,h:"Ethics probe clears the mayor",b:"The commission cleared the mayor of wrongdoing."},
    {id:4,h:"A storm batters Ohio",b:"A storm knocked out power across the state."},
    {id:5,h:"Ohio wins the Senate race",b:"The seat changed hands."},
    {id:6,h:"Budget in review",b:"The budget office is reviewing the forecast."},
    {id:7,h:"Washington: Spending Discipline Act",b:"Gov. Stan Reyes (D) signs the Spending Discipline Act in Washington, 57-31; it trims state programs."},
    {id:8,h:"The state fair opens in Columbus",b:"The fair runs through the end of the month."}
  ].map(x=>({...x,q:dt()}))`);
  const h = g.run("NWS='led';PWV=0;vN()");
  // Each filing's desk label is the map's label, and where the label differs from the key the key must never
  // appear. ("Scandal" and "Politics" are ordinary desk names, so those keys are not separately forbidden.)
  for (const k of ["law", "fail", "scandal", "disaster", "politics", "econ", "misc"]) {
    const label = g.run(`deskOf('${k}')`);
    assert.match(h, new RegExp(">\\s*" + label + "\\s*·"), "an item of kind " + k + " is filed under \"" + label + "\"");
    if (label.toLowerCase() !== k) assert.doesNotMatch(h, new RegExp(">\\s*" + k + "\\s*·", "i"), "the key \"" + k + "\" is never printed");
  }
  assert.doesNotMatch(h, />\s*wash\s*·/i, "no filing prints a stray internal tag");
  assert.equal(g.run("JSON.stringify(G.news.map(x=>nkind(x)))"), JSON.stringify(["law", "fail", "scandal", "disaster", "politics", "econ", "law", "misc"]), "each filing's kind is read from its own headline and body");
  assert.equal(g.run("deskOf('law')"), "New law");
  assert.equal(g.run("deskOf('misc',1)"), "Top story", "a catch-all lead still reads as a top story");
  assert.equal(g.run("deskOf('misc')"), "In brief", "but an inside column does not");
});

test("the Executive tab opens with its own masthead plate over the painted office, then five instruments", () => {
  const g = pres();
  const h = g.run("vX()");
  assert.equal((h.match(/class="xhero"/g) || []).length, 0, "no second painted hero");
  assert.match(h, /class="rp-mast[ "]/, "the plate is the shared masthead (its compact letterhead), not a local hero");
  assert.match(h, /data-institution="executive"/);
  assert.equal((h.match(/class="rp-stat[ "]/g) || []).length, 5, "five engraved instruments, no more");
  assert.doesNotMatch(h, /Administration priorities/, "the four-card brief that restated the counts was removed");
  assert.equal(g.run("banner(0)"), "", "the Executive tab owns its masthead, so the global banner stays away");
});

// The first-view budget at 1440x900: the desk and the cabinet are the subject, so the letterhead stopped
// restating the quarter and the party that the issue panel and the dossier ribbon already state. Measured
// separately in the browser (the cabinet portrait band now starts 95px above the fold); this pins the text.
test("the Executive letterhead states the administration once and leaves the cabinet room", () => {
  const g = pres(79);
  const h = g.run("vX()");
  const mast = h.slice(0, h.indexOf("</header>") + 9);
  assert.doesNotMatch(mast, /rp-mast-foot/, "the foot line that repeated the quarter and the party is gone");
  assert.doesNotMatch(mast, /schedule slots/, "the subtitle no longer repeats the ribbon's schedule");
  assert.match(g.run("dossierRibbonH(0)"), /Quarter schedule/, "the schedule is still stated, in the dossier ribbon above the tab");
  assert.match(mast, /class="rp-mast[^"]*bare/, "the plate is marked as the variant without a foot");
  assert.match(mast, /The desk is yours/, "the issue panel still carries the quarter");
  const obs = g.run("G.off=0;syncSeat();vX()");
  assert.match(obs, /Who runs the/, "out of office the masthead still says what the page is for");
  assert.match(obs, /<p>Who runs the[\s\S]*?<\/p>/, "the explanatory line is a real subtitle, not a stray paragraph");
  assert.doesNotMatch(obs, /rp-mast-foot/, "the observing letterhead does not redecorate with a foot line either");
});

test("every instrument reads the state's own count", () => {
  const g = pres(62);
  const h = g.run("vX()");
  assert.equal(fact(h, "Decisions waiting"), g.run("openI().filter(i=>i.k==='exec').length"));
  assert.equal(fact(h, "Bills awaiting signature"), g.run("G.bills.filter(b=>b.st==='exec'&&b.lvl==='F').length"));
  assert.equal(fact(h, "Acting department heads"), g.run("ags('F').filter(a=>!headOf(a)).length"));
  assert.equal(fact(h, "Orders in force"), g.run("G.ex.ord.filter(o=>o.l==='F'&&o.st==='active').length"));
  assert.equal(fact(h, "Cases before the courts"), g.run("G.ct.cs.filter(c=>c.lv==='F'&&c.st!=='closed').length"));
  assert.equal([...h.matchAll(/class="rp-stat[ "]/g)].length, 5, "exactly the five live counts");
});

// The signature desk is the workspace's main decision: it has to say what the law would do, not only that a
// bill is waiting. These read the bill's own provision objects and the real desk facts.
const rx = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
test("each bill awaiting signature states its own provisions, not the other bill's", () => {
  const g = pres(77);
  const mk = (title, p) => g.run(`(function(){const m=who(members('USH').find(x=>!x.P).id);const b=mkB(${JSON.stringify(title)},[${JSON.stringify(p)}],{id:m.id,p:m.p},h0(),G.bid++);fileBill(b,'USH',false);b.st='exec';b.fin=b.p;b.ver.USH=b.p;return b.id})()`);
  const a = mk("Roads Act", { t: "sp", k: "inf", d: 1 }), b = mk("Schools Act", { t: "sp", k: "edu", d: 1 });
  const da = g.run(`D(G.bills.find(x=>x.id==${a}).p[0],h0(),true)`), db = g.run(`D(G.bills.find(x=>x.id==${b}).p[0],h0(),true)`);
  assert.ok(da && db && da !== db, "two different provisions read differently: " + da + " / " + db);
  const h = g.run("vX()");
  assert.match(h, new RegExp('<p class="sig-provisions">' + rx(cap(da)) + '.</p>'), "the first bill's own provision is in its signature block");
  assert.match(h, new RegExp('<p class="sig-provisions">' + rx(cap(db)) + '.</p>'), "the second bill's own provision too");
  assert.equal((h.match(new RegExp(rx(cap(da)), "g")) || []).length, 1, "it is stated once, not copied onto the other row");
  assert.equal((h.match(new RegExp(rx(cap(db)), "g")) || []).length, 1, "and so is the second");
  assert.match(h, new RegExp('data-bill="' + a + '"[\\s\\S]*?setAct\\(' + "'x" + a + "',1\\)"), "the real sign handler stays beside the text");
});

test("the signature desk carries both chambers' passage and the veto margin beside the controls", () => {
  const g = pres(78);
  const id = g.run(`(function(){const m=who(members('USH').find(x=>!x.P).id);const b=mkB('Trade Enforcement Act',[{t:'tariff',d:2}],{id:m.id,p:m.p},h0(),G.bid++);fileBill(b,'USH',false);b.st='exec';b.fin=b.p;b.ver.USH=b.p;b.rc=[{ch:'USH',y:212,n:201,q:qlab(G.n.q),kind:'pass'},{ch:'USS',y:58,n:40,q:qlab(G.n.q),kind:'pass'}];return b.id})()`);
  const h = g.run("vX()");
  const rows = h.split('<div class="sig-row" data-bill="');
  const row = rows.find(x => x.startsWith(id + '"')) || "";
  assert.ok(row, "the bill has a signature row");
  assert.match(row, /class="sig-side"/, "the desk facts sit beside the paper");
  assert.match(row, /U\.S\. House: 212 Yea, 201 Nay/, "the House passage is reported");
  assert.match(row, /U\.S\. Senate: 58 Yea, 40 Nay/, "and the Senate's");
  assert.match(row, /overriding a veto/, "the margin against an override is stated");
  assert.match(row, /Carried by /, "and who carried the bill");
  assert.equal((row.match(/setAct\('x/g) || []).length, 2, "one sign and one veto control, not a third path");
});

test("a bill on the desk moves the signature instrument and is listed where the count points", () => {
  const g = pres(63);
  const before = fact(g.run("vX()"), "Bills awaiting signature");
  g.run(`(function(){const m=who(members('USH').find(x=>!x.P).id);const b=mkB('Trade Enforcement Act',[{t:'sp',k:'inf',d:1}],{id:m.id,p:m.p},h0(),G.bid++);fileBill(b,'USH',false);b.st='exec';b.fin=b.p;b.ver.USH=b.p})()`);
  const h = g.run("vX()");
  assert.equal(fact(h, "Bills awaiting signature"), before + 1, "the strip reads the new bill");
  assert.match(h, /Trade Enforcement Act/, "and it appears in the panel the fact links to");
  assert.match(h, /id="exec-program"/, "the target element exists for the jump");
});

test("a player-typed bill title stays escaped inside the strip's panels", () => {
  const g = pres(64);
  g.run(`(function(){const m=who(members('USH').find(x=>!x.P).id);const b=mkB('<img src=x>',[{t:'sp',k:'inf',d:1}],{id:m.id,p:m.p},h0(),G.bid++);fileBill(b,'USH',false);b.st='exec';b.fin=b.p;b.ver.USH=b.p})()`);
  const h = g.run("vX()");
  assert.ok(!/<img src=x>/.test(h), "the raw tag never reaches the page");
  assert.match(h, /&lt;img src=x&gt;/);
});

// The banner contract the gameplay-art atlas reads. Press and Nation own their screens, so the generic
// scene banner must stay away; Elections keeps the painted editorial hero the atlas photographs. The atlas
// once waited for an editorial hero on the Press screen and failed against the interface that replaced it.
test("Press and Nation own their screens, so no generic banner is stacked above them", () => {
  const g = newGame("OH", "D", 82);
  g.run("render=function(){};G.news=[{id:1,h:'Federal law: Schools Act',b:'The House passed the Schools Act.'}].map(x=>({...x,q:dt()}))");
  for (const t of ["News", "State"]) assert.equal(g.run(`tab='${t}';banner(0)`), "", t + " renders no global banner");
  assert.match(g.run("tab='Elections';banner(0)"), /^<header class="scene editorial-hero"/, "Elections keeps the painted editorial hero the atlas screenshots");
  assert.match(g.run("tab='News';vN()"), /^<section class="paper press-edition press-front"/, "Press opens with its press front");
  assert.match(g.run("vN()"), /class="press-front-head"[\s\S]*class="press-front-nav"/, "the front carries its own masthead and edition switch");
  assert.match(g.run("tab='State';vO()"), /^<header class="rp-mast[^>]*data-institution="state"/, "Nation opens with its report masthead");
});

test("the Press wire is a feed of distinct filings, not a paragraph reprinted in the lead", () => {
  const g = newGame("OH", "D", 65);
  g.run("render=function(){};G.buzz=[{k:'refile',t:'Rep. A refiles the Roads Act.'},{k:'favor',t:'Sen. B calls in a favor.'}]");
  const h = g.run("vN()");
  assert.match(h, /class="wire"/);
  assert.equal((h.match(/class="wire-item"/g) || []).length, 2, "one row per filing");
  assert.doesNotMatch(h, /Capitol notebook/, "the lead column no longer reprints the wire");
  assert.equal(h.split("Rep. A refiles the Roads Act.").length - 1, 1, "one screen reports a filing once");
});

test("a quiet quarter says so instead of rendering an empty feed", () => {
  const g = newGame("OH", "D", 66);
  g.run("render=function(){};G.buzz=[]");
  const h = g.run("vN()");
  assert.match(h, /wire-empty/);
  assert.doesNotMatch(h, /class="wire-item"/);
});

test("wire copy and its kind label are escaped", () => {
  const g = newGame("OH", "D", 67);
  g.run("render=function(){};G.buzz=[{k:'<b>x</b>',t:'<img src=x onerror=alert(1)>'}]");
  const h = g.run("vN()");
  assert.ok(!/<img src=x/.test(h), "the raw tag never reaches the page");
  assert.match(h, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.ok(!/<b>x<\/b>/.test(h), "the kind label is escaped too");
});

// U2 batch: the Justice measure row reports numbers, and the Courts summary no longer restates the bench counts.
test("every Justice measure on the row is a number, with the court's condition as the note", () => {
  const g = newGame("OH", "D", 68);
  g.run("render=function(){};for(let i=0;i<3;i++)tick(1)");
  const h = g.run("vJust()");
  assert.match(h, /Convictions/);
  const vals = [...h.matchAll(/<div class="kp[^"]*"><small>[^<]+<\/small><b>([^<]+)<\/b>/g)].map(m => m[1]);
  assert.equal(vals.length, 6, "six measures");
  assert.ok(vals.every(v => /^\d+(\.\d+)?(%|% full)?$/.test(v)), "a status phrase is not a measure: " + vals.join(", "));
  assert.match(h, /courts (backlogged|keeping up)/, "the condition is still said, in words");
});

test("the Courts summary does not restate the counts the bands already show", () => {
  const g = newGame("OH", "D", 69);
  g.run("render=function(){}");
  const h = g.run("benchH('F')");
  const sum = (h.match(/<div class="judicial-alignment-heading">([\s\S]*?)<\/div>/) || [])[1] || "";
  assert.match(sum, /bench (leans|is|centrist|liberal|conservative)/, "the summary still states the bench's balance: " + sum);
  assert.ok(!/\d/.test(sum.replace(/<[^>]+>/g, "")), "no digits in the summary: " + sum.replace(/<[^>]+>/g, ""));
  assert.match(h, /PHILOSOPHY OF THE BENCH/);
});

// U3 batch: Nation opens on its measure keys, Economy's change panel headlines the change, Energy states a
// shared planning rationale once, and the chart summary never prints a meaningless "Change: +0".
test("Nation puts the measure keys and the trend they set before the map", () => {
  const g = newGame("OH", "D", 70);
  g.run("render=function(){};for(let i=0;i<4;i++)tick(1)");
  const h = g.run("vO()");
  assert.ok(h.indexOf("nation-measures") < h.indexOf("nation-atlas"), "the keys open the screen");
  assert.ok(h.indexOf("nation-trend") < h.indexOf("nation-state-record"), "the chart they set sits beside the map");
  assert.equal((h.match(/aria-label="[^"]*: [^"]*\. (Showing trend|View trend)"/g) || []).length, 6, "six measures");
  assert.match(h, /<details class="nation-why"><summary>What drives this measure<\/summary>/, "the model's arithmetic is behind a summary");
  assert.match(h, /<details class="nation-why"><summary>What drives these figures<\/summary>/, "so is the state record's");
});

test("Economy's year panel headlines the change, not the level the measure row already shows", () => {
  const g = newGame("OH", "D", 71);
  g.run("render=function(){};for(let i=0;i<6;i++)tick(1)");
  const h = g.run("vEc()");
  const grid = (h.match(/<section class="c economic-year">[\s\S]*?<\/section>/) || [])[0] || "";
  assert.ok(grid, "the year panel renders once a year of history exists");
  const values = [...grid.matchAll(/<b>([^<]+)<\/b>/g)].map(m => m[1]);
  assert.ok(values.length >= 4, "four measures of change");
  assert.ok(values.every(v => /pts$/.test(v)), "the headline is the change in points: " + values.join(", "));
  assert.match(grid, /now [\d.]+%, was [\d.]+%/, "the levels are context");
});

test("Energy states a shared planning rationale once, not once per project", () => {
  const g = newGame("OH", "D", 72);
  g.run("render=function(){};for(let i=0;i<3;i++)tick(1)");
  g.run(`(function(){const s=G.S[G.home],E=s.en,why="the utility needs firm capacity: reserve margin is heading below 17%";for(let i=0;i<3;i++)E.pj.push({id:900+i,src:"gas",gw:.8,own:"util",st:"build",tp:0,tb:6,tb0:8,cost:950,opp:.3,lit:0,nm:"Test Site "+i+" Gas Plant",q:G.n.q,why,spent:0,fd:0,ov:0})})()`);
  const h = g.run("vEnergy()");
  assert.equal((h.match(/Why these are being built/g) || []).length, 1, "one rationale line");
  assert.equal(h.split("reserve margin is heading below 17%").length - 1, 1, "the reason is written once");
  assert.equal((h.match(/In permitting|Under construction/g) || []).length >= 3, true, "each project keeps its own status");
});

test("the chart summary says a flat quarter is unchanged instead of Change: +0", () => {
  const g = newGame("OH", "D", 73);
  const flat = g.run("lineChart([{n:'X',c:'#fff',d:[1,2,2]}],{labels:['A','B','C']})");
  assert.match(flat, /Unchanged this quarter/);
  assert.doesNotMatch(flat, /Change: \+0</);
  const moved = g.run("lineChart([{n:'X',c:'#fff',d:[1,2,3.4]}],{labels:['A','B','C']})");
  assert.match(moved, /Change: \+1\.4 this quarter/);
});

// Second artistic pass: the bench loads its portraits before the first frame, states its lean once, and each
// report banner names what the report covers instead of repeating the heading above it.
test("the bench portraits are fetched eagerly, so the first frame is not nine empty frames", () => {
  // The painted library has to be present: with no library the portraits are drawn in SVG and never fetched.
  const LIB = []; let n = 0;
  for (const g of [0, 2]) for (const sk of [[0, 1], [2, 3], [4, 5], [6, 7]]) for (const hc of ["black", "brown", "blond", "grey"]) for (const gl of [0, 1]) LIB.push({ i: "t" + String(n++).padStart(3, "0"), g, sk, hc: ["black", "brown", "red", "blond", "grey"].indexOf(hc), fh: 0, gl, b: [0, 1, 2] });
  const g = newGame("OH", "D", 74);
  g.run("render=function(){};PFL=" + JSON.stringify(LIB) + ";G.off=2;syncSeat();setExec('pres',G.me);for(let i=0;i<4;i++)tick(1);CTV='F'");
  const h = g.run("vCt()");
  const at = h.indexOf('<div class="c judicial-bench">');
  const bench = at < 0 ? "" : h.slice(at);
  assert.ok(bench.includes('class="bench"'), "the bench renders");
  assert.match(bench, /loading="eager"/, "portraits above the fold are requested immediately");
  assert.doesNotMatch(bench, /loading="lazy"/, "none of the bench portraits waits for a scroll");
});

test("the bench states its lean once, rather than in a paragraph and again in a heading", () => {
  const g = newGame("OH", "D", 75);
  g.run("render=function(){};G.off=2;syncSeat();setExec('pres',G.me);for(let i=0;i<4;i++)tick(1);CTV='F'");
  const h = g.run("vCt()");
  assert.equal((h.match(/Alignment, not predicted votes/g) || []).length, 1);
  assert.doesNotMatch(h, /bands below place each justice/);
  assert.match(h, /The bench leans <b>[a-z]+<\/b>\./, "the lean is stated once, at the top of the bands");
});

test("each report banner names the scope of its report, not its own title again", () => {
  const g = newGame("OH", "D", 76);
  g.run("render=function(){};for(let i=0;i<3;i++)tick(1)");
  for (const [call, want, old] of [
    ["vEnergy()", "Generation, capacity and bills", "Infrastructure report"],
    ["vJust()", "Police, courts and corrections", "Public institutions"],
    ["vEc()", "Output, prices and the labor market", "Economic outlook"],
  ]) {
    const h = g.run(call);
    assert.match(h, new RegExp(want), call + " banner states its scope");
    assert.doesNotMatch(h, new RegExp(old), call + " does not restate the heading");
  }
});
