// The Office is measured as a desk, not a dashboard. These are the defects the independent
// review named: a President shown "Out of office: what now?", and above-the-fold controls
// that only changed tabs. A sitting official must never see the out-of-office file, an
// executive must be given the act itself, and a quiet legislative quarter must offer work
// with its price stated.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");

const game = (setup = "") => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",start:"office"})');
  g.run("G.intro=0;G.inbox=[];G.cap=4" + (setup ? ";" + setup : ""));
  g.run("G.sx.st=(G.sx.st||[]).filter(s=>s.sc!==G.home)");
  return g;
};
// A stale off-year file left open by the ticks, exactly what the presidential capture had.
const staleOut = g => g.run('G.sx.st.push({id:9001,k:"out",sc:G.home,q:G.n.q,t0:G.n.q,stg:0,open:1,cast:{},d:{},log:[{t:"You hold no office."}],act:[],why:"",slant:{},pend:1,ign:0,urg:1});1');

test("a sitting official is never shown the out-of-office file", () => {
  const g = game("G.off=2;syncSeat();setExec('pres',G.me);G.me.held=1");
  assert.ok(g.run("G.off") >= 0, "the fixture really holds office");
  staleOut(g);
  const W = JSON.parse(g.run("JSON.stringify({dec:officeWork().dec.length,other:officeWork().other.length,total:officeWork().total})"));
  assert.equal(W.other + W.dec, 0, "the stale file is not counted as work on the desk");
  const h = g.run("officeDeskH(officeWork())");
  assert.doesNotMatch(h, /Out of office/, "the President is not offered an off-year rebuild");
  assert.doesNotMatch(h, /Rebuilding/);
});

test("the out-of-office file closes once the office is held", () => {
  const g = game("G.off=1;syncSeat();setExec('gov',G.me);G.me.held=1");
  staleOut(g);
  g.run("sxTick()");
  assert.equal(g.run('(()=>{const s=G.sx.st.find(x=>x.id===9001);return s&&s.open?1:0})()'), 0, "the story engine ends it");
  assert.match(g.run('(G.sx.st.find(x=>x.id===9001)||{}).end!=null?String(G.sx.st.find(x=>x.id===9001).out||"")+String((G.sx.st.find(x=>x.id===9001).log.slice(-1)[0]||{}).t||""):""'), /returned to office/);
});

test("a president is given the nomination itself, with the Senate arithmetic", () => {
  const g = game("G.off=2;syncSeat();setExec('pres',G.me);G.me.held=1;vacate('F',agOf('F','edu'),'resigned','the fixture')");
  assert.ok(g.run("G.ex.nom.some(n=>n.l==='F'&&n.st==='pick')"), "the fixture has a post to fill");
  assert.ok(g.run("officeWork().total") >= 1, "the model also files a nomination notice of its own");
  const h = g.run("officeDeskH(officeWork())");
  assert.match(h, /Nominate/, "the Office performs the act rather than pointing at a tab");
  assert.match(h, /outlook/i, "the confirmation arithmetic is stated");
  assert.match(h, /Secretary of Education/, "it names the real post");
  assert.doesNotMatch(h, /Nothing needs a decision/);
  assert.doesNotMatch(h, /Read briefing/, "not a navigation button above the fold");
  // Nominating is the real model helper: the shortlist becomes a nomination.
  g.run("xNom(G.ex.nom.find(n=>n.l==='F'&&n.st==='pick').id,0)");
  assert.equal(g.run("G.ex.nom.filter(n=>n.l==='F').length"), 1);
  assert.notEqual(g.run("G.ex.nom.find(n=>n.l==='F').st"), "pick", "the choice is recorded");
});

test("a governor with every post filled is offered the orders only they can sign", () => {
  const g = game("G.off=1;syncSeat();setExec('gov',G.me);G.me.held=1;G.ex.nom=[]");
  const h = g.run("officeExecDeskH()");
  assert.match(h, /What only you can sign/);
  assert.match(h, /legal authority/i, "the legal basis is shown before signing");
  assert.match(h, /xOrder\(/, "the control signs a real order");
  assert.match(h, /Sign/);
  assert.doesNotMatch(h, /Open the Executive tab/, "the desk does not delegate the decision");
});

test("a quiet legislative quarter offers a stalled bill's real options and their price", () => {
  const g = game("G.off=0;syncSeat();G.cash=20;const b=mkB('Road Safety Act',[{t:'sp',k:'inf',d:44,o:1}],G.me,h0(),G.bid++);fileBill(b,'SH',false);b.st='committee'");
  const h = g.run("officeDeskH(officeWork())");
  assert.match(h, /Road Safety Act/, "the member's own bill is the decision");
  assert.match(h, /Rally public support/, "the first control is an act");
  assert.match(h, /\$8k/, "its price is stated");
  assert.match(h, /would vote yes today/, "the whip count is the real vote model");
  assert.match(h, /rally\(/, "the control calls the real action");
  g.run("G.cash=1");
  assert.match(g.run("officeDeskH(officeWork())"), /disabled/, "an unaffordable campaign is not offered as free");
});

test("a member with no bill is asked to start the work, and the duplicate CTA is gone", () => {
  const g = game("G.off=0;syncSeat()");
  const h = g.run("officeDeskH(officeWork())");
  assert.match(h, /No bill of yours is moving/);
  assert.match(h, /Draft a bill/, "the above-fold control is the work itself");
  const bills = g.run("officeBillsH([],false)");
  assert.doesNotMatch(bills, />Draft a bill</, "the same primary action is not printed twice on one page");
});

test("the Office follows the last enacted law into its outcome reviews", () => {
  const g = game("G.off=0;syncSeat();G.snap.push({q:G.n.q,t:'Schools Act',iss:['edu'],id:G.bid++})");
  const h = g.run("officeBillsH([])");
  assert.match(h, /Enacted law/, "the staging candidate's law follow-up is present");
  assert.match(h, /Schools Act/);
  assert.match(h, /Review law outcomes/);
});
