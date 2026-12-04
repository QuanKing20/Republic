// Milestone 15: roll-call procedure (Yea/Nay/Present/Not Voting), names and appearance presets in character creation.
const test = require("node:test"), assert = require("node:assert/strict"), { load, newGame } = require("./harness");
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const R = (y, n, p, len) => `{y:${y},n:${n},p:${p},M:{length:${len}}}`;

test("M15 passage rules: Congress needs a quorum and Yeas over Nays; states need a majority of members elected", () => {
  const g = newGame("OH", "D", 3);
  // federal House (435): Present counts for the quorum but not for either side
  assert.equal(g.run(`carried('USH',${R(200, 190, 0, 435)})`), true, "a plurality of those voting carries once a quorum is present");
  assert.equal(g.run(`carried('USH',${R(200, 200, 0, 435)})`), false, "a tie fails");
  assert.equal(g.run(`carried('USH',${R(100, 90, 0, 435)})`), false, "no quorum (190 present of 435) means no valid vote");
  assert.equal(g.run(`carried('USH',${R(100, 90, 130, 435)})`), true, "Present votes count toward the quorum");
  assert.equal(g.run(`carried('USH',${R(150, 148, 120, 435)})`), true, "Present votes neither help nor hurt the majority");
  // state chamber (100 members): a majority of ALL members elected
  assert.equal(g.run(`carried('SH',${R(51, 40, 0, 100)})`), true);
  assert.equal(g.run(`carried('SH',${R(50, 30, 0, 100)})`), false, "Yeas short of a majority of the membership fail even with few Nays");
  assert.equal(g.run(`carried('SH',${R(50, 20, 30, 100)})`), false, "a Present vote works like a Nay in a state chamber");
});

test("M15 cloture and override thresholds", () => {
  const g = newGame("OH", "D", 3); g.run('G.home="TX"');
  assert.equal(g.run(`overrides('USH',${R(290, 145, 0, 435)})`), true, "two thirds of those voting overrides a veto");
  assert.equal(g.run(`overrides('USH',${R(289, 146, 0, 435)})`), false);
  assert.equal(g.run(`overrides('USH',${R(280, 100, 40, 435)})`), true, "Present votes are not counted against an override of those voting");
  assert.equal(g.run(`overrides('SH',${R(67, 20, 0, 100)})`), true, "two thirds of members elected in a state chamber");
  assert.equal(g.run(`overrides('SH',${R(66, 10, 0, 100)})`), false, "absences do not lower the state threshold");
});

test("M15 every member of a chamber is recorded exactly once on every roll call", () => {
  const g = newGame("OH", "D", 11);
  g.run("G.off=4;syncSeat()");
  const r = J(g, `(()=>{const b={id:900001,t:"Test",sp:{id:0,p:G.me.p},p:[],i:0,cmt:{},ver:{},rc:[]};const out=[];for(const ch of ["SH","SS","USH","USS"]){const M=members(ch),c=chamberVote(b,ch,[],"passage");out.push({ch,len:M.length,s:c.y+c.n+c.p+c.nv,codes:M.every(m=>[0,1,2,3].includes(m.v)),y:c.y,n:c.n})}return out})()`);
  for (const o of r) { assert.equal(o.s, o.len, o.ch + " tally covers the full membership"); assert.ok(o.codes, o.ch + " every member has a code"); }
});

test("M15 absences are real but rare, and attendance never consumes the random stream", () => {
  const g = newGame("TX", "R", 21);
  const a = J(g, `(()=>{const b={id:900002,t:"Test",sp:{id:0,p:G.me.p},p:[],i:0,cmt:{},ver:{},rc:[]},M=members("USH");const c=chamberVote(b,"USH",[],"passage");return{nv:c.nv,p:c.p,len:M.length}})()`);
  assert.ok(a.nv < a.len * 0.12, "no more than about a tenth of the House is absent");
  const s0 = g.run("R"); g.run(`chamberVote({id:900003,t:"T",sp:{id:0,p:G.me.p},p:[],i:0,cmt:{},ver:{},rc:[]},"USH",[],"passage")`);
  assert.equal(g.run("R"), s0, "voting uses deterministic hashes, not rnd()");
});

