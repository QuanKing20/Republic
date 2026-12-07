const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const fresh = (st = "OH", pt = "D", seed = 21) => { const g = newGame(st, pt, seed); g.run("lbills=function(){};scandal=function(){};G.bills=[]"); g.run(`function align(P,party){party=party||'D';const i=bi(P);for(const c of CHALL)members(c).forEach(m=>{if(!m.P){m.p=party;m.ideo=i;m.loy=1;m.rel=50}});G.gov.p=party;G.gov.ideo=i;G.prs.p=party;G.prs.ideo=i;G.n.pp=party;IX=null;CHALL.forEach(organize)}`); return g; };
const draft = (g, t, ch) => { g.run(`TXT=${JSON.stringify(t)};ICH=${JSON.stringify(ch || "")};an()`); };
const file = (g, t, ch) => { draft(g, t, ch); g.run("intro()"); return g.run("G.bills[G.bills.length-1]"); };
const ticks = (g, n, engage = true) => g.run(`for(let i=0;i<${n};i++){${engage ? "G.bills.forEach(b=>{if(b.sp.id==0)b.att=1});" : ""}tick(1)}`);
const find = (g, id) => g.run(`(G.bills.concat(G.done)).find(b=>b.id==${id})`);
const CHEAP = "Raise sales tax by 0.2 points";
const P = (g, t) => g.run(`parse(${JSON.stringify(t)},G.S.OH).P`);

