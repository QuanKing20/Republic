// UI completion pass: citizen start, Poll Watch, tooltips, first-day checklist, help (contrast of key styles).
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), { load } = require("./harness"), { htmlToText } = require("../tools/qa/html-text.js");
const cfg = (start, extra = "") => `({st:"OH",pt:"D",sd:"21",se:"comp",nm:"Cass <i>Rowe</i>",ix:-40,start:"${start}",pri:["edu","hlt"]${extra}})`;
function begin(start) { const g = load(); g.run(`newGame(${cfg(start)})`); g.run("render=function(){}"); return g; }

test("citizen start: no office, no seat, a real first story, escaped name", () => {
  const g = begin("citizen");
  assert.equal(g.run("G.off"), -1); assert.equal(g.run("G.me.cit"), 1); assert.equal(g.run("G.run"), "none");
  assert.equal(g.run("OFFN()"), "Private citizen");
  assert.ok(g.run("sxOpen().some(s=>s.k=='out')"), "the build-your-base story exists from day one");
  assert.ok(g.run("sxOpen().find(s=>s.k=='out').pend"), "its first decision is already posted");
  assert.ok(!g.run("G.me.nm").includes("<i>"));
});
test("organizer start begins with more standing than a citizen", () => {
  const a = begin("citizen"), b = begin("organizer");
  assert.equal(b.run("G.me.cit"), 2); assert.equal(b.run("OFFN()"), "Community organizer");
  assert.ok(b.run("oo().org") > a.run("oo().org"), "organizers have a volunteer base");
  assert.ok(b.run("viab('seat').s") > a.run("viab('seat').s"));
});
test("citizen actions raise name recognition, organization and funds; they cost schedule slots", () => {
  const g = begin("citizen"), sid = g.run("sxOpen().find(s=>s.k=='out').id");
  const nid0 = g.run("G.me.nid||0"), org0 = g.run("oo().org"), cash0 = g.run("G.cash"), cap0 = g.run("G.cap");
  g.run(`sxDo(${sid},'door')`); assert.ok(g.run("G.me.nid") > nid0, "door-knocking raises name recognition");
  assert.ok(g.run("oo().org") > org0, "and brings volunteers"); assert.equal(g.run("G.cap"), cap0 - 1);
  g.run(`sxDo(${sid},'fund')`); assert.ok(g.run("G.cash") > cash0, "a fundraiser raises money");
  assert.equal(g.run("sxAskOf(sxOpen().find(s=>s.k=='out')).opts.find(o=>o.id=='door').lock"), "already done at this stage");
});
test("citizens are not entered in elections until they declare", () => {
  const g = begin("citizen");
  for (let i = 0; i < 6; i++) g.run("tick(1)");
  assert.equal(g.run("G.run"), "none"); assert.equal(g.run("G.off"), -1);
  assert.ok(!g.run("(G.inbox||[]).some(i=>/old constituents/i.test(i.t||''))"));
});
test("citizen viability lists real, measurable items and never blocks filing", () => {
  const g = begin("citizen"), v = g.run("viab('seat')");
  assert.ok(v.items.length >= 4 && v.items.every(i => i.need > 0)); assert.ok(v.s < .5 && /long shot|underdog/i.test(v.lbl));
  const lg = g.run("legal('seat')"); assert.ok(lg.sig && /petition signatures/.test(lg.bar), "a first-time candidate needs ballot-access signatures, nothing else bars filing"); g.run("G.me.gr={sig:500,acc:[],ev:{}}"); assert.ok(g.run("legal('seat').ok"), "with the signatures, legal eligibility is the only lock");
});
test("citizen game survives save and load without creating people or changing state", () => {
  const g = begin("citizen"); g.run("tick(1)");
  const t = g.run("saveText()"), h = load(); assert.ok(h.run(`loadText(${JSON.stringify(t)})`));
  assert.equal(h.run("G.me.cit"), 1); assert.equal(h.run("G.off"), -1); assert.equal(h.run("saveText()"), t);
});
test("the desk of a citizen renders and does not mutate the game or consume the random stream", () => {
  const g = load(); g.run(`newGame(${cfg("citizen")})`);
  const s1 = g.run("JSON.stringify(G)"), r0 = g.run("R");
  const h = g.run("vOf()"); assert.match(h, /Your path to the ballot/); assert.match(h, /Grassroots network/); assert.match(g.run("dossierRibbonH(0)"), /Name recognition/);
  assert.equal(g.run("JSON.stringify(G)"), s1, "rendering the desk changes nothing"); assert.equal(g.run("R"), r0, "and consumes no random numbers");
});
test("Poll Watch renders from real state, is read-only and has no NaN", () => {
  const g = load(); g.run(`newGame(${cfg("office")})`); for (let i = 0; i < 4; i++) g.run("tick(1)");
  const s0 = g.run("JSON.stringify(G)"); g.run("PWV=1");
  const h = g.run("pollWatchH()"); g.run("PWV=0");
  assert.match(h, /Poll Watch/); assert.ok(!/NaN|undefined|\[object/.test(h), "no broken values");
  assert.equal(g.run("JSON.stringify(G)"), s0, "Poll Watch never mutates the game");
});
test("the first-day checklist resolves as the player acts and can be closed", () => {
  const g = load(); g.run(`newGame(${cfg("office")})`); g.run("render=function(){}");
  assert.equal(g.run("G.intro"), 1, "a new legislator starts with the briefing open");
  g.run("G.plat=[]"); assert.equal(g.run("fdOK()[0]"), false, "no platform yet");
  assert.doesNotMatch(g.run("fdDone()"), /Continue to your desk/);
  g.run("G.plat=['edu','hlt','inf']");
  assert.equal(g.run("fdOK()[0]"), true); assert.match(g.run("fdDone()"), /Platform filed/);
  assert.match(g.run("vOf()"), /Platform filed/); g.run("G.intro=0"); assert.doesNotMatch(g.run("vOf()"), /Platform filed/, "closing the card removes it from the desk");
});
test("top-bar chips are tooltipped with text from the help table", () => {
  const g = load(); g.run(`newGame(${cfg("office")})`);
  g.run("render0()"); const app = g.el("app").innerHTML;
  assert.ok((app.match(/class="chip[^"]*"[^>]*data-t=|data-t="[^"]+"[^>]*class="chip/g) || []).length >= 5, "five top-bar chips carry tooltips");
});
test("contrast: muted text meets 4.5:1 on the card background", () => {
  const css = fs.readFileSync(path.join(__dirname, "../src/ui3.css"), "utf8");
  const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const mut = /--mut:(#[0-9a-f]{6})/i.exec(css)[1];
  assert.ok(cr(mut, "#121a26") >= 4.5, "muted text on cards is readable: " + cr(mut, "#121a26").toFixed(2));
});

test("the guide: every topic is reachable, searchable, well formed and covers every screen", () => {
  const g = load(); g.run(`newGame(${cfg("office")})`);
  const ids = g.run("GT.map(t=>t.id)"), cats = g.run("GCAT.map(c=>c[0])");
  assert.equal(new Set(ids).size, ids.length, "topic ids are unique");
  assert.ok(ids.length >= 30, "a real guide, not a stub: " + ids.length);
  for (const t of g.run("GT")) { assert.ok(cats.includes(t.c), t.id + " has a category"); assert.ok(htmlToText(t.h, { drop: [], sep: "", decode: false }).length > 40, t.id + " has content"); assert.ok(!/\b[Cc]entre\b|\bfavour|\bcolour/.test(t.h), t.id + " uses American English"); }
  for (const [tab, id] of Object.entries(g.run("GTAB"))) { assert.ok(ids.includes(id), tab + " maps to a topic"); assert.ok(g.run("TABS.some(t=>t[0]==" + JSON.stringify(tab) + ")"), tab + " is a real tab"); }
  for (const t of g.run("TABS.map(t=>t[0])")) assert.ok(g.run(`GTAB[${JSON.stringify(t)}]`), t + " has a screen guide");
  g.run('GQ="quorum"'); assert.match(g.run("gListH()"), /Glossary/); g.run('GQ="zzzzqq"'); assert.match(g.run("gListH()"), /No topic matches/);
  g.run('GQ="<b>x"'); assert.ok(!g.run("gListH()").includes("<b>x"), "search text is escaped");
  g.run('GQ=""'); for (const id of ids) assert.match(g.run(`gBodyH(${JSON.stringify(id)})`), /<h2>/);
});
test("the guide opens on the topic of the current screen and does not change the game", () => {
  const g = load(); g.run(`newGame(${cfg("office")})`); g.run("tab='Draft'");
  const s0 = g.run("JSON.stringify(G)"), r0 = g.run("R");
  g.run("openGuide()"); assert.equal(g.run("GCUR"), "s-draft"); assert.equal(g.run("HLP"), 1);
  assert.match(g.run("drawerH()"), /How to Play/); assert.equal(g.run("JSON.stringify(G)"), s0); assert.equal(g.run("R"), r0);
});

test("the handbook starts closed: no category and no section is open until the player asks", () => {
  const g = load(); g.run(`newGame(${cfg("office")})`); g.run("tab='Draft'");
  const open = h => (h.match(/<details[^>]*\sopen[\s>]/g) || []).length;
  g.run('openGuide("welcome",0)'); g.run('GOPEN={}'); g.run('GCUR="welcome"'); g.run("GOPEN[gCatOf('welcome')]=false");
  assert.equal(open(g.run("gListH()")), 0, "every category is closed in the plain index");
  for (const id of g.run("GT.map(t=>t.id)")) { g.run("GMODE=0"); assert.equal(open(g.run(`gBodyH(${JSON.stringify(id)},0)`)), 0, id + " has no open section by default"); }
  // contextual help opens the sections of the current screen's topic; search opens only matching sections
  const t = g.run("GTAB.Draft"); assert.ok(open(g.run(`gBodyH(${JSON.stringify(t)},"ctx")`)) >= 1, "contextual help opens sections");
  g.run('GQ="quorum"'); assert.ok(open(g.run("gListH()")) >= 1, "a search opens the categories that match");
  g.run('GQ="quorum"'); const gl = g.run("GT.find(x=>/quorum/i.test(x.h)).id"); assert.ok(open(g.run(`gBodyH(${JSON.stringify(gl)},"search")`)) >= 1, "a search result opens the matching section");
  g.run('GQ=""'); g.run("openGuide()"); assert.equal(g.run("GMODE"), "ctx", "the H key and top-bar button are contextual help"); g.run('openGuide("welcome",0)'); assert.equal(g.run("GMODE"), 0, "the rail entry is the plain handbook");
});