test("M15 the player can vote Present and it is recorded as Present", () => {
  const g = newGame("OH", "D", 12);
  const r = J(g, `(()=>{const b={id:900004,t:"Test",sp:{id:1,p:"R"},p:[],i:0,cmt:{},ver:{},rc:[]};G.act["v"+b.id]=2;const M=members(G.ch||"SH");const c=chamberVote(b,"SH",[],"passage");const me=M.find(m=>m.P);return{v:me?me.v:null,p:c.p}})()`);
  assert.equal(r.v, 2, "the player's seat is marked Present");
  assert.ok(r.p >= 1);
});

test("M15 name suggestions follow the chosen presentation and never fail", () => {
  const g = load();
  for (const gp of [0, 1, 2]) {
    const names = J(g, `Array.from({length:60},(_,k)=>rndName(${gp},k))`);
    assert.ok(names.every(n => /^[A-Z][\w'’.-]+ [A-Z][\w'’.-]+/.test(n)), "well-formed names for presentation " + gp);
    assert.ok(new Set(names).size > 30, "variety for presentation " + gp);
    const firsts = new Set(names.map(n => n.split(" ")[0]));
    if (gp == 0) assert.ok(!J(g, `[...FEMN].length`) || [...firsts].every(f => J(g, `FEMN.has(${JSON.stringify(f)})`)), "feminine pool only");
    if (gp == 2) assert.ok([...firsts].every(f => J(g, `MALN.has(${JSON.stringify(f)})`)), "masculine pool only");
    if (gp == 1) assert.ok([...firsts].every(f => !J(g, `FEMN.has(${JSON.stringify(f)})||MALN.has(${JSON.stringify(f)})`)), "neutral pool avoids gendered names");
  }
});

test("M15 appearance presets: presentation sets matching defaults, features stay editable, skin and eyes are kept", () => {
  const g = load();
  g.run("NG.app=lkRand(5,0);ngA('sk',6);ngA('eyes',3)");
  const keep = J(g, "({sk:NG.app.sk,eyes:NG.app.eyes,hairC:NG.app.hairC})");
  for (const gp of [0, 2, 1]) {
    g.run(`ngA('g',${gp})`);
    const a = J(g, "NG.app"), p = J(g, `LK.presets[${gp}][0]`);
    assert.equal(a.g, gp); assert.equal(a.hair, p.hair, "the first preset look is applied"); assert.equal(a.cloth, p.cloth);
    assert.equal(a.sk, keep.sk, "skin tone is never changed by a preset"); assert.equal(a.eyes, keep.eyes); assert.equal(a.hairC, keep.hairC);
  }
  g.run("ngPreset(2)"); const h2 = g.run("NG.app.hair"); g.run("ngA('hair',1)"); assert.equal(g.run("NG.app.hair"), 1, "features can still be changed after a preset");
  assert.notEqual(h2, undefined);
  assert.equal(g.run("NG.app.g"), 1, "changing one feature does not change the presentation");
  g.run("ngPreset(-1)"); assert.ok(g.run("typeof NG.app.hair") == "number", "presets wrap around instead of failing");
});

test("M15 portraits of the three presentations differ visibly", () => {
  const g = load();
  const svg = gp => g.run(`lkSvg({...lkRand(9,0),g:${gp},...LK.presets[${gp}][0]},80)`);
  const a = svg(0), b = svg(1), c = svg(2);
  assert.ok(a != b && b != c && a != c);
  for (const s of [a, b, c]) assert.ok(s.startsWith("<svg") && !/NaN|undefined/.test(s));
});

test("M15 voting records store Present and Not Voting", () => {
  const g = newGame("OH", "D", 13);
  const r = J(g, `(()=>{const m={...members("SH").find(x=>!x.P),vr:[]},b={id:7};m.v=2;recVote([m],b,new Set());m.v=3;recVote([m],b,new Set());m.v=0;recVote([m],b,new Set());m.v=1;recVote([m],b,new Set([m.id]));return m.vr.map(x=>x[2])})()`);
  assert.deepEqual(r, [2, 3, 0, 1]);
});

test("M15 federal overrides need a quorum: two Yeas and one Nay cannot override a veto", () => {
  const g = newGame("OH", "D", 3);
  assert.equal(g.run(`overrides('USH',${R(2, 1, 0, 435)})`), false);
  assert.equal(g.run(`overrides('USS',${R(2, 1, 0, 100)})`), false);
  assert.equal(g.run(`overrides('USS',${R(60, 30, 0, 100)})`), true, "two thirds of 90 voting with a quorum present");
  assert.equal(g.run(`overrides('USH',${R(180, 90, 0, 435)})`), true, "270 voting is a quorum (218) and two thirds");
  assert.equal(g.run(`overrides('USH',${R(120, 60, 0, 435)})`), false, "180 voting is below the quorum of 218");
});

