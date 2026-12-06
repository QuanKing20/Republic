// Office command centre: one honest decision count, role-appropriate duties, pure rendering.
// Every assertion here can fail: they read the rendered screen and the live model.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");
const cfg = (start, extra = "") => `({st:"OH",pt:"D",sd:"21",se:"comp",nm:"Dana Whitfield",ix:-40,start:"${start}",bg:"teacher",age:36,pri:["edu","hlt"]${extra}})`;
function begin(start = "office") { const g = load(); g.run(`newGame(${cfg(start)})`); g.run("render=function(){};G.intro=0"); return g; }
const asGov = g => g.run("G.off=1;syncSeat();setExec('gov',G.me)");
const asPres = g => g.run("G.off=2;syncSeat();setExec('pres',G.me)");
const asFormer = g => g.run("G.off=-1;G.me.cit=0;G.me.held=1;syncSeat()");

test("the desk count is the real total and appears exactly once", () => {
  const g = begin(); g.run("for(let i=0;i<5;i++)tick(1)");
  const parts = g.run("(()=>{const W=officeWork();return [W.total,W.inbox.length,W.dec.length,W.sig.length]})()");
  assert.equal(parts[0], parts[1] + parts[2] + parts[3], "total is the sum of its parts");
  const h = g.run("vOf()");
  assert.equal((h.match(/What needs a decision/g) || []).length, 1, "one decision desk");
  assert.doesNotMatch(h, /Needs your attention|Matters awaiting attention/, "the old competing counters are gone");
  if (parts[0] > 0) assert.ok(h.includes(`aria-label="${parts[0]} waiting"`), "the badge states the same total");
});

test("the desk total counts a signature waiting on the executive", () => {
  const g = begin(); asGov(g);
  g.run("G.bills.push({id:9001,t:'Test Signature Act',st:'exec',lvl:'S',ch:'SH',org:'SH',sp:{id:5,p:'D'},p:[{t:'program',k:'edu',amt:10,sup:'full'}],ver:{SH:[{t:'program',k:'edu',amt:10,sup:'full'}]},hist:[],rc:[],cm:null,req:0})");
  assert.equal(g.run("officeWork().sig.length"), 1);
  assert.match(g.run("vOf()"), /Awaiting your signature/);
});

test("every role renders the Office without mutating the game or consuming the random stream", () => {
  const roles = [["office", g => { }], ["governor", asGov], ["president", asPres], ["former", asFormer], ["citizen", g => { }], ["organizer", g => { }]];
  for (const [start, set] of roles) {
    const g = begin(start === "citizen" || start === "organizer" ? start : "office");
    set(g);
    const s0 = g.run("saveText()"), r0 = g.run("R");
    const h = g.run("vOf()");
    assert.equal(g.run("saveText()"), s0, start + ": rendering changes nothing");
    assert.equal(g.run("R"), r0, start + ": rendering consumes no random numbers");
    assert.ok(h.length > 300, start + ": renders a real screen");
    assert.doesNotMatch(h, /undefined|NaN|\[object Object\]/, start + ": no broken values");
  }
});

test("the Office gives each office the duties that office actually has", () => {
  const leg = begin(); const lh = leg.run("vOf()");
  assert.match(lh, /Your legislation/); assert.match(lh, /Draft a bill/);
  assert.doesNotMatch(lh, /Running the state government/);

  const gov = begin(); asGov(gov); const gh = gov.run("vOf()");
  assert.match(gh, /Running the state government/);
  assert.match(gh, /Open the Executive tab/);
  assert.doesNotMatch(gh, /Your legislation/, "a governor does not get a legislator's desk");

  const pres = begin(); asPres(pres); const ph = pres.run("vOf()");
  assert.match(ph, /Running the federal government/);

  const old = begin(); asFormer(old); assert.match(old.run("vOf()"), /Your comeback/);
});

test("the executive summary reports the real agencies, orders and cases", () => {
  const g = begin(); asGov(g);
  const n = g.run("ags('S').length"), cases = g.run("G.ct.cs.filter(x=>x.st!='closed').length");
  const h = g.run("officeExecH()");
  assert.match(h, new RegExp("<small>Agencies</small><b>" + n + "</b>"), "agency count is the model's");
  assert.match(h, new RegExp("<small>Court cases</small><b>" + cases + "</b>"), "case count is the model's");
});

test("an executive is never offered a floor vote it cannot cast", () => {
  const g = begin(); asGov(g);
  const id = g.run("post('vote',{key:'vtest',bill:999,t:'Close vote',body:'x',why:'y',dl:1,opts:[{id:'y',l:'Vote Yea'},{id:'n',l:'Vote Nay'}]}).id");
  assert.equal(g.run("officeWork().inbox.some(i=>i.k=='vote')"), false, "the stale vote is not shown");
  g.run(`inboxAct(${id},'y')`);
  assert.equal(g.run("G.act['v999']"), undefined, "and no vote is recorded for a chamber the player left");
  assert.equal(g.run(`G.inbox.find(i=>i.id==${id}).st`), "done");
  assert.match(g.run(`G.inbox.find(i=>i.id==${id}).res`), /do not sit in that chamber/);
});

test("the citizen path is one list, not two competing ones", () => {
  const g = begin("citizen");
  const h = g.run("vOf()");
  assert.equal((h.match(/Your path to the ballot/g) || []).length, 1);
  assert.equal((h.match(/From citizen to candidate/g) || []).length, 1);
  assert.match(h, /Grassroots network/);
  assert.doesNotMatch(h, />Collect ballot signatures<\/button>/, "the button says what it does, not the row title again");
  assert.match(h, />Collect<span class="sr-only">/, "and keeps an accessible full label");
});

test("no office means no job approval, and no promises means no invented word score", () => {
  const g = begin(); asFormer(g);
  const h = g.run("vOf()");
  assert.doesNotMatch(h, /Job approval/, "a former official has no job approval");
  assert.match(h, /Name recognition/);
  assert.doesNotMatch(h, /<small>Your word<\/small><b>50%<\/b>/, "an empty promises record is not shown as half kept");
  assert.match(h, /no promises made yet/);
});

test("the command header is the only page title", () => {
  const g = begin(); const h = g.run("vOf()");
  assert.equal((h.match(/<h1>/g) || []).length, 1, "one h1");
  assert.equal((h.match(/class="office-head"/g) || []).length, 1);
  assert.match(h, /Dana Whitfield/);
});

test("disabled office controls explain themselves", () => {
  const g = begin(); asFormer(g);
  const h = g.run("vOf()");
  assert.match(h, /disabled title="You hold no office, so there is no payroll\."/, "the hire button says why it is unavailable");
});
