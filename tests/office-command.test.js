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

test("the ballot path comes before the desk for someone without an office", () => {
  for (const start of ["citizen", "organizer"]) {
    const h = begin(start).run("vOf()");
    assert.ok(h.indexOf("Your path to the ballot") < h.indexOf("What needs a decision"),
      start + ": the first ballot action is in the first view, above the decision desk");
  }
});

test("the ribbon prints volunteer organization at a readable precision", () => {
  const g = begin("organizer");
  g.run("oo().org=7.0394129");
  const h = g.run("dossierRibbonH(0)");
  const shown = (h.match(/data-metric="org"[\s\S]*?class="dossier-value">([^<]*)</) || [])[1];
  assert.equal(shown, "7.04", "a measured value, not a raw float");
  assert.doesNotMatch(shown || "", /\.\d{3,}/, "no wall of decimals in the ribbon");
});

test("no later stylesheet rule shrinks the office portrait back to a thumbnail", () => {
  const fs = require("fs"), path = require("path");
  const css = fs.readFileSync(path.join(__dirname, "..", "src", "ui3.css"), "utf8");
  const widths = [...css.matchAll(/\.office-head-portrait \.pt\{[^}]*width:([^;}]+)/g)].map(m => m[1].trim());
  assert.ok(widths.length >= 2, "the office portrait is sized for desktop and phone");
  for (const w of widths) {
    const min = w.match(/clamp\((\d+(?:\.\d+)?)px/), fixed = w.match(/^(\d+(?:\.\d+)?)px$/);
    assert.ok(min || fixed, "the portrait width is a length, not a keyword: " + w);
    assert.ok(+(min ? min[1] : fixed[1]) >= 74, "portrait width " + w + " is a thumbnail, not the subject of the room (74px is the 320px-phone floor)");
  }
  const label = (css.match(/\.dossier-label\{([^}]*)\}/) || [])[1] || "";
  assert.match(label, /calc\(11px\*var\(--ts\)\)/, "ribbon labels are 11px and scale with the text setting");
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
  const g = begin(); g.run("G.stf=STAFFMAX");
  const h = g.run("vOf()");
  assert.match(h, /disabled title="Your office is fully staffed."/, "a full payroll says why hiring is unavailable");
});

test("a former official has no payroll panel to tend", () => {
  const g = begin(); asFormer(g);
  const h = g.run("vOf()");
  assert.doesNotMatch(h, /Staff and budget/, "no staff panel without an office");
  assert.match(h, /Your comeback/);
  const leg = begin(); assert.match(leg.run("vOf()"), /Staff and budget/, "sitting members still manage staff");
});

test("the briefing never repeats the desk count it sits under", () => {
  const g = begin(); asGov(g);
  g.run("G.bills.push({id:9002,t:'Budget Act',st:'exec',lvl:'S',ch:'SH',org:'SH',sp:{id:5,p:'D'},p:[{t:'program',k:'edu',amt:8,sup:'full'}],ver:{SH:[{t:'program',k:'edu',amt:8,sup:'full'}]},hist:[],rc:[],cm:null,req:0})");
  const W = g.run("officeWork().total"), b = g.run("briefing().join(' ')");
  assert.ok(W >= 1, "the signature is counted");
  assert.doesNotMatch(b, new RegExp(W + " item"), "the desk already shows the count; the briefing does not restate it");
  assert.doesNotMatch(b, /Nothing needs a decision|Nothing urgent is on the desk/, "and never says the desk is clear");
});

test("a citizen is not told their staff will handle the rest", () => {
  const g = begin("citizen");
  const h = g.run("vOf()");
  assert.match(h, /What needs a decision/);
  assert.doesNotMatch(h, /Your staff handles everything else/);
});

test("out-of-office work arrives with a real headline", () => {
  const g = begin("citizen");
  const titles = g.run("G.sx.st.map(s=>s.t)");
  assert.ok(titles.length >= 1);
  assert.ok(titles.every(t => typeof t === "string" && t.length > 3), "no blank story titles: " + JSON.stringify(titles));
});

