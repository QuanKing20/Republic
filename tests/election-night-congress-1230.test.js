"use strict";
// A President's midterm: the night must say who holds Congress, and the counting notes must fit the order the areas really report in.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./desktop-hourly-harness.js");
function midterm(st, off, pt = "D") {
  const g = newGame(st, pt, 12), go = n => g.run(`for(let i=0;i<20&&G.n.q<${n};i++){G.inbox=[];if(G.en)enClose();G.mm=[];tick(1)}`); g.run("render=function(){}");
  if (off === 2) { go(12); g.run('G.off=2;syncSeat();setExec("pres",G.me)'); go(15); assert.equal(g.run("G.off"), 2); } else { if (off === 1) g.run('syncSeat();setExec("gov",G.me);G.off=1'); go(7); }
  return JSON.parse(g.run('JSON.stringify({q:qlab(G.n.q),en:G.en&&{none:G.en.none,chs:G.en.chs,fr:(G.en.fr||[]).map(f=>f.note),bl:G.en.bl,ord:G.en.ord},mm:(G.mm||[]).filter(m=>/^chambers/.test(m.k)),s:Object.fromEntries(["USH","USS","SH","SS"].map(c=>[c,G.ld[c]&&{D:G.ld[c].seats.D,R:G.ld[c].seats.R,maj:G.ld[c].maj}]))})'));
}
const PN = p => p === "D" ? "Democrats" : "Republicans";
test("the President's midterm says who holds the House and the Senate, with the seats", () => {
  const r = midterm("PA", 2); assert.equal(r.q, "Q4 2030"); const t = r.en.chs; assert.equal(t.h, "The new Congress");
  for (const [c, n] of [["USH", "U.S. House"], ["USS", "U.S. Senate"]]) { const s = r.s[c], o = s.maj === "D" ? "R" : "D"; if(s.D===s.R)assert.ok(t.t.includes(`The ${n} is tied, ${s.D} to ${s.R}, and ${PN(s.maj)} lead it (`),t.t); else assert.match(t.t, new RegExp(`${PN(s.maj)} (keep|take) the ${n.replace(/\./g, "\\.")}, ${s[s.maj]} to ${s[o]} \\(`)); }
});
test("where the home state elects no governor that year, the President still gets the result", () => {
  const r = midterm("NC", 2); assert.ok(!r.en || r.en.none || r.en.chs); if (r.en && !r.en.none) return assert.ok(r.en.chs.t); assert.equal(r.mm.length, 1); assert.match(JSON.stringify(r.mm[0].lines), /U\.S\. House, \d+ to \d+/);
});
test("a governor hears about the state's own legislature", () => { const r = midterm("OH", 1), t = (r.en && r.en.chs) || (r.mm[0] && { h: r.mm[0].title, t: JSON.stringify(r.mm[0].lines) }); assert.equal(t.h, "The new legislature"); assert.match(t.t, /State Senate|House/); });
test("the counting notes follow the order the areas report in", () => {
  let nights = 0; for (const st of ["VT", "NH", "GA", "TX", "MI"]) { const r = midterm(st, 1, "D"); if (!r.en || !r.en.ord || !r.en.fr.length) continue; nights++; const NM = { r: "Rural counties", s: "Suburban counties", u: "Big-city precincts" }, D = Object.fromEntries(r.en.bl.map(b => [b.k, b.D]));
    if (r.en.bl.find(b => b.k === r.en.ord[0]).w > .13) assert.ok(r.en.fr[0].startsWith(NM[r.en.ord[0]] + " report first"), r.en.fr[0]);
    for (const n of r.en.fr) for (const k in NM) if (n.startsWith(NM[k])) { if (/lean Dem/.test(n)) assert.ok(D[k] > 50); if (/lean Rep/.test(n)) assert.ok(D[k] < 50); if (/come in last/.test(n)) assert.equal(k, r.en.ord[2]); } }
  assert.ok(nights >= 1, "a night that counts by area was read: " + nights);
});
test("a crisis abroad is not advised by the Secretary of Labor, and a Vice President looks at the race the President cannot run in", () => {
  for (const sd of [12, 33, 41, 7]) { const g = newGame("PA", "D", sd); g.run('render=function(){};G.off=2;syncSeat();setExec("pres",G.me)'); const a = JSON.parse(g.run("(()=>{const A=pcAdvisers();return JSON.stringify(A&&[A.hawk.role,A.dove.role])})()"));
    assert.ok(a, "a crisis has advisers"); for (const x of a) assert.ok(/National Security Adviser|Vice President|Attorney General|Speaker|[Ll]eader/.test(x), x);
    const y = g.run("Y0()"), n = g.run("G.me.pt=1;vpRace()"), m = g.run("G.me.pt=2;vpRace()"); assert.equal(n % 4, 0); assert.equal(n - m, 4); assert.ok(m >= y); }
});
test("the gold nominee for the Supreme Court is the one the staff would send", () => {
  let n = 0; for (const sd of [12, 33, 41, 7, 52]) { const g = newGame("PA", "D", sd); g.run(`render=function(){};G.off=2;syncSeat();setExec("pres",G.me);{const v={lv:"F",i:0,q:G.n.q,f:0};G.ct.sc.F[0]=null;G.ct.vac.push(v);ctNom("F",v)}`);
    const [b, s, ok] = JSON.parse(g.run('(()=>{const n=G.ex.nom.filter(n=>n.jud&&n.l=="F").at(-1),s=nomStaffPick(n);return JSON.stringify([nomBest(n),s,!!(n.proj[s]&&n.proj[s].ok&&!n.proj[s].tie)])})()')); if (ok) { n++; assert.equal(b, s); } }
  assert.ok(n > 2, "several could be confirmed: " + n);
});
test("a settled budget says what was in it", () => {
  const g = newGame("PA", "D", 12), t = (o, r) => g.run(`budSettled({fy:2035,req:${JSON.stringify(r)}${o ? `,out:"${o}"` : ""}})`), z = { edu: 0, hlt: 0, inf: 2, wel: 0, hou: -1 };
  assert.match(t("passed", z), /infrastructure \+8%, housing −4%\. Everything else stays/); assert.match(t("stalled", z), /last year/); assert.equal(t("", z), "The FY2035 budget is settled.");
});
test("the first report after loading does not repeat campaign news already told, and later news is told", () => {
  const g = newGame("PA", "D", 12); g.run('render=function(){};G.camp=G.camp||{};G.camp.dead=0;G.camp.log=[{q:G.n.q,t:"you open a campaign for President"}]');
  assert.match(g.run("qrCamp({q:G.n.q})"), /opened a campaign/); g.run("G.camp.log[0]={...G.camp.log[0]};qrToldAll()"); assert.equal(g.run("qrCamp({q:G.n.q})"), "");
  g.run('G.camp.log.unshift({q:G.n.q,t:"Beth Espinoza (Governor) endorses you"})'); assert.match(g.run("qrCamp({q:G.n.q})"), /Beth Espinoza/);
  assert.match(require("node:fs").readFileSync(require("node:path").join(__dirname, "../desktop-preview/src/sim.js"), "utf8"), /relinkNominees\(\);if\(typeof qrToldAll==="function"\)qrToldAll\(\)/);
});
test("a corruption card says what is alleged, and closes once the official is out", () => {
  const g = newGame("PA", "D", 12); g.run('render=function(){};G.off=2;syncSeat();setExec("pres",G.me);G.cap=4;const A=ags("F")[0];if(!headOf(A))A.head=mkSec("F",A.id,"D",0).id;const H=headOf(A);globalThis.S0=STY.cor.mk("F",A,H);globalThis.HN=H.nm');
  const a = JSON.parse(g.run("JSON.stringify(STY.cor.ask(S0))")), hn = g.run("HN"); assert.ok(a.body.includes("reports that") && a.body.includes("ties to " + hn), a.body);
  assert.ok(!a.opts.some(o => o.id === "call"), "a President does not call on their own secretary from outside"); assert.ok(a.opts.some(o => o.l === `Stand by ${hn} until the facts are in`));
  g.run('STY.cor.act(S0,"fire")'); assert.equal(g.run("STY.cor.ask(S0)"), null);
});

test("a chamber split evenly is called tied, and the party that leads it is named", () => {
  const g = newGame("OH", "D", 12), src = require("node:fs").readFileSync("desktop-preview/src/sim.js", "utf8").match(/const one=ch=>\{.*?no change"\}\)\.`\};/)[0];
  const say = (d, r, maj) => g.run(`(()=>{const R={SS:{t:{D:0,R:2}}},maj0={SS:"${maj}"},o0=G.ld.SS;G.ld.SS={...o0,maj:"${maj}",seats:{D:${d},R:${r}}};try{const PNs=p=>p=="D"?"Democrats":"Republicans";${src};return one("SS")}finally{G.ld.SS=o0}})()`);
  assert.match(say(25, 25, "R"), /^The .*Senate is tied, 25 to 25, and Republicans lead it \(2 more than before\)\.$/); assert.match(say(20, 30, "R"), /^Republicans keep the .*Senate, 30 to 20/);
});