test("M15 Senate tie: the Vice President acts only on a tie, only with a quorum, never on an override", () => {
  const g = newGame("OH", "D", 3);
  assert.equal(g.run(`vpTie('USS',${R(50, 50, 0, 100)},{})`), true);
  assert.equal(g.run(`vpTie('USS',${R(30, 30, 0, 100)},{})`), true, "60 present is a quorum of 51: the tie applies");
  assert.equal(g.run(`vpTie('USS',${R(20, 20, 0, 100)},{})`), false, "40 present is no quorum: no tie-break can create a valid vote");
  assert.equal(g.run(`vpTie('USH',${R(200, 200, 0, 435)},{})`), false, "the House has no tie-break");
  assert.equal(g.run(`vpTie('USS',${R(50, 49, 0, 100)},{})`), false, "no tie");
});

test("M15 each state has its own veto-override rule", () => {
  const g = newGame("AL", "R", 3);
  const rule = st => J(g, `(()=>{G.home="${st}";return ovRule('SH')})()`);
  assert.deepEqual(rule("AL"), [1, 2, "e"], "Alabama: a majority of members elected");
  assert.deepEqual(rule("KY"), [1, 2, "e"]); assert.deepEqual(rule("IL"), [3, 5, "e"]); assert.deepEqual(rule("NC"), [3, 5, "p"]);
  assert.deepEqual(rule("TX"), [2, 3, "e"], "the default is two thirds");
  g.run('G.home="AL"');
  assert.equal(g.run(`overrides('SH',${R(53, 30, 0, 105)})`), true, "53 of 105 elected is a majority in Alabama");
  assert.equal(g.run(`overrides('SH',${R(52, 30, 0, 105)})`), false);
  g.run('G.home="IL"'); assert.equal(g.run(`overrides('SH',${R(71, 20, 0, 118)})`), true, "Illinois: three fifths of 118 is 71");
  assert.equal(g.run(`overrides('SH',${R(70, 20, 0, 118)})`), false);
  g.run('G.home="NC"'); assert.equal(g.run(`overrides('SH',${R(54, 36, 0, 120)})`), true, "North Carolina: three fifths of those present and voting");
  assert.equal(g.run(`overrides('SH',${R(53, 37, 0, 120)})`), false);
  assert.equal(g.run(`overrides('SH',${R(20, 10, 0, 120)})`), false, "and a quorum must be present");
  g.run('G.home="NM"'); assert.equal(g.run(`carried('SH',${R(40, 30, 30, 100)})`), false, "New Mexico passes by a majority of members present: 100 present need 51");
  assert.equal(g.run(`carried('SH',${R(51, 30, 19, 100)})`), true);
});

test("M15 Present and Not Voting are not Nay in relationships, deals, caucuses and interest groups", () => {
  const g = newGame("OH", "D", 14);
  const r = J(g, `(()=>{const M=members("SH"),me=M.find(m=>m.P),o=M.find(m=>!m.P);
    const mkDeal=side=>{const d={id:7700+side,st:"open",by:"me",bill:900100,side,t:"deal",mid:o.id};G.dl.push(d);return d};
    const out={};
    for(const code of [0,1,2]){me.v=code;const dn=mkDeal(0),dy=mkDeal(1);dy.id+=10;settle(M,{id:900100},new Set(code==1?[0]:[]));out["nay"+code]=dn.st;out["yea"+code]=dy.st;G.dl=G.dl.filter(x=>x.bill!=900100)}
    const g0=Object.values(G.grp).map(x=>x.rel).join();me.v=2;grpVote(M,{p:[],i:0,id:1,cmt:{},ver:{}},new Set());out.grpSame=Object.values(G.grp).map(x=>x.rel).join()==g0;
    return out})()`);
  assert.equal(r.nay0, "kept", "voting Nay keeps a promise to vote Nay"); assert.equal(r.nay2, "broken", "voting Present does not keep a promise to vote Nay"); assert.equal(r.nay1, "broken");
  assert.equal(r.yea1, "kept"); assert.equal(r.yea2, "broken", "Present does not keep a promise to vote Yea"); assert.equal(r.yea0, "broken");
  assert.ok(r.grpSame, "a Present vote moves no interest-group standing");
  // an absent colleague forms no opinion about your bill
  const m = J(g, `(()=>{const M=members("SH"),o=M.find(m=>!m.P);const b={id:900101,t:"Test Act",sp:{id:0,p:G.me.p},p:[],i:0,cmt:{},ver:{},ch:"SH"};
    const n0=(o.mem||[]).length;M.forEach(x=>{x.v=3});o.v=3;relUpdate(M,b,new Set());const nvMem=(o.mem||[]).length-n0;
    o.v=0;relUpdate(M,b,new Set());return{nvMem,after:(o.mem||[]).length-n0}})()`);
  assert.equal(m.nvMem, 0, "Not Voting leaves no memory"); assert.equal(m.after, 1, "a Nay does");
});