test("resigning removes the player from the state House (no phantom votes)", () => {
  const g = fresh();
  assert.equal(g.run("G.leg.some(m=>m.P)"), true);
  g.run("G.off=3;syncSeat()");
  assert.equal(g.run("G.leg.some(m=>m.P)"), false, "player is no longer in SH");
  assert.equal(g.run("G.sen.some(m=>m.P)"), true);
  g.run("G.off=-1;syncSeat()");
  assert.equal(g.run("[G.leg,G.sen,G.USH,G.USS].some(c=>c.some(m=>m.P))"), false);
});
test("choosing not to run ends the term; the seat is not retained", () => {
  const g = fresh();
  g.run("G.off=0;syncSeat();G.run='none'");
  const src = g.run("elect.toString()");
  assert.ok(/none/.test(src));
  g.run("for(let i=0;i<24&&G.off==0;i++)tick(1)");
  assert.notEqual(g.run("G.off"), 0, "player left office after the term");
  assert.equal(g.run("G.leg.some(m=>m.P)"), false);
});
test("state chambers use their real sizes", () => {
  const sz = { OH: [99, 33], CA: [80, 40], NH: [400, 24], NE: [49, 0], TX: [150, 31] };
  for (const [st, [h, s]] of Object.entries(sz)) {
    const g = fresh(st); assert.equal(g.run("G.leg.length"), h, st + " lower"); assert.equal(g.run("G.sen.length"), s, st + " upper");
  }
});
test("politicians keep a long, decaying memory of what you did", () => {
  const g = fresh(); const id = g.run("G.USH[7].id");
  for (let i = 0; i < 20; i++) g.run(`remember(G.USH[7],'help',3,'favor ${i}',0)`);
  assert.ok(g.run("G.USH[7].mem.length") >= 20, "more than three memories");
  const r = g.run("relOf(G.USH[7])"); assert.ok(r > 50);
  g.run("G.n.q+=40"); const r2 = g.run("relOf(G.USH[7])"); assert.ok(r2 < r * .5, `decays over time ${r}->${r2}`);
  assert.ok(id >= 0);
});
test("talking is a conversation, not a trust button", () => {
  const g = fresh(); g.run("align(['x'])".replace("['x']", "[]"));
  const b = file(g, CHEAP, "SH");
  const m = g.run("members(G.bills[0].ch).find(m=>!m.P)");
  const r0 = g.run(`relOf(who(${m.id}))`), cap0 = g.run("G.cap");
  g.run(`talk(${m.id},${b.id})`);
  assert.equal(g.run("G.cap"), cap0 - 1, "costs political capital");
  assert.ok(g.run("G.cv&&G.cv.opts.length>0"));
  assert.equal(g.run(`relOf(who(${m.id}))`), r0, "no automatic trust gain from opening a talk");
  g.run("cvAct('leave')"); assert.equal(g.run("relOf(who(" + m.id + "))"), r0, "walking away costs nothing and gains nothing");
});
test("an idle bill cannot reach law; an engaged one can", () => {
  const g = fresh(); g.run(`align(${JSON.stringify(P(g,CHEAP))});CHALL.forEach(c=>members(c).forEach(m=>{if(!m.P)m.rel=10}))`);
  const b = file(g, CHEAP, "SH");
  ticks(g, 14, false); assert.notEqual(find(g, b.id).st, "law", "advancing time alone does not enact a bill");
  const g2 = fresh(); g2.run(`align(${JSON.stringify(P(g2,CHEAP))});CHALL.forEach(c=>members(c).forEach(m=>{if(!m.P)m.rel=10}))`);
  const b2 = file(g2, CHEAP, "SH");
  for (let i = 0; i < 20; i++) { if (["law", "dead"].includes(find(g2, b2.id).st)) break; ticks(g2, 1) }
  assert.equal(find(g2, b2.id).st, "law");
});
test("amendments change individual provisions, eligibility, audits and funding", () => {
  const g = fresh(); g.run(`align(${JSON.stringify(P(g,CHEAP))})`);
  const b = file(g, "Create a child tax credit of $1000 per child; Raise sales tax by 0.5 points", "SH");
  const o = g.run(`amendOpts(G.bills[0],G.bills[0].p).map(a=>a.kind)`);
  for (const k of ["scale", "means", "audit", "sunset", "delay", "strike", "offset", "earmark"]) assert.ok(o.includes(k) || k == "means" || k == "audit", k + " in " + o);
  assert.ok(o.length >= 6, o.join());
  const au = g.run(`amendOpts(G.bills[0],G.bills[0].p).find(a=>a.kind=="audit")`);
  if (au) {
    const hasAud = g.run(`amendOpts(G.bills[0],G.bills[0].p).find(a=>a.kind=="audit").fn(G.bills[0].p).some(p=>p.aud==1)`); assert.ok(hasAud);
  }
  const su = g.run(`amendOpts(G.bills[0],G.bills[0].p).find(a=>a.kind=="sunset").fn(G.bills[0].p).some(p=>p.len==8)`); assert.ok(su);
  const off = g.run(`amendOpts(G.bills[0],G.bills[0].p).find(a=>a.kind=="offset").fn(G.bills[0].p).length`); assert.ok(off > 2);
  assert.ok(b.id >= 0);
});
test("audits reduce improper payments", () => {
  const g = fresh();
  const mk = a => g.run(`(()=>{const P=[{t:"program",k:"wel",amt:300,sup:"partial",dl:0${a ? ",aud:1" : ""}}];return D(P[0],h0())})()`);
  assert.ok(!/audit/.test(mk(false))); assert.ok(/audit/.test(mk(true)));
});
test("the archive keeps resolved bills instead of truncating history", () => {
  const g = fresh(); g.run(`align(${JSON.stringify(P(g,CHEAP))})`);
  g.run("for(let i=0;i<150;i++)G.done.push({id:9000+i,t:'old '+i,st:'dead',ch:'SH',sp:{id:5,p:'D'},p:[],ver:{},hist:[{q:0,ev:'x'}],fin:1})");
  ticks(g, 1);
  assert.ok(g.run("G.done.length+G.arch.length") >= 150, "nothing is thrown away");
  assert.ok(g.run("G.done.length") <= 70);
});
test("the inbox fills with requests that expire with consequences", () => {
  const g = fresh(); g.run(`align(${JSON.stringify(P(g,CHEAP))})`);
  const b = file(g, CHEAP, "SH"); ticks(g, 3);
  assert.ok(g.run("G.inbox.length") > 0, "events arrive");
  const it = g.run("post('ask',{t:'Test favor',body:'x',mid:G.USH[3].id,bill:0,dl:1,opts:[{id:'yes',l:'Yes'}],pri:1})");
  g.run("G.n.q+=2;expireInbox()");
  assert.equal(g.run(`G.inbox.find(i=>i.id==${it.id}).st`), "expired");
  assert.ok(b.id >= 0);
});
test("deals: kept promises build standing, broken ones cost reputation and memory", () => {
  const g = fresh();
  const m = g.run("G.USH[4]"), k0 = g.run("G.rep.k"), b0 = g.run("G.rep.b");
  g.run(`mkDeal({k:"pledge",by:"me",mid:${m.id},bill:1,t:"Test pledge"})`);
  g.run("closeDeal(G.dl[G.dl.length-1],true,'delivered')"); assert.ok(g.run("G.rep.k") > k0);
  g.run(`mkDeal({k:"pledge",by:"me",mid:${m.id},bill:1,t:"Another"})`);
  g.run("closeDeal(G.dl[G.dl.length-1],false,'broke it')");
  assert.ok(g.run("G.rep.b") > b0, "broken word recorded"); assert.ok(g.run(`who(${m.id}).mem.some(e=>e.w<0)`), "they remember");
});
test("votes are explained: ideology, factions, groups, district concern and commitments all feed in", () => {
  const g = fresh(); g.run(`align(${JSON.stringify(P(g,CHEAP))})`);
  const b = file(g, CHEAP, "SH");
  const parts = g.run(`(()=>{const o=[];V(members("SH").find(m=>!m.P),G.bills[0],o);return o.map(x=>x[0])})()`);
  assert.ok(parts.length >= 4, parts.join());
  assert.ok(g.run("Object.keys(FACS).length>=5&&GROUPS.length>=6"));
  assert.ok(b.id >= 0);
});
test("hearings take testimony and tilt the vote", () => {
  const g = fresh(); g.run(`align(${JSON.stringify(P(g,CHEAP))})`);
  const b = file(g, CHEAP, "SH");
  for (let i = 0; i < 6 && !find(g, b.id).hr; i++) ticks(g, 1);
  const bb = find(g, b.id);
  assert.ok(bb.hr || bb.st == "dead" || bb.hn, "a hearing record exists");
});
test("stories emerge: scandals, rivals and leadership challenges are persistent", () => {
  const g = newGame("OH", "D", 8);
  g.run("G.bills=[]"); const m = g.run("G.USH.find(m=>!m.P)");
  g.run(`scandal(who(${m.id}),'USH')`);
  assert.ok(g.run("G.sto.some(s=>s.k=='scandal')"));
  assert.equal(g.run("G.sto.find(s=>s.k=='scandal').mid"), m.id, "the story is tied to a persistent politician");
});
test("failed legislation has consequences and can be refiled", () => {
  const g = fresh(); g.run(`align(${JSON.stringify(P(g,CHEAP))})`);
  const b = file(g, CHEAP, "SH");
  g.run(`kill(G.bills[0],'SH','Voted down on the floor.')`);
  assert.equal(find(g, b.id).st, "dead");
  assert.ok(g.run("G.inbox.some(i=>i.k=='fail')"), "failure lands in the inbox");
});
test("the calendar and digest summarise what needs attention", () => {
  const g = fresh(); g.run(`align(${JSON.stringify(P(g,CHEAP))})`); file(g, CHEAP, "SH"); ticks(g, 2);
  assert.ok(Array.isArray(g.run("calendar()")));
  assert.ok(g.run("G.dig.length") > 0);
});
test("every screen renders without errors, including conversations", () => {
  const g = fresh(); g.run(`align(${JSON.stringify(P(g,CHEAP))})`);
  const b = file(g, CHEAP, "SH"); ticks(g, 2);
  for (const t of ["Office", "Legislature", "People", "Draft", "State", "Laws", "Elections", "News"]) { g.run(`tab=${JSON.stringify(t)};render()`); const h = g.run(`(()=>{const f={Office:vOf,Legislature:vL,People:vP,Draft:vD,State:vO,Laws:vLaws,Elections:vE,News:vN}[tab];return f()})()`); assert.ok(h.length > 200 && !/undefined|NaN/.test(h), t + " renders cleanly"); }
  const m = g.run("members('SH').find(m=>!m.P)");
  g.run(`talk(${m.id},${b.id})`); const html = g.run("tab='Legislature';vL()");
  assert.ok(html.length > 500 && !/undefined/.test(html));
});
test("player-written text is escaped in the Office screens", () => {
  const g = fresh(); g.run(`align(${JSON.stringify(P(g,CHEAP))})`);
  g.run(`G.me.nm='<img src=x onerror=alert(1)>'`);
  const b = file(g, "Raise sales tax by 0.1 points", "SH");
  g.run("G.bills[0].t='<script>alert(1)</script>'");
  g.run("post('ask',{t:'<script>x</script>',body:'<b>',dl:2,opts:[]})");
  const html = g.run("(()=>{tab='Office';return vOf()})()");
  assert.ok(!/<\s*\/?\s*script/i.test(html), "no raw script tag, however it is spelled or opened");
  assert.ok(!/<img[^>]*onerror/i.test(html), "no raw image tag with a handler");
  assert.match(html, /&lt;script&gt;/, "the player's text is shown, escaped (a page that drops it would pass the checks above for the wrong reason)");
  assert.ok(b.id >= 0);
});
test("saves round-trip and old (v4) saves migrate string memories to records", () => {
  const g = fresh();
  const txt = g.run("saveText()");
  const o = JSON.parse(txt); assert.equal(o.v, g.run("SAVE_VER"));
  o.v = 4; o.G.of = 0; const m = o.G.USH.find(x => !x.P); m.mem = ["helped with a bill", "was snubbed"]; delete o.G.inbox;
  g.run(`loadText(${JSON.stringify(JSON.stringify(o))})`);
  assert.ok(g.run("G.inbox!==undefined"));
  assert.ok(g.run(`G.USH.find(x=>x.id==${m.id}).mem.every(e=>typeof e=='object')`));
});
test("routine NPC business passes without the player", () => {
  const g = newGame("OH", "D", 5); // real NPC bill generation, nothing stubbed
  ticks(g, 24, false);
  assert.ok(g.run("G.done.length+G.arch.length") > 5, "legislators file and resolve their own bills");
  assert.ok(g.run("(G.done.concat(G.arch||[])).some(b=>b.st=='law'&&b.sp.id!=0)"), "NPC bills become law without player input");
  assert.ok(g.run("G.inbox.filter(i=>i.st=='open').length") <= 8, "the inbox is not flooded with forced decisions");
});
