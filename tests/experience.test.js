// Player-experience corrections found by tools/qa/experience-audit.js and confirmed by a real career:
// the same paragraph was printed for every hearing and every whip round, a rejected nominee was retried
// every two quarters forever, and a lost bill's "move on" said nothing about the consequence.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));

const fresh = (seed = 21) => {
  const g = newGame("OH", "D", seed);
  g.run("render=function(){};lbills=function(){};scandal=function(){};G.bills=[];G.done=[];G.inbox=[];G.cap=9;G.bud=99999");
  return g;
};
const file = (g, title, text) => {
  const n = g.run("G.bills.length");
  g.run("TXT=__qaData;ICH='';an();DR.acc=1;G.cap=9;G.fl=0;intro()", "Title: " + title + "\n" + text);
  return g.run("G.bills.length") - n;
};

test("a hearing item names an objector and quotes the objection, not just a count", () => {
  const g = fresh();
  assert.equal(file(g, "Jobs and Revenue Act", "Raise the corporate tax by 3 points. Spend $220 million on welfare."), 1);
  const it = J(g, `(()=>{const b=G.bills.find(x=>x.sp.id==0);b.hn=0;b.st="committee";
    const C=cmte(b.ch,b.cm),M=members(b.ch),chair=who(C.chair);
    holdHearing(b,b.ver[b.ch]||b.p,C,M,chair,false);
    const i=G.inbox.filter(x=>x.k=="obj").slice(-1)[0];
    const o=b.obj&&b.obj[0];
    return{i:i&&{body:i.body,why:i.why},who:o&&who(o.mid).nm,txt:o&&o.txt,obj:b.obj.length}})()`);
  assert.ok(it.i, "the hearing posts an item");
  assert.ok(it.obj > 0, "the hearing records objections");
  assert.match(it.i.body, new RegExp(it.who.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " \\((D|R)\\) said"), "the leading objector is named with their party");
  assert.ok(it.i.body.includes(it.txt), "the objection is quoted word for word");
  assert.match(it.i.body, /lean Yea/, "the committee count is still stated");
  assert.ok(it.i.why.length >= 40, "the item still explains what to do next");
});

test("a rejected nominee is reported as a block, and a post refused again says so", () => {
  const g = newGame("OH", "D", 51);
  g.run("render=function(){};lbills=function(){};scandal=function(){};G.inbox=[]");
  // isolate the rejection handling: the chamber vote itself is covered by the executive tests
  const dec = J(g, `(()=>{const a=G.ex.ag.F[0],dep=AGT.F[a.id];a.head=null;delete a.rej;G.ex.nom=[];G.news.length=0;
    const old=cfV;cfV=()=>({y:12,n:88,opp:[members(confirmationCh("F"))[0].id],ok:false,tot:100});
    npcAppoint("F",a);const one={h:G.news[0].h,b:G.news[0].b,rej:a.rej,lq:a.lq,head:a.head};
    npcAppoint("F",a);const two={h:G.news[0].h,b:G.news[0].b,rej:a.rej};cfV=old;
    return{dep,one,two}})()`);
  assert.equal(dec.one.head, null, "the department has no confirmed head");
  assert.match(dec.one.b, /leading the opposition/, "the news says who blocked the nominee");
  assert.match(dec.one.h, / rejects /, "the first rejection names the nominee: " + dec.one.h);
  assert.equal(dec.one.rej, 1);
  assert.match(dec.two.b, /second nominee refused/, "a repeated block is named as a stalemate: " + dec.two.b);
  assert.match(dec.two.h, /blocks another nominee/, "the headline no longer repeats the first one: " + dec.two.h);
  assert.equal(dec.two.rej, 2);
  assert.ok(dec.one.lq != null, "the retry cadence is unchanged");
});