test("M15 the player's voting record is kept, in full, with lifetime totals", () => {
  const g = newGame("OH", "D", 15);
  const r = J(g, `(()=>{const me=G.me;for(let i=0;i<150;i++){me.v=i%4;recVote([me],{id:i,t:"Bill "+i},new Set())}const o=members("SH").find(m=>!m.P);for(let i=0;i<150;i++){o.v=1;recVote([o],{id:i,t:"B"},new Set([o.id]))}
    return{p:me.vr.length,o:o.vr.length,vs:me.vs,ovs:o.vs,first:me.vr[0],codes:[...new Set(me.vr.map(x=>x[2]))].sort()}})()`);
  assert.equal(r.p, 150, "the player's record is not truncated to 14"); assert.equal(r.o, 120, "a legislator keeps 120 roll calls");
  assert.deepEqual(r.codes, [0, 1, 2, 3]); assert.ok(r.vs.reduce((a, b) => a + b) >= 150); assert.equal(r.first[3], "Bill 0", "rows carry the bill title");
  assert.ok(r.ovs[0] >= 150, "lifetime totals keep counting past the cap");
});

test("M15 bills without a Title line get a real name, never a mid-word cut or a leading space", () => {
  const g = newGame("OH", "D", 16);
  const t = x => g.run(`autoTitle(${JSON.stringify(x)})`);
  assert.equal(t(" Raise the sales tax by 0.5 points"), "Sales Tax Increase Act");
  assert.equal(t("Raise the income tax by 1 point on incomes over $200,000;"), "Income Tax Increase Act");
  assert.equal(t("Cut the gas tax by 2 cents"), "Gas Tax Reduction Act");
  assert.equal(t("Pay $500 a year to every veteran who served overseas and still lives in the state"), "Pay $500 a year to every veteran who served overseas");
  assert.equal(t("Create a rent cap of 4%"), "Rent Cap Act"); assert.equal(t("Spend $120 million on schools"), "Schools Funding Act");
  assert.equal(t("   "), ""); assert.ok(!/^\s|\s$/.test(t("  Fund rural broadband  ")));
  assert.equal(t("Fund rural broadband"), "Fund rural broadband");
});

test("M15 the same provisions cannot be filed twice while the first bill is moving", () => {
  const g = newGame("OH", "D", 17); g.run("G.cap=9;DR=null");
  const file = () => { g.run(`TXT="Raise the sales tax by 0.5 points";ICH="SH";an();intro()`); return g.run("G.bills.filter(b=>b.sp.id==0).length"); };
  assert.equal(file(), 1); g.run("G.fl=0"); const n = file(); assert.equal(n, 1, "the duplicate is refused");
  assert.match(g.el("app").innerHTML, /already have/);
  g.run("G.fl=0"); g.run(`TXT="Cut the income tax by 1 point";ICH="SH";an();intro()`); assert.equal(g.run("G.bills.filter(b=>b.sp.id==0).length"), 2, "a different bill is accepted");
});

test("M15 your record: votes, laws and relationships appear in the History tab and escape names", () => {
  const g = newGame("OH", "D", 18);
  for (let i = 0; i < 6; i++) g.run("tick(1);G.inbox=[];G.cap=4");
  g.run("G.me.nm='<b>Quinn</b>';tab='History';HSUB='me';render()");
  const h = g.el("app").innerHTML;
  assert.ok(/your record/.test(h) && /Voting record/.test(h) && /Allies and rivals/.test(h) && /Career timeline/.test(h));
  assert.ok(!/<b>Quinn<\/b>:/.test(h) && !/undefined|NaN/.test(h), "names are escaped and nothing is undefined");
  assert.match(h, /Yeas \d+, Nays \d+, Present \d+, Not Voting \d+/);
  g.run("HSUB='world';render()"); assert.ok(/The record/.test(g.el("app").innerHTML), "the world half is still there");
});

