// Round 3: the production Courts and Justice workspaces. These replace the prototype-only suite — the candidates were
// integrated into src/govui.js and src/justui.js, so the contracts below are the live screens' own.
//
// The tests exist because both recovered PRs failed in hosted CI on exactly these contracts: #178 removed the
// `[aria-label="Judicial report"] .subnav` locator the visual atlas clicks, and #179 broke the measure row and the
// banner scope. Every number asserted here is read from the model in the same run, so a screen cannot pass by
// printing a plausible constant.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");

const FIXTURE = `render=function(){};G.intro=0;G.plat=['edu','hlt'];G.inbox=[];
  for(let i=0;i<16;i++)tick(1);
  G.en=null;PRO=null;HLP=0;MNU=0;G.off=2;syncSeat();setExec('pres',G.me);
  G.ct.sc.F[1]=null;G.ct.vac=[{lv:'F',i:1,q:G.n.q-9}];ctBench();
  CTV='F';CTC=null;JSUB='st'`;
const stage = (seed = 21) => { const g = newGame("OH", "D", seed); g.run(FIXTURE); return g; };
const count = (h, re) => (h.match(re) || []).length;
const js = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));

test("the Courts tab keeps the locator the visual atlas clicks", () => {
  // tools/qa/gui/gameplay-art-preview.js:305 clicks this exact element; #178 timed out here for 30 s.
  const g = stage(61), h = g.run("vCt()");
  assert.match(h, /aria-label="Judicial report"/, "the report is still labelled for the atlas");
  const nav = h.slice(h.indexOf('<div class="subnav">'), h.indexOf("</div>", h.indexOf('<div class="subnav">')));
  assert.ok(nav.includes("<button"), "the jurisdiction switch is inside .subnav, not a second toolbar");
  assert.match(nav, />Federal courts</);
  assert.match(nav, /onclick="CTV='S'/, "the state courts are one click away");
  assert.match(nav, /aria-pressed="/, "the active jurisdiction is announced");
});

test("the bench strip counts the court it describes", () => {
  const g = stage(62), h = g.run("vCt()");
  const model = js(g, `({seats:G.ct.sc.F.length,filled:G.ct.sc.F.filter(Boolean).length,
    open:G.ct.cs.filter(c=>c.lv==='F'&&c.st!=='closed').length,pr:G.ct.pr.filter(p=>p.lv==='F').length})`);
  const stats = h.slice(h.indexOf('<div class="court-strip-stats">'), h.indexOf("</section>", h.indexOf('<div class="court-strip-stats">')));
  const value = label => (stats.match(new RegExp("<small>" + label + "</small><b>([^<]+)</b>")) || [])[1];
  assert.equal(value("Seats"), model.filled + " / " + model.seats, "seats filled are the bench's own");
  assert.equal(value("Docket"), String(model.open), "the docket count is the open cases");
  assert.equal(value("Precedent"), String(model.pr), "the precedent count is the register's");
  assert.match(h, /Nothing is pending\.|cases? pending\./, "the strip says the state in words");
  assert.match(h, new RegExp(model.filled + " of " + model.seats + " seats confirmed"), "the sentence and the stat use the same word for a confirmed seat");
  const next = js(g, "(function(){const o=G.ct.cs.filter(c=>c.lv==='F'&&c.st!=='closed').sort((a,b)=>a.due-b.due)[0];return o?Math.max(0,o.due-G.n.q):null})()");
  const nr = h.slice(h.indexOf("<small>Next ruling</small>"));
  assert.match(nr, new RegExp("<b>" + (next == null ? "—" : next) + "</b>"), "the next ruling is the soonest open case, in quarters");
  assert.match(nr, new RegExp(next == null ? "scheduled" : next === 1 ? "quarter away" : "quarters away"), "the unit is written out under the number");
});


test("the bench panel counts each justice by the label on that justice's own card", () => {
  // The old panel cut liberal/centrist at ±.15 while the cards (ph()) cut at ±.2, so a justice printed "centrist"
  // could be counted as a liberal or a conservative. The nomination card compounded it: it printed a mean
  // ("centrist") and the same sentence called the bench "leans right".
  const bench = phs => {
    const g = newGame("OH", "D", 73);
    g.run(`render=function(){};G.intro=0;G.plat=['edu','hlt'];G.inbox=[];
      for(let i=0;i<16;i++)tick(1);
      G.en=null;PRO=null;HLP=0;MNU=0;G.off=2;syncSeat();setExec('pres',G.me);
      G.ct.sc.F[1]=null;
      (function(){const L=sitting('F'),P=${JSON.stringify(phs)};L.forEach((m,i)=>m.ph=P[i])})();
      G.ct.vac=[{lv:'F',i:1,q:G.n.q-9}];ctBench();CTV='F';CTC=null;JSUB='st'`);
    return g;
  };
  const bands = h => Object.fromEntries([...h.matchAll(/<div class="judicial-band (lib|mid|con)"><span>[^<]+<\/span><strong>(\d+)<\/strong>/g)].map(m => [m[1], +m[2]]));
  const cards = h => [...h.matchAll(/data-philosophy="(lib|mid|con)"/g)].map(m => m[1]);
  const tally = a => a.reduce((o, k) => (o[k] = (o[k] || 0) + 1, o), {});

  const tied = bench([-.5, -.5, -.5, -.5, .5, .5, .5, .5]), th = tied.run("vCt()");
  assert.deepEqual(bands(th), { lib: 4, mid: 0, con: 4 }, "a 4-4 bench is four and four, with no invented centrist");
  assert.deepEqual(tally(cards(th)), { lib: 4, con: 4 }, "every card carries the band its label belongs to");
  assert.match(th, /Current bench balance: 4 liberals, 0 centrists, 4 conservatives\./, "the card prints the split that the panel shows");
  assert.match(th, /the bench is evenly split/, "a tie says it is even");
  assert.ok(!/the bench leans right/.test(th), "the same card cannot say 'centrist' and 'leans right'");

  const gap = bench([-.5, -.5, -.5, -.17, .5, .5, .5, .5]), gh = gap.run("vCt()");
  const centristCards = js(gap, "sitting('F').filter(m=>ph(m.ph)==='centrist').length");
  assert.equal(centristCards, 1, "one justice is printed as centrist on the card");
  assert.equal(bands(gh).mid, centristCards, "the panel counts that justice as a centrist, not a liberal");
  assert.deepEqual(bands(gh), { lib: 3, mid: 1, con: 4 }, "the panel's three counts sum to the sitting bench");
  assert.deepEqual(tally(cards(gh)), { lib: 3, mid: 1, con: 4 }, "cards and panel agree at the .15-.2 gap");
  assert.match(gh, /Current bench balance: 3 liberals, 1 centrist, 4 conservatives\./);
  assert.equal(bands(gh).lib + bands(gh).mid + bands(gh).con, gap.run("sitting('F').length"), "no justice is counted twice");
});

test("the docket funnel counts every open case once, in its own stage", () => {
  const g = stage(63);
  g.run(`G.ct.cs.push(
    {id:9001,lv:'F',st:'inj',provs:[],hist:[],refs:[],t:'A',nm:'A v. B',sub:'A',claim:'approp',q:G.n.q,due:G.n.q+1},
    {id:9002,lv:'F',st:'trial',provs:[],hist:[],refs:[],t:'C',nm:'C v. D',sub:'C',claim:'approp',q:G.n.q,due:G.n.q+1},
    {id:9003,lv:'F',st:'appeal',provs:[],hist:[],refs:[],t:'E',nm:'E v. F',sub:'E',claim:'approp',q:G.n.q,due:G.n.q+2},
    {id:9004,lv:'F',st:'sc',provs:[],hist:[],refs:[],t:'G',nm:'G v. H',sub:'G',claim:'approp',q:G.n.q,due:G.n.q+3})`);
  const model = js(g, `G.ct.cs.filter(c=>c.lv==='F'&&c.st!=='closed').map(c=>c.st)`);
  const h = g.run("vCt()");
  const stages = h.slice(h.indexOf('class="court-stages"'), h.indexOf("</div></div>", h.indexOf('class="court-stages"')));
  const shown = [...stages.matchAll(/<span>([^<]+)<\/span><i><u style="width:[^"]*"><\/u><\/i><b>(\d+)<\/b>/g)].map(m => [+m[2], m[1]]);
  assert.equal(shown.length, 4, "four stages are drawn");
  assert.equal(shown.reduce((a, x) => a + x[0], 0), model.length, "the funnel sums to the open docket");
  const byStage = { inj: "Injunction", trial: "Trial", appeal: "Appeal", sc: "Supreme Court" };
  for (const [n, label] of shown) {
    const want = model.filter(st => byStage[st] === label).length;
    assert.equal(n, want, label + " holds exactly its own cases");
  }
  assert.ok(shown.every(([n]) => n > 0), "the fixture puts a case in every stage");
});

test("a case opens on its provisions, and a ruling shows the vote it was decided by", () => {
  const g = stage(64);
  const id = g.run(`ctOpen({src:'law',lv:'F',t:'Test Appropriations Act',P:[{t:'approp',d:1},{t:'sp',d:1}],refs:[],own:0}).id`);
  const closedCase = () => js(g, "G.ct.cs.find(c=>c.id===" + id + ")");
  const c0 = closedCase();
  assert.equal(c0.provs.length, 2, "the measure's two provisions are at issue");
  g.run(`CTC=${id}`);
  const open = g.run("vCt()");
  assert.ok(open.includes(g.run(`esc(${JSON.stringify(c0.provs[0].desc)})`)), "the provision is named, not summarised");
  assert.match(open, /at issue|<span class="pill">at issue<\/span>|<span class="pill bad">struck/, "each provision carries its state");
  // Advance the case to a ruling through the model's own procedure, then render the closed record.
  g.run(`(function(){const c=G.ct.cs.find(x=>x.id===${id});ctAdv(c);if(c.st!=='closed')ctAdv(c);if(c.st!=='closed')ctClose(c,c.inv||[])})()`);
  const c1 = closedCase();
  assert.equal(c1.st, "closed", "the case is decided");
  assert.ok(c1.hist.length >= 1, "the case recorded a ruling");
  const last = c1.hist[c1.hist.length - 1], vote = last.vt[0];
  const h = g.run("vCt()");
  assert.match(h, /Preliminary injunction|Trial ruling|Appeals ruling|Supreme Court ruling/, "the ruling names its stage");
  if (last.tier > 0) {
    assert.ok(h.includes(`by ${vote.y}–${vote.n}`), "an appellate ruling prints the panel's real vote " + vote.y + "–" + vote.n);
    assert.match(h, /Closed: (measure upheld|measure struck down|partly struck down) by \d+–\d+/, "the record states the margin that decided it");
  } else {
    // Reproduced: a single district judge's decision was published as "Closed: measure upheld by 0–1", which reads as a
    // court that voted one against itself. A one-judge ruling is named; it is not a vote.
    const judge = g.run(`esc(G.ct.cs.find(c=>c.id===${id}).judge.nm)`);
    assert.ok(h.includes(`by ${judge}`), "the trial judge who decided it is named");
    assert.ok(!h.includes(`by ${vote.y}–${vote.n}`), "one judge's decision is not printed as a 0–1 vote");
    const verdict = { upheld: "measure upheld", struck: "measure struck down", partial: "partly struck down", moot: "moot" }[c1.res];
    assert.ok(verdict, "the ruling has a recorded outcome: " + c1.res);
    assert.ok(h.includes(`Closed: ${verdict} by ${judge}`), "the closed record names its author and states the outcome it recorded: " + verdict);
  }
  // A three-judge panel is a real vote, and the margin must be published with its members counted.
  const id2 = g.run(`ctOpen({src:'law',lv:'F',t:'Second Test Act',P:[{t:'approp',d:1},{t:'sp',d:1}],refs:[],own:1}).id`);
  g.run(`(function(){const c=G.ct.cs.find(x=>x.id===${id2});c.nodef=1;c.st='appeal';c.due=G.n.q;ctAdv(c)})()`);
  const ap = js(g, `G.ct.cs.find(c=>c.id===${id2}).hist.filter(h=>h.tier===1)[0]`);
  assert.ok(ap, "the case reached the appeals panel");
  assert.equal(ap.vt[0].y + ap.vt[0].n, 3, "three judges heard the appeal");
  g.run(`CTC=${id2}`);
  const h2 = g.run("vCt()");
  assert.ok(h2.includes(`${ap.vt[0].y}–${ap.vt[0].n}`), "the panel's vote is published: " + ap.vt[0].y + "–" + ap.vt[0].n);
});

test("two lawsuits over the same measure are distinguishable on the desk", () => {
  // Three decision cards can be live at once; two over the same act printed identical titles and identical bodies, so the
  // player could not tell them apart or tell which had already been answered.
  const g = stage(76);
  const ids = js(g, `[ctOpen({src:'law',lv:'F',t:'One Act',P:[{t:'approp',d:1}],refs:[],own:1}).id,
    ctOpen({src:'law',lv:'F',t:'One Act',P:[{t:'approp',d:1}],refs:[],own:1}).id]`);
  assert.equal(ids.length, 2, "two separate cases exist");
  const items = js(g, `openI().filter(i=>i.sub==='ctarg'&&i.cid!=null).map(i=>({t:i.t,b:i.body,cid:i.cid}))`).filter(i => ids.includes(i.cid));
  assert.equal(items.length, 2, "each case has its own decision on the desk");
  assert.notEqual(items[0].t, items[1].t, "the two decisions do not share one title");
  for (const it of items) {
    assert.ok(it.t.includes(String(it.cid)), "the docket number identifies the case: " + it.t);
    assert.match(it.b, /Filed Q\d/, "the body records when it was filed");
  }
});

test("each jurisdiction shows only its own decisions, on its own bench", () => {
  // Reproduced on the state courts view: it listed a federal lawsuit decision, and that card counted "5 of 8 justices"
  // against the seven-judge state bench above it. A decision belongs to the court that will hear it.
  const g = stage(78);
  g.run(`ctOpen({src:'law',lv:'F',t:'FEDACT',P:[{t:'approp',d:1}],refs:[],own:1});ctOpen({src:'law',lv:'S',t:'STATEACT',P:[{t:'approp',d:1}],refs:[],own:1});CTV='F';`);
  const f = g.run("vCt()");
  assert.ok(f.includes("FEDACT"), "the federal view carries its own suit");
  assert.ok(!f.includes("STATEACT"), "the federal view does not carry the state suit");
  g.run("CTV='S'");
  const s = g.run("vCt()");
  assert.ok(s.includes("STATEACT"), "the state view carries its own suit");
  assert.ok(!s.includes("FEDACT"), "the state view carries no federal suit");
  assert.equal(g.run("sitting('S').length"), 7, "the state bench is seven");
  assert.ok(s.includes("of 7 judges"), "the state decision counts the state judges");
  assert.ok(!/of 8 justices/.test(s), "no federal bench count on the state page");
  assert.ok(!/A vacancy waits/.test(s), "a full state bench does not claim a vacancy");
  assert.match(s, /Every seat is filled/, "the empty nominee card states the full bench");
});

test("a vacancy offers every nominee, with the chamber's real outlook", () => {
  const g = stage(65);
  const nom = js(g, "G.ex.nom.filter(n=>n.jud&&n.l==='F'&&n.st==='pick').map(n=>({id:n.id,c:n.cands.length,p:n.proj.map(x=>[x.y,x.n])}))");
  assert.ok(nom.length >= 1, "the fixture leaves a nomination to make");
  const h = g.run("vCt()");
  const named = js(g, `G.ex.nom.find(n=>n.jud&&n.l==='F'&&n.st==='pick').cands.map(m=>m.nm)`);
  const live = js(g, "openI().filter(i=>i.k==='exec'&&i.sub==='nom').map(i=>i.nid)");
  const card = () => count(h, /class="c court-nominations"/g) === 1;
  if (live.includes(nom[0].id)) {
    // The decision is on the desk: it carries the nominees, and the card must not print them a second time.
    assert.match(h, /A vacancy on the U\.S\. Supreme Court/, "the vacancy is a decision on the desk");
    for (const nm2 of named) assert.ok(h.includes(g.run(`esc(${JSON.stringify(nm2)})`)), nm2 + " is named in the decision");
    assert.equal(card(), false, "the card stays out of the way while the decision is live");
    // Consumed or expired elsewhere: the card is the way back in, so a vacancy is never a dead end.
    g.run("G.inbox=G.inbox.filter(i=>i.nid!==" + nom[0].id + ")");
    const back = g.run("vCt()");
    assert.equal(count(back, /onclick="xNom\(\d+,\d\)"/g), nom.reduce((a, n) => a + n.c, 0), "one button per candidate in the card");
    for (const [y, n] of nom[0].p) assert.ok(back.includes(`Outlook ${y}–${n}`), "the outlook is the projection, " + y + "–" + n);
  } else {
    // The decision is gone (the fixture's earlier vacancy expired): the card is the only way to nominate, so it must be there.
    assert.equal(card(), true, "a nomination with no live decision still has a card");
    for (const [y, n] of nom[0].p) assert.ok(h.includes(`Outlook ${y}–${n}`), "the outlook is the projection, " + y + "–" + n);
  }
  const before = js(g, "G.ct.sc.F.filter(Boolean).length");
  g.run(`xNom(${nom[0].id},0)`);
  assert.equal(js(g, "G.ex.nom.find(n=>n.id===" + nom[0].id + ").st"), "done", "nominating acts through the game's handler");
  assert.ok(js(g, "G.ct.sc.F.filter(Boolean).length") >= before, "the bench is never left with fewer justices by nominating");
});

test("the Justice measure row reports six numbers, each with its own recorded trend", () => {
  const g = stage(66), h = g.run("vJust()");
  const vals = [...h.matchAll(/<div class="kp[^"]*"><small>[^<]+<\/small><b>([^<]+)<\/b>/g)].map(m => m[1]);
  assert.equal(vals.length, 6, "six measures");
  assert.ok(vals.every(v => /^\d+(\.\d+)?(%|% full)?$/.test(v)), "a status phrase is not a measure: " + vals.join(", "));
  assert.match(h, /courts (backlogged|keeping up)/, "the condition is said in words, as the note");
  // A sparkline is only drawn from recorded quarters: five series have history after sixteen quarters.
  assert.ok(count(h, /class="kp-spark"/g) >= 4, "the trends are drawn");
  const quarter = js(g, "G.S[G.home].jx.h.length");
  assert.ok(quarter >= 5, "the fixture has the history to draw them");
  for (const m of h.matchAll(/class="kp-spark" viewBox="0 0 86 20"[^>]*><polyline points="([^"]+)"/g)) {
    const pts = m[1].trim().split(/\s+/);
    assert.ok(pts.length >= 3, "a trend needs at least three points");
    assert.ok(pts.every(p => /^\d+(\.\d+)?,\d+(\.\d+)?$/.test(p)), "points are coordinates: " + m[1].slice(0, 40));
  }
});

test("every Justice sparkline is its own recorded series, ending at the closing value", () => {
  // The measure row used to draw five lines and leave the sixth blank. Each line must be that measure's own history:
  // point count, x spacing, y scaling and the last point (the quarter's closing value), not merely "a line is present".
  const g = stage(74), h = g.run("vJust()"), H = js(g, "G.S[G.home].jx.h");
  const idx = { "Violent crime": [0, 1], "Property crime": [1, 1], "Prisons": [4, 100], "Re-offending": [5, 100], "Police": [6, 1], "Convictions": [9, 100] };
  const blocks = [...h.matchAll(/<div class="kp[^"]*"><small>([^<]+)<\/small><b>[^<]+<\/b><span>[^<]*<\/span><svg class="kp-spark"[\s\S]*?<polyline points="([^"]+)"/g)];
  assert.equal(blocks.length, 6, "all six measures carry a trend: " + blocks.map(b => b[1]).join(", "));
  const w = 86, hh = 20;
  for (const [, label, pts] of blocks) {
    const [i, mult] = idx[label];
    const V = H.map(r => r[i] == null ? null : r[i] * mult).filter(v => v != null);
    assert.ok(V.length >= 3, label + " has at least three recorded quarters");
    const mx = Math.max(...V), mn = Math.min(...V), rng = mx - mn || 1;
    const want = V.map((v, k) => `${(k / (V.length - 1) * w).toFixed(1)},${(hh - 2 - ((v - mn) / rng) * (hh - 4)).toFixed(1)}`).join(" ");
    assert.equal(pts.trim(), want, label + " is drawn from its own " + V.length + " recorded values");
    const last = +pts.trim().split(/\s+/).pop().split(",")[1];
    const closing = +(hh - 2 - ((V[V.length - 1] - mn) / rng) * (hh - 4)).toFixed(1);
    assert.equal(last, closing, label + " ends at the quarter's closing value");
  }
  assert.equal(js(g, "G.S[G.home].jx.h.every(r=>r.length>=10)"), true, "new quarters record the conviction rate");
  // An older save has nine-field rows: the screen must still draw the five series it can and not invent the sixth.
  const old = stage(75);
  old.run("G.S[G.home].jx.h=G.S[G.home].jx.h.map(r=>r.slice(0,9))");
  const oh = old.run("vJust()");
  assert.equal(count(oh, /class="kp-spark"/g), 5, "a legacy history draws only the series it recorded");
  assert.match(oh, /<small>Convictions<\/small><b>\d+%<\/b>/, "the conviction measure is still stated");
});

test("each Justice measure reports its own model series, and the trend ends at the value", () => {
  // The row is six different quantities on six different scales. A copy-paste between neighbours would still look like a
  // plausible row, so every value is compared with the model in the same run, and with the last recorded quarter.
  const g = stage(73), h = g.run("vJust()");
  const m = js(g, `(()=>{const J=G.S[G.home].jx,cf=J.cf!=null?J.cf:J.cr,q=J.h[J.h.length-1];
    return {v:Math.round(J.O.v),p:Math.round(J.O.p),oc:Math.round(J.oc*100),rr:Math.round(J.rr*100),po:f1(J.po),cf:Math.round(cf*100),last:q}})()`);
  const shown = {};
  for (const x of h.matchAll(/<div class="kp[^"]*"><small>([^<]+)<\/small><b>([^<]+)<\/b>/g)) shown[x[1]] = x[2];
  assert.deepEqual(Object.keys(shown).length, 6, "six measures are reported");
  assert.equal(shown["Violent crime"], String(m.v), "violent crime is the live rate");
  assert.equal(shown["Property crime"], String(m.p), "property crime is its own rate, not the violent one");
  assert.equal(shown["Prisons"], m.oc + "% full", "the prison measure is occupancy, not population");
  assert.equal(shown["Re-offending"], m.rr + "%", "re-offending is the recidivism rate");
  assert.equal(shown["Police"], m.po, "police strength is officers per 1,000");
  assert.equal(shown["Convictions"], m.cf + "%", "convictions are the share of filed cases convicted");
  // The sparkline is drawn from history; its last point must be the number printed beside it.
  assert.equal(m.last[0], m.v);
  assert.equal(m.last[1], m.p);
  assert.equal(Math.round(m.last[4] * 100), m.oc);
  assert.equal(Math.round(m.last[5] * 100), m.rr);
  assert.equal(Math.round(m.last[9] * 100), m.cf);
  assert.equal(count(h, /class="kp-spark"/g), 6, "all six measures carry a recorded trend");
});

test("a backlogged court reports the share of cases filed it convicts, not the rate among cases it reaches", () => {
  // Reproduced: cutting court funding by 90% left the screen saying "42% of cases filed end in conviction" while the model
  // convicted about 4% of filed cases. The conditional rate (cr) falls only to its floor; the filed rate (cf) is what a
  // victim or prosecutor experiences, and it is what the label promises.
  const g = stage(74);
  g.run(`(()=>{const s=G.S[G.home];enact(s,{p:[{t:"jus",k:"courts",d:-.9*s.jx.b0.c}],dl:0},"Court Cuts Act",G.n.q);for(let i=0;i<32;i++){tick(1);G.inbox=[]}})()`);
  const m = js(g, `(()=>{const J=G.S[G.home].jx;return {cf:J.cf,cr:J.cr,bl:J.bl,why:jxWhy(G.S[G.home])}})()`);
  assert.ok(m.bl > 1, "the fixture really creates a backlog: " + m.bl + " quarters of capacity");
  assert.ok(m.cf < m.cr * 0.6, "fewer cases are convicted than the conditional rate implies (" + m.cf + " vs " + m.cr + ")");
  const h = g.run("vJust()");
  const shown = (h.match(/<small>Convictions<\/small><b>([^<]+)<\/b>/) || [])[1];
  assert.equal(shown, Math.round(m.cf * 100) + "%", "the screen prints the filed-case share");
  assert.notEqual(shown, Math.round(m.cr * 100) + "%", "it is no longer the conditional rate wearing the label");
  assert.match(m.why, /fewer cases filed end in conviction/, "the explanation measures the same thing as the row");
  // A duration the institution could actually have: the old text printed "1,267 months".
  assert.ok(!/\d{3,} months/.test(m.why), "no impossible duration: " + m.why);
  assert.match(m.why, /more than ten years|(\d+(\.\d+)?) years|(\d+(\.\d+)?) months/, "the backlog names a duration");
});

test("the standing panel ranks the state against the other forty-nine, from their own numbers", () => {
  const g = stage(67), h = g.run("vJust()");
  const rows = js(g, `(function(){const ids=Object.keys(G.S).filter(id=>G.S[id]&&G.S[id].jx),me=G.home;
    const f=[id=>G.S[id].jx.O.v,id=>jsum(G.S[id].jx.inm)/Math.max(1,G.S[id].pop*10),id=>G.S[id].jx.rr*100];
    return f.map(g=>1+ids.filter(id=>g(id)<g(me)).length)})()`);
  assert.equal(rows.length, 3, "three measures are ranked");
  const stand = h.slice(h.indexOf("just-stand"));
  assert.equal(count(stand, /class="stand-row"/g), 3, "one row per measure");
  const ordinal = n => { const m = n % 100; return n + (m >= 11 && m <= 13 ? "th" : n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th"); };
  for (const rank of rows) assert.ok(stand.includes(`${ordinal(rank)} lowest of 50`), "rank " + rank + " is stated as " + ordinal(rank));
  assert.equal(count(stand, /class="me"><\/i>/g), 3, "the state's own marker appears once per row, nowhere else");
  assert.ok(count(stand, /<i style="left:/g) > 140, "the tracks are the other states' real values");
  assert.ok(!/National average|Nat\.?\s*avg/i.test(h), "no average the model does not have");
});

test("the comparison view lists every state that has a justice system and marks the home row", () => {
  const g = stage(68);
  g.run("JSUB='cmp'");
  const h = g.run("vJust()");
  const ids = js(g, "Object.keys(G.S).filter(id=>G.S[id].jx)");
  assert.equal(count(h, /<tr class="/g), ids.length, "one row per state with a justice system");
  const homeRow = (h.match(/<tr class="me">[\s\S]*?<\/tr>/) || [])[0] || "";
  assert.ok(homeRow.includes(g.run(`esc(sn(G.home))`)), "the home state is the marked row");
  assert.equal(count(h, /<tr class="me">/g), 1, "exactly one row is the player's");
  assert.match(h, /Ranked by violent crime|violent crime/i, "the ordering is stated");
  g.run("JSUB='st'");
});

test("drawing either workspace changes nothing and consumes no randomness", () => {
  const g = stage(69);
  const before = ["G.ct", "G.ex.nom", "G.S[G.home].jx", "G.al"].map(k => g.run(`JSON.stringify(${k})`));
  const r = g.run("R");
  g.run("vCt()");
  g.run("JSUB='cmp'"); g.run("vJust()"); g.run("JSUB='st'"); g.run("vJust()");
  ["G.ct", "G.ex.nom", "G.S[G.home].jx", "G.al"].forEach((k, i) => assert.equal(g.run(`JSON.stringify(${k})`), before[i], k + " is unchanged"));
  assert.equal(g.run("R"), r, "the seeded RNG was not consumed by rendering");
});

test("names and captions coming from the player stay escaped on both screens", () => {
  const g = stage(70);
  const hostile = '<img src=x onerror="alert(1)">';
  g.run(`G.ct.cs.push({id:9100,lv:'F',st:'inj',provs:[{i:0,t:'sp',desc:${JSON.stringify(hostile)},cl:'approp',m:.4}],inv:[],hist:[],refs:[],t:${JSON.stringify(hostile)},nm:${JSON.stringify(hostile)},sub:${JSON.stringify(hostile)},claim:'approp',q:G.n.q,due:G.n.q+1})`);
  g.run("CTC=9100");
  const h = g.run("vCt()");
  assert.ok(!h.includes(hostile), "the raw tag never reaches the Courts page");
  assert.ok(h.includes(g.run(`esc(${JSON.stringify(hostile)})`)), "and the escaped text is what is shown");
  const jh = '<b onmouseover="alert(1)">x</b>';
  g.run(`G.S[G.home].jx.nm=${JSON.stringify(jh)}`);
  assert.ok(!g.run("vJust()").includes("<b onmouseover"), "no injected text on the Justice page");
});

test("the small-label style cannot make a button unclickable", () => {
  // `.sm` started as an SVG map-label class (white fill, no pointer events). Applied unscoped it also matched every
  // <button class="s sm">, so the Justice, Energy and Almanac actions could not be clicked at all.
  const css = require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "src", "style.css"), "utf8");
  const rules = [...css.matchAll(/([^{}]+)\{([^}]*pointer-events:none[^}]*)\}/g)].map(m => m[1].trim());
  for (const sel of rules) assert.ok(!/(^|,)\s*\.sm\s*($|,)/.test(sel), "the .sm rule is scoped to SVG: " + sel);
  const g = stage(72);
  const h = g.run("vJust()");
  assert.match(h, /<button class="s sm" onclick="jDraft\(0\)"/, "the draft action still uses the small style");
});

test("every control on the two screens names a handler the game defines", () => {
  const g = stage(71);
  const names = new Set();
  for (const call of ["vCt()", "vJust()", "JSUB='cmp';vJust();JSUB='st'"]) {
    for (const m of g.run(call).matchAll(/onclick="\s*([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  }
  assert.ok(names.size >= 4, "the screens offer real actions: " + [...names].join(", "));
  for (const nm of names) assert.notEqual(g.run(`typeof ${nm}`), "undefined", "control " + nm + " is defined");
});