test("constituent casework requires an office to do it", () => {
  const g = begin("citizen");
  g.run("for(let i=0;i<30;i++)genCon()");
  assert.equal(g.run("G.inbox.filter(i=>i.k=='con').length"), 0, "no constituent letters without an office");
  const f = begin(); asFormer(f);
  f.run("G.con.push({id:777,nm:'Test Writer',town:'Dayton',job:'nurse',iss:'edu',mood:0});post('con',{key:'c777',cid:777,t:'Letter from Test Writer',body:'x',dl:3,opts:[{id:'pledge',l:'Pledge'},{id:'help',l:'Have your office take their case'},{id:'ign',l:'Don’t reply'}]})");
  const before = f.run("G.con.find(c=>c.id==777).mood"), pubs = f.run("G.pub.filter(e=>e.k=='service').length");
  const desk = f.run("vOf()");
  assert.doesNotMatch(desk, /Have your office take their case/, "a former official is not offered an office they do not have");
  assert.match(desk, /Letter from Test Writer/, "the letter itself is still on the desk");
  assert.match(desk, />Pledge</, "the pledge they can still make stays");
  const id = f.run("G.inbox.find(i=>i.k=='con').id");
  f.run(`inboxAct(${id},'help')`);
  assert.equal(f.run("G.con.find(c=>c.id==777).mood"), before, "no casework credit without an office");
  assert.equal(f.run("G.pub.filter(e=>e.k=='service').length"), pubs, "no service record without an office");
});

test("the rail badge and the desk show the same number", () => {
  const g = load();
  g.run(`newGame(${cfg("office")})`);
  asGov(g);
  g.run("G.bills.push({id:9010,t:'Badge Act',st:'exec',lvl:'S',ch:'SH',org:'SH',sp:{id:5,p:'D'},p:[{t:'program',k:'edu',amt:4,sup:'full'}],ver:{SH:[{t:'program',k:'edu',amt:4,sup:'full'}]},hist:[],rc:[],cm:null,req:0})");
  g.run("tab='Office';render()");
  const h = g.el("app").innerHTML, W = g.run("officeWork().total");
  assert.ok(W >= 1, "work is waiting");
  assert.ok(h.includes('class="nb">' + W + "<"), "the Office tab badge matches the desk total");
  assert.ok(!h.includes('class="nb">' + (W + 1) + "<"), "no second count");
});

test("the shell shows no office money to someone who holds no office", () => {
  const citizen = begin("citizen");
  const ch = citizen.run("dossierRibbonH(0)");
  assert.doesNotMatch(ch, /data-metric="bud"|data-metric="staff"/, "a citizen has no office payroll");
  assert.doesNotMatch(ch, /No office held|No office payroll/, "no empty office slot pretending to be a resource");

  const former = begin(); asFormer(former);
  former.run("G.bud=16;G.stf=2"); // a defeated incumbent may still carry the figures until the next quarter
  const fh = former.run("dossierRibbonH(0)");
  assert.doesNotMatch(fh, /Office budget|Office staff|\$16k/, "leftover figures are not shown as current resources");
  assert.match(fh, /Name recognition/, "the ribbon still reports what is real: recognition and cash");
  assert.match(fh, /data-metric="funds"/, "campaign funds remain");

  const member = begin();
  const mh = member.run("dossierRibbonH(0)");
  assert.match(mh, /data-metric="bud"/); assert.match(mh, /data-metric="staff"/, "sitting members still see their office resources");
});

test("a story addressed to a chamber leaves the desk with that chamber", () => {
  const g = begin();
  g.run("post('sto',{key:'sc900',sid:1,mid:5,ch:'SH',t:'Ethics probe: Test Member',body:'x',why:'y',dl:2,opts:[{id:'quiet',l:'Stay out of it'}],pri:2})");
  assert.match(g.run("vOf()"), /Ethics probe: Test Member/, "the sitting member is asked where they stand");
  asGov(g);
  assert.equal(g.run("officeWork().inbox.some(i=>i.ch==='SH')"), false, "a governor is not asked about a State House colleague");
  assert.doesNotMatch(g.run("vOf()"), /Ethics probe: Test Member/, "and the desk does not show it");
  const other = begin();
  other.run("post('sto',{key:'ld901',sid:1,mid:5,ch:'SH',t:'Leadership fight in the State House',body:'x',why:'y',dl:1,opts:[{id:'stay',l:'Stay neutral'}],pri:2})");
  assert.match(other.run("vOf()"), /Leadership fight in the State House/, "a sitting member still sees their own chamber's fight");
});