test("a whip item says where the bill stands, and the account differs from bill to bill", () => {
  const g = fresh();
  const bills = [
    ["Roads Act", "Spend $90 million on roads."],
    ["Schools Act", "Spend $120 million on schools."],
    ["Health Act", "Spend $100 million on health care."],
    ["Housing Act", "Spend $60 million on housing."],
    ["Transit Act", "Spend $70 million on roads. Raise the sales tax by 0.1 points."],
    ["Wage Act", "Raise the minimum wage by 1 dollar."],
    ["Revenue Act", "Raise the corporate tax by 3 points. Spend $200 million on welfare."],
  ];
  for (const [t, x] of bills) assert.equal(file(g, t, x), 1, t + " filed");
  const got = J(g, `(()=>{for(let i=0;i<4;i++)worldTick();
    return G.inbox.filter(it=>it.k=="sto"&&String(it.key||"").startsWith("wh")).map(it=>it.body)})()`);
  assert.ok(got.length >= 3, "several bills draw an opposition whip: " + got.length);
  for (const b of got) assert.match(b, /now has \d+ Yeas? in a chamber where \d+ are needed/, "each account states the standing: " + b);
  const leads = new Set(got.map(b => (b.match(/has told|is counting|has warned/) || [""])[0]).filter(Boolean));
  assert.ok(leads.size >= 2, "the same sentence is not printed for every bill: " + JSON.stringify([...leads]));
});

test("constituent letters on one concern are not the same paragraph with a different name", () => {
  const g = fresh();
  const seen = new Map();
  const norm = s => String(s || "").replace(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+\b/g, "@").replace(/\d+(\.\d+)?/g, "#").replace(/\s+/g, " ").trim();
  // drive the generator itself: a career can wait a long time between letters, but a player who works the
  // district reads dozens of them
  for (let i = 0; i < 60; i++) {
    g.run("G.inbox=[];G.n.q++;genCon()");
    const items = J(g, `G.inbox.filter(i=>i.k=="con").map(i=>({id:i.id,t:i.t,body:i.body}))`);
    for (const it of items) seen.set(norm(it.body), (seen.get(norm(it.body)) || 0) + 1);
  }
  const bodies = [...seen.values()].reduce((a, b) => a + b, 0);
  assert.ok(bodies >= 6, "the career receives several letters: " + bodies);
  assert.ok(seen.size >= 3, "the letters are not one template: " + JSON.stringify([...seen]));
  const worst = Math.max(...seen.values());
  assert.ok(worst <= 3, "no letter template is printed more than three times: " + JSON.stringify([...seen].filter(x => x[1] === worst)));
});

test("a career milestone is reported under its own headline, not a generic label", () => {
  const g = fresh();
  g.run(`G.news.length=0;milestone("test-milestone","Won the Ohio House race")`);
  const h = g.run("G.news[0].h"), b = g.run("G.news[0].b");
  assert.equal(h, "Won the Ohio House race");
  assert.notEqual(h, "Career milestone", "the old feed printed thirteen identical labels");
  assert.match(b, /career milestone/i, "the body still marks it as a milestone");
});

test("proceeding to markup reports the next step and the standing count", () => {
  const g = fresh();
  assert.equal(file(g, "Roads Act", "Spend $90 million on roads."), 1);
  const id = g.run(`(()=>{const b=G.bills.find(x=>x.sp.id==0);b.st="committee";
    return post("obj",{key:"obj"+b.id,bill:b.id,t:"Objections to your Roads Act",body:"After the hearing, two members voiced objections.",why:"Markup is next.",dl:1,opts:[{id:"go",l:"Work the bill"},{id:"ok",l:"Proceed to markup"}]}).id})()`);
  g.run(`inboxAct(${id},"ok")`);
  const res = g.run(`G.inbox.find(i=>i.id==${id}).res`);
  assert.match(res, /markup next quarter/, "the resolution says what happens next: " + res);
  assert.match(res, /Yeas?/, "the resolution keeps the standing count: " + res);
});

test("a citizen who has not filed is told the window is open, not that the cycle is over", () => {
  const g = newGame("OH", "D", 8);
  g.run("render=function(){};G.me.cit=1;G.me.held=0;G.off=-1;syncSeat();G.run='none'");
  let open = -1;
  for (let i = 0; i < 12 && open < 0; i++) { open = g.run("filingLeft()"); if (open < 0) g.run("G.n.q++"); }
  assert.ok(open != null && open >= 0, "a filing window is open in this fixture");
  const h = g.run("vE()");
  assert.match(h, /have not filed/);
  assert.doesNotMatch(h, /not running this cycle/, "the screen must not declare the race over while filing is open");
  assert.match(h, /filing stays open/i, "the window and its remaining time are stated");
});