test("M15 the same person at different ages and different people never share portrait colors", () => {
  const g = newGame("OH", "D", 19);
  const ids = svg => [...svg.matchAll(/id="(\w+)"/g)].map(m => m[1]);
  const a = g.run("lkSvg({...lkRand(5,0),hairC:0},{age:30,sz:60})"), b = g.run("lkSvg({...lkRand(5,0),hairC:0},{age:75,sz:60})");
  assert.equal(ids(a).filter(i => ids(b).includes(i)).length, 0, "no gradient id is shared between ages");
  assert.notEqual(a, b);
  const grey = svg => /stop-color="#a9acb0|stop-color="#e6e8ea|#bfc0c2/.test(svg);
  assert.ok(!grey(a) || grey(b));
  for (let h = 0; h < 16; h++) { const s = g.run(`lkSvg({...lkRand(${h},${h % 3}),hair:${h}},{age:${30 + h * 3},sz:60})`); assert.ok(s.startsWith("<svg") && !/NaN|undefined/.test(s), "hairstyle " + h); }
  assert.equal(g.run("LK.hairs.length"), 16);
});

test("M15 character creation survives rapid switching, repeated randomizing, name suggestions, resets and edits", () => {
  const g = load();
  const ok = () => J(g, `(()=>{const a=NG.app,bad=[];for(const[k,n]of[["g",3],["hair",LK.hairs.length],["cloth",LK.clothes.length],["facial",LK.facial.length],["face",5],["eyes",5],["brows",5],["mouth",3],["glasses",4],["acc",5],["sk",8],["hairC",10]])if(!(a[k]>=0&&a[k]<n&&Number.isInteger(a[k])))bad.push(k+"="+a[k]);const svg=lkSvg(a,{age:NG.age,sz:80});if(/NaN|undefined/.test(svg))bad.push("svg");if(!NG.nm||/^\\s*$/.test(NG.nm))bad.push("name");return bad})()`);
  g.run("NG.nm='Pat Doe'");
  for (let i = 0; i < 120; i++) {
    const op = (i * 7 + i % 5) % 6;
    g.run(op == 0 ? `ngA('g',${i % 3})` : op == 1 ? "ngRand()" : op == 2 ? "ngName()" : op == 3 ? `ngPreset(${i - 20})` : op == 4 ? `ngA('hair',${i % 16})` : "ngReset()");
    assert.deepEqual(ok(), [], "after step " + i + " (op " + op + ")");
  }
  g.run("ngA('g',0);ngA('sk',6);ngA('eyes',3);ngA('g',2);ngA('g',1)"); assert.equal(g.run("NG.app.sk"), 6, "presentation changes never touch skin"); assert.equal(g.run("NG.app.eyes"), 3);
  g.run("ngA('hair',13);ngA('cloth',3)"); assert.equal(g.run("NG.app.hair"), 13, "a manual edit sticks"); assert.equal(g.run("NG.app.g"), 1);
});

test("M15 the chosen look survives starting a career, saving and loading, and ages with the years", () => {
  const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:"3",se:"safe",nm:"Pat Doe",ix:-30,bg:"teacher",app:{...lkRand(9,1),hair:14,hairC:2,glasses:1,cloth:3,sk:5,eyeC:4},age:36,pos:IDN.D[0][3].slice(),idn:"main",pri:["edu"],grp:grpOf(IDN.D[0][3]),loy:0,rsk:0})`);
  const look = g.run("JSON.stringify(G.me.app)"); assert.match(look, /"hair":14/);
  const txt = g.run("saveText()"), h = load(); h.run(`loadText(${JSON.stringify(txt)})`);
  assert.equal(h.run("JSON.stringify(G.me.app)"), look, "the look is saved exactly");
  const p0 = h.run("portraitSvg(G.me,80)"); for (let i = 0; i < 40; i++) h.run("G.n.q++"); assert.notEqual(h.run("portraitSvg(G.me,80)"), p0, "the portrait ages with the years");
});