test("an executive's platform promise is credited through the request channel", () => {
  const gov = begin(); asGov(gov);
  gov.run("G.plat=['edu'];G.n.q=3;G.bills.push({id:9100,t:'Education Request',st:'committee',lvl:'S',req:1,sp:{id:0,p:'D'},p:[{t:'program',k:'edu',amt:5,sup:'full'}],ver:{SH:[{t:'program',k:'edu',amt:5,sup:'full'}]},q0:'',qn:2,hist:[],rc:[],cal:0,cf:0,cmt:{},att:1});platTick()");
  assert.equal(gov.run("G.inbox.some(i=>i.k=='sto'&&/slipping/.test(i.t))"), false, "a governor who sent a proposal did act on the promise");

  const idle = begin(); asGov(idle);
  idle.run("G.plat=['edu'];G.n.q=3;platTick()");
  const h = idle.run("vOf()");
  assert.match(h, /Send a proposal/, "the executive is offered a proposal, not a bill");
  assert.doesNotMatch(idle.run("G.inbox.find(i=>i.k=='sto'&&/slipping/.test(i.t)).opts.map(o=>o.l).join(' ')"), /Draft a bill/, "the reminder's own action is a proposal");
  assert.match(h, /Sending the legislature a proposal/, "and the reason names the real action");

  const member = begin();
  member.run("G.plat=['edu'];G.n.q=3;platTick()");
  assert.match(member.run("vOf()"), /Draft a bill/, "a legislator still drafts a bill");
});


test("an incumbent is not urged to run for the seat they already hold", () => {
  const g = begin(); asGov(g);
  g.run("post('run',{key:'run',yr:2032,t:'Supporters urge you to run again',body:'x',why:'y',dl:3,opts:[{id:'yes',l:'Announce a run for your old seat'},{id:'no',l:'Stay out of politics for now'}],pri:1})");
  assert.equal(g.run("officeWork().inbox.some(i=>i.k==='run')"), false, "a sitting governor is not asked to run again");
  assert.doesNotMatch(g.run("vOf()"), /Supporters urge you to run again/);
  const old = begin(); asFormer(old);
  old.run("post('run',{key:'run2',yr:2032,t:'Supporters urge you to run again',body:'x',why:'y',dl:3,opts:[{id:'yes',l:'Announce a run for your old seat'}],pri:1})");
  assert.match(old.run("vOf()"), /Supporters urge you to run again/, "a former official still is");
});

test("the desk does not claim staff the office does not have", () => {
  const item = "post('sto',{key:'desk1',t:'A decision waits',body:'x',why:'y',dl:2,opts:[{id:'ok',l:'Noted'}],pri:1})";
  const empty = begin(); empty.run("G.stf=0;" + item);
  assert.doesNotMatch(empty.run("vOf()"), /Your staff handles/);
  assert.match(empty.run("vOf()"), /No staff yet/, "the honest line is used");
  const staffed = begin(); staffed.run("G.stf=2;" + item);
  assert.match(staffed.run("vOf()"), /Your staff handles the routine/, "with staff, the line is true");
});


test("a group card asks for a pledge on that group's own subject", () => {
  const g = begin("citizen");
  g.run("ecnPost('Health & education','hos','lay',3,'Workers and owners in health & education are laying people off.')");
  const it = g.run("G.inbox.find(i=>i.k==='ecn')");
  assert.equal(it.iss, "hlt", "the hospital alliance's issue is healthcare");
  assert.match(it.opts[0].l, /healthcare/, "and the pledge says so: " + it.opts[0].l);
  g.run("G.inbox.filter(i=>i.k==='ecn').forEach(i=>i.st='done');ecnPost('Housing','ten','hou',null,'Rents are up.')");
  const ten = g.run("G.inbox.filter(i=>i.k==='ecn').find(i=>i.iss==='hou')");
  assert.ok(ten, "a tenants' card pledges housing");
  g.run("G.inbox.filter(i=>i.k==='ecn').forEach(i=>i.st='done');ecnPost('Trade','tpa','tar',null,'Partners retaliate.')");
  const tpa = g.run("G.inbox.filter(i=>i.k==='ecn').find(i=>i.iss==='inf')");
  assert.ok(tpa, "a taxpayers' card pledges infrastructure, as its group's concern");
});