test("the History screen shows why a promise was kept, broken or left unresolved", () => {
  const g = newGame("OH", "D", 14);
  g.run("render=function(){};G.dl=[]");
  g.run(`G.dl.push({id:1,q:G.n.q,st:"kept",by:"me",k:"vote",t:"back the Water Bond Act",end:G.n.q},{id:2,q:G.n.q,st:"void",by:"me",k:"vote",t:"oppose the School Bill",why:"The bill was decided without the recorded vote this promise needed, so it could not be kept or broken."})`);
  const h = g.run("vRec()");
  assert.match(h, /Your word/);
  assert.match(h, /Kept/);
  assert.match(h, /Unresolved/);
  assert.match(h, /without the recorded vote/, "the reason is shown, not guessed");
});

test("an interest group's position is told in more than one way", () => {
  const g = newGame("OH", "D", 3);
  const bodies = g.run("(()=>{const gk=GROUPS[0][0],x={gs:{},bad:{}};x.gs[gk]=.8;x.bad[gk]='a deficit';\n    return [11,12,13,14,15,16].map(id=>grpBody(gk,GROUPS[0][1],{id,t:'Water Bond Act'},x))})()");
  assert.equal(new Set(bodies).size >= 2, true, "at least two different accounts: " + JSON.stringify(bodies));
  for (const b of bodies) { assert.ok(b.includes("Water Bond Act")); assert.ok(b.includes("deficit")); }
});

test("court filings are not reported with one headline", () => {
  const g = newGame("OH", "D", 3);
  g.run("render=function(){};G.news=[]");
  const heads = g.run("(()=>{const h=[];for(let i=0;i<3;i++){ctOpen({t:'Test Bill '+i,P:[{t:'sp',d:44,o:1}],lv:'S',src:'law',refs:[]});h.push(G.news[0].h)}return h})()");
  assert.equal(new Set(heads).size, 3, "three filings, three headlines: " + JSON.stringify(heads));
  heads.forEach((h, i) => assert.ok(h.includes("Test Bill " + i), "each headline names its bill"));
});

test("an unanswered vote states what happened instead of 'passed without action'", () => {
  const g = newGame("OH", "D", 3);
  g.run("render=function(){};G.off=0;G.me.cit=0;G.me.held=1");
  g.run(`G.bills.push({id:77771,t:"Water Bond Act",st:"floor",ch:"SH",sp:{id:1,p:"R"},p:[],ver:{},rc:[],cmt:{}})`);
  g.run(`post("vote",{key:"vt77771",bill:77771,t:"Close vote next quarter: Water Bond Act",body:"The count is close.",why:"Your vote may decide it.",dl:0,opts:[{id:"y",l:"Vote Yea"},{id:"n",l:"Vote Nay"}]})`);
  g.run("G.n.q=G.inbox.find(i=>i.key=='vt77771').due;expireInbox()");
  const it = g.run("G.inbox.find(i=>i.key=='vt77771')");
  assert.equal(it.st, "expired");
  assert.match(it.res, /roll call records it/);
  assert.doesNotMatch(it.res, /Passed without action/);
  assert.ok(g.run("G.dig.some(d=>/left the vote/.test(d.t))"), "the digest keeps the decision visible");
});

test("an unanswered constituent letter names the person who wrote, and is not a silent drop", () => {
  const g = newGame("OH", "D", 3);
  g.run("render=function(){};G.off=0");
  const nm = g.run("G.con[0].nm"), id = g.run("G.con[0].id");
  g.run(`post("con",{key:"c${id}",cid:${id},t:"Letter from a constituent",body:"Please help.",why:"They vote.",dl:0,opts:[{id:"help",l:"Take the case"},{id:"no",l:"Decline"}]})`);
  g.run(`G.n.q=G.inbox.find(i=>i.key=='c${id}').due;expireInbox()`);
  const it = g.run(`G.inbox.find(i=>i.key=='c${id}')`);
  assert.equal(it.st, "expired");
  assert.ok(it.res.includes(nm), "the resolution names the writer: " + it.res);
  assert.match(it.res, /unanswered/);
});

test("the Elections screen does not print an empty bordered card for a citizen", () => {
  const g = newGame("OH", "D", 8);
  g.run("render=function(){};G.me.cit=1;G.me.held=0;G.off=-1;syncSeat()");
  assert.equal(g.run("ladderH()"), "", "no chamber means no chamber-standing card");
  g.run("G.off=0;syncSeat()");
  assert.match(g.run("ladderH()"), /Inside the/, "a sitting member still gets the card");
});

test("an expired decision's outcome is visible on the Office desk, not only stored", () => {
  const g = newGame("OH", "D", 3);
  g.run("render=function(){};G.off=0;G.me.cit=0;G.me.held=1");
  g.run(`G.bills.push({id:77772,t:"Water Bond Act",st:"floor",ch:"SH",sp:{id:1,p:"R"},p:[],ver:{},rc:[],cmt:{}})`);
  g.run(`post("vote",{key:"vt77772",bill:77772,t:"Close vote next quarter: Water Bond Act",body:"The count is close.",why:"Your vote may decide it.",dl:0,opts:[{id:"y",l:"Vote Yea"},{id:"n",l:"Vote Nay"}]})`);
  g.run("G.n.q=G.inbox.find(i=>i.key=='vt77772').due;expireInbox()");
  const h = g.run("officeRecentH()");
  assert.match(h, /Water Bond Act/, "the closed decision is named: " + h);
  assert.match(h, /roll call records it/, "its real outcome is shown, not just gone: " + h);
});

test("consecutive state laws are not all reported under the same headline grammar", () => {
  const g = fresh();
  const hs = J(g, `[1,2,3,4,5,6,7,8].map(n=>lawHeadline("Ohio","Roads Bond Act",n))`);
  assert.equal(new Set(hs).size, 4, "four forms, not one repeated line: " + JSON.stringify(hs));
  for (const h of hs) assert.ok(h.includes("Roads Bond Act"), "every form names the law: " + h);
});

test("an unanswered story states its own default outcome, not just that time passed", () => {
  const g = fresh();
  const r = J(g, `(()=>{G.sx.st=[];G.sx.cl={};G.inbox=[];
    const s=STY.clo.mk("OH",1);s.t=s.t||STY.clo.title(s);sxAsk(s);
    const it=G.inbox.find(i=>i.k=="sx"&&i.sid==s.id);it.due=G.n.q;expireInbox();
    return{res:it.res,t:s.t,auto:STY.clo.auto(s)}})()`);
  assert.ok(r.res.includes(r.t), "the resolution names the story: " + r.res);
  assert.ok(r.res.includes(r.auto), "and states what the world did: " + r.res);
  assert.notEqual(r.res, "You let it pass.", "the old generic line said nothing");
});

test("a story that ends because events moved on names its file and outcome", () => {
  const g = fresh();
  const r = J(g, `(()=>{G.sx.st=[];G.sx.cl={};G.inbox=[];
    const s=STY.clo.mk("OH",2);s.t=s.t||STY.clo.title(s);sxAsk(s);
    const it=G.inbox.find(i=>i.k=="sx"&&i.sid==s.id);sxEnd(s,"The company announced its decision.");
    return{res:it.res,t:s.t}})()`);
  assert.ok(r.res.includes(r.t), "the closed item names the story: " + r.res);
  assert.ok(r.res.includes("The company announced its decision."), "and gives the outcome: " + r.res);
  assert.doesNotMatch(r.res, /^Overtaken by events\.$/);
});

test("moving on from a lost bill states the cost instead of 'Noted'", () => {
  const g = fresh();
  const id = g.run(`(()=>{post("fail",{key:"ftest",t:"“Roads Act” failed",body:"The chamber rejected it.",why:"A failed bill can be reintroduced with what you learned.",dl:3,opts:[{id:"refile",l:"Reintroduce it (1 slot)"},{id:"ok",l:"Move on"}]});return G.inbox[G.inbox.length-1].id})()`);
  g.run(`inboxAct(${id},"ok")`);
  const res = g.run(`G.inbox.find(i=>i.id==${id}).res`);
  assert.match(res, /weighs on your record/, "the resolution names the lasting cost: " + res);
});