test("a platform reminder addressed to an old office leaves with it", () => {
  const g = begin();
  g.run("post('sto',{key:'pl900',off:0,tab:'Draft',t:'Your platform on education is slipping',body:'x',why:'Filing a bill on the issue answers the criticism.',dl:3,opts:[{id:'go',l:'Draft a bill'}],pri:2})");
  assert.match(g.run("vOf()"), /Draft a bill/, "the sitting member sees it");
  asGov(g);
  assert.equal(g.run("officeWork().inbox.some(i=>i.off===0)"), false, "a governor does not inherit the legislature's reminder");
  assert.doesNotMatch(g.run("vOf()"), /Your platform on education is slipping/);
});


test("a member's request for your vote does not follow you into the executive", () => {
  const g = begin();
  g.run("post('ask',{key:'tr901',mid:5,bill:42,ch:'SH',sub:'trade',t:'A member asks you to back “Test Act”',body:'x',why:'y',dl:2,opts:[{id:'yes',l:'Promise your vote'},{id:'no',l:'Decline'}]})");
  assert.match(g.run("vOf()"), /Promise your vote/, "a sitting member can vote and is asked");
  asPres(g);
  assert.doesNotMatch(g.run("vOf()"), /Promise your vote/, "a president does not vote in the House");
  assert.equal(g.run("officeWork().inbox.some(i=>i.k==='ask'&&i.ch==='SH')"), false);
});

test("the Office names the colleagues who actually decide the quarter", () => {
  const g = begin();
  const leader = g.run("G.ld.SH.lead"), name = g.run(`who(${leader}).nm`), rel = g.run(`relLbl(who(${leader}))`);
  const h = g.run("vOf()");
  assert.match(h, /The people who matter/, "the relationship panel is on the Office");
  assert.ok(h.includes(name), "the leader who schedules the floor is named");
  assert.ok(h.includes(rel), "the panel reports the real relationship, not a default");
  assert.ok(!h.includes("undefined"), "no missing person in the panel");
});

test("casework counts the residents the office actually helped, disappointed or left waiting", () => {
  const g = begin();
  g.run(`G.con.slice(0,3).forEach((c,i)=>post("con",{key:"case"+i,cid:c.id,t:"Letter from "+c.nm,body:"A constituent writes about "+CATS[c.iss]+".",why:"They remember an answer.",dl:3,opts:[{id:"help",l:"Take the case"},{id:"ign",l:"Don't reply"}]}))`);
  const n = g.run("G.inbox.filter(i=>i.k==='con').length");
  assert.equal(n, 3, "three residents wrote");
  g.run("G.con[0].mood=2;G.con[1].mood=-2;G.con[2].mood=0");
  const h = g.run("vOf()");
  assert.match(h, /1 resident helped/);
  assert.match(h, /1 disappointed/);
  assert.ok(h.includes("1 still waiting"), "the unanswered letter is counted as waiting, not dropped");
  assert.doesNotMatch(h, /10 still waiting/, "only residents who wrote are counted");
});

test("the staff panel states the capacity and payroll the model actually gives", () => {
  const g = begin();
  const slots = g.run("slotMax()"), bills = g.run("fileMax()");
  assert.ok(g.run("vOf()").includes(`${slots} slots and ${bills} bills at present`), "capacity comes from slotMax/fileMax");
  g.run("hire()");
  const after = g.run("vOf()"), grown = g.run("[slotMax(),fileMax()]");
  assert.ok(!after.includes(`${slots} slots and ${bills} bills at present`), "hiring changes the stated capacity");
  assert.ok(after.includes(`${grown[0]} slots and ${grown[1]} bills at present`), "the new figures are the live ones");
});
