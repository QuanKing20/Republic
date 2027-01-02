"use strict";
// Outlook (desktop-preview/src/outlook.js): what an answer does in the world, what it is for, and what came of it later must be true.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader(), J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const start = (st, pt, sd, off = 0) => { const g = load(); g.run(`MN.on=0;newGame({st:"${st}",pt:"${pt}",sd:${sd},nm:"QA",start:"office",age:44});G.intro=0;if(${off}){G.off=${off};syncSeat();setExec(${off}==1?"gov":"pres",G.me);G.bud=OFFB[${off}]||0;G.me.held=1}`); return g; };
const CAREERS = [["OH", "R", 3, 0], ["TX", "D", 9, 0], ["NC", "R", 5, 1], ["OH", "R", 6, 2]];
const CARDS = `[...G.inbox.filter(i=>i.st=="open"&&i.k!="sx"&&!i.even&&i.k!="con").map(i=>({k:"i:"+i.id,kd:i.k+"/"+(i.sub||""),o:i.opts.filter(o=>!CXNAV.has(o.id))})),...sxOpen().filter(s=>sxStatus(s).a).map(s=>({k:"s:"+s.id,kd:s.k+"/"+s.stg,o:sxStatus(s).a.opts.filter(o=>!o.lock)}))]`;
const words = h => h.replace(/<span class="chx-(sr|p|a|mt)".*?<\/span>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const next = "tick();if(G.en)G.en.seen=1";

for (const c of CAREERS) test(`no card reads the same under every answer, and no answer says only that something is set in motion: ${c.join(" ")}`, () => {
  const g = start(...c), same = new Set(), bare = new Set(), kinds = new Set();
  for (let q = 0; q < 24; q++) { g.run(next);
    for (const k of J(g, CARDS)) { if (k.o.length < 2) continue; const seen = kinds.has(k.kd); kinds.add(k.kd);
      if (!seen) { const T = k.o.map(o => words(g.run(`chxBodyH(chxNow(${JSON.stringify(k.k + ":" + o.id)}),${JSON.stringify(o.l)})`))); if (new Set(T).size === 1) same.add(k.kd + ": " + T[0]); T.forEach((t, i) => { if (!t || /^· ?Sets something|^Sets something/.test(t)) bare.add(k.kd + ":" + k.o[i].id); assert.doesNotMatch(t, /undefined|NaN|null|\d%.*chance/); }); }
      const o = k.o[(q + k.k.length + +k.k.slice(2)) % k.o.length]; g.run(k.k[0] === "s" ? `sxDo(${k.k.slice(2)},"${o.id}")` : `inboxAct(${k.k.slice(2)},"${o.id}")`); } }
  assert.deepEqual([...same], []); assert.deepEqual([...bare], []); assert.ok(kinds.size >= 10, [...kinds].join());
});

test("how likely a person is to get their decision is borne out when the career is played", () => {
  const T = { lo: [0, 0], hi: [0, 0] }, sure = [];
  for (const c of [["OH", "R", 3, 0], ["TX", "D", 9, 0], ["NC", "R", 5, 1], ["PA", "D", 11, 0], ["GA", "R", 21, 1], ["FL", "R", 14, 1], ["MI", "D", 31, 0], ["AZ", "R", 17, 0]]) { const g = start(...c), wait = [];
    for (let q = 0; q < 26; q++) { g.run(next);
      for (let i = wait.length - 1; i >= 0; i--) { const w = wait[i], r = J(g, `(()=>{const s=G.sx.st.find(x=>x.id==${w.id});return!s?-1:s.d.res?1:s.open?null:0})()`); if (r === null) continue; wait.splice(i, 1); if (r < 0) continue; if (w.lv === 0 || w.lv === 6) sure.push([w.lv, r, w.o]); const b = w.lv >= 4 ? T.hi : w.lv <= 2 ? T.lo : null; if (b) { b[0]++; b[1] += r; } }
      for (const s of J(g, `sxOpen().filter(s=>s.k=="con"&&!s.act.length&&sxStatus(s).a).map(s=>({id:s.id,o:sxStatus(s).a.opts.filter(o=>!o.lock).map(o=>o.id)}))`)) { const L = s.o.map(o => [o, J(g, `(chxNow("s:${s.id}:${o}").aim||{lv:null}).lv`)]).filter(x => x[1] !== null).sort((a, b) => a[1] - b[1]); if (!L.length) continue; const [o, lv] = L[s.id % 2 ? 0 : L.length - 1]; g.run(`sxDo(${s.id},"${o}")`); wait.push({ id: s.id, lv, o }); } } }
  assert.ok(T.lo[0] >= 5 && T.hi[0] >= 5, JSON.stringify(T)); assert.ok(T.hi[1] / T.hi[0] >= .7 && T.lo[1] / T.lo[0] <= .35, JSON.stringify(T));
  assert.ok(sure.every(([lv, r]) => (lv === 6) === (r === 1)), "said as settled, turned out otherwise: " + JSON.stringify(sure));
});

test("a corruption card reads the same whether the official is guilty or not, and the aims never write to the game", () => {
  const g = start("OH", "R", 6, 2); let n = 0;
  for (let q = 0; q < 12; q++) { g.run(next); for (const id of J(g, `sxOpen().filter(s=>s.k=="cor"&&sxStatus(s).a).map(s=>s.id)`)) { n++;
    const r = J(g, `(()=>{const s=G.sx.st.find(x=>x.id==${id}),was=s.d.guilty,O=sxStatus(s).a.opts.filter(o=>!o.lock),rd=v=>{s.d.guilty=v;CXC.clear();const a=saveText(),h=O.map(o=>chxBodyH(chxNow("s:"+s.id+":"+o.id),o.l)).join("|")+cxaAskH(s)+chxEarlierH(s);return[h,a===saveText()]};const a=rd(true),b=rd(false);s.d.guilty=was;return[a[0]===b[0],a[1],b[1],/guilty|misuse/.test(a[0])]})()`);
    assert.deepEqual(r, [true, true, true, false]); } }
  assert.ok(n >= 1);
});

test("following your instincts says only how you would vote", () => {
  let n = 0;
  for (const sd of [3, 4, 5, 8]) for (let g = start("OH", "R", sd), q = 0; q < 14; q++) { g.run(next); for (const id of J(g, `G.inbox.filter(i=>i.st=="open"&&i.k=="vote").map(i=>i.id)`)) { n++; assert.match(words(g.run(`chxBodyH(chxNow("i:${id}:auto"),"")`)), /^(You would vote (Yea|Nay|Present) ?\.|You have not made up your mind\. It could go either way\.)$/);
    const panel=words(g.run(`chxNextH(G.inbox.find(i=>i.id==${id}))`));
    const count=J(g,`(()=>{const it=G.inbox.find(i=>i.id==${id}),b=G.bills.find(x=>x.id===it.bill);
      if(b.ch!==pch())return {fallback:it.cnt};
      const w=whipN(b,b.ch);return {yea:w.yf,nay:w.nf,undecided:w.u,needed:w.need}})()`);
    if(count.fallback){
      const [y,n,u,k]=count.fallback;
      assert.ok(panel.startsWith(`Yea ${y} Nay ${n} Undecided ${u} Needed to pass ${k} `),panel);
    }else{
      // One count on the card, and it is today's (docs/JOINED-COPIES.md), not the one taken when the card was written.
      assert.ok(panel.startsWith(`Yea ${count.yea} Nay ${count.nay} Undecided ${count.undecided} Needed to pass ${count.needed} `),panel);
      assert.equal(panel.match(/Needed to pass|needed to pass/g).length,1);
    }
    assert.match(panel,/At stake: whether the .* passes it\. If it does, it goes to the /); } }
  assert.ok(n >= 2);
});
test("a broken promise, the group it was made to and the voters are one line", () => {
  const g = start("OH", "R", 3), nm = g.run(`GNAME("tpa")`), F = `{sure:[{t:"word",k:"w",w:-1,by:"me",ok:false,txt:"act on taxes for the ${nm}"},{t:"grp",k:"g1",g:"tpa",w:-20},{t:"pub",k:"pub",w:-3,txt:"You broke your word: act on taxes for the ${nm}"}],may:[]}`;
  const h = words(g.run(`chxBodyH(${F},"")`)); assert.match(h, /Breaks your word ?:.*The group and the voters will hold it against you, strongly\./); assert.equal((h.match(/your word/g) || []).length, 1); assert.equal((h.match(/against you/g) || []).length, 1);
});

for (const c of CAREERS) test(`the quarter report names only choices that were made, and what the record says came of them: ${c.join(" ")}`, () => {
  const g = start(...c); let n = 0;
  for (let q = 0; q < 24; q++) {
    g.run("var QS0=qrSnap()"); g.run(next);
    const r = J(g, `(()=>{const a=saveText(),L=chxCame(QS0);return{same:a===saveText(),L:L.map(e=>{const s=e.sid!=null?G.sx.st.find(x=>x.id==e.sid):null;return{ask:e.ask,now:e.now,on:e.on,ok:!s||s.act.some(x=>x.q<=QS0.q)&&s.log.some(l=>l.q>QS0.q&&l.t.includes(e.now.slice(0,30)))}}),h:chxCameH(L)}})()`);
    assert.ok(r.same); assert.ok(r.L.length <= 4); assert.doesNotMatch(r.h, /undefined|NaN|— you/);
    for (const e of r.L) { n++; assert.ok(e.ok, JSON.stringify(e)); assert.ok(e.now && e.on && e.ask, JSON.stringify(e)); }
    for (const k of J(g, CARDS)) { if (!k.o.length) continue; const o = k.o[(q + +k.k.slice(2)) % k.o.length]; g.run(k.k[0] === "s" ? `sxDo(${k.k.slice(2)},"${o.id}")` : `inboxAct(${k.k.slice(2)},"${o.id}")`); }
  }
  assert.ok(n >= 6, `${n} lines in six years`);
});

test("every line about what an answer is for belongs to an answer the game still offers", () => {
  const g = load(), dir = path.join(__dirname, "../desktop-preview/src"), src = fs.readdirSync(dir).filter(f => f.endsWith(".js") && f !== "outlook.js").map(f => fs.readFileSync(path.join(dir, f), "utf8")).join("\n");
  const gone = J(g, "Object.keys(CXL)").filter(k => !k.endsWith(":~")).filter(k => { const [, kd, sub, id] = /^(\w+)\/(\w*):(.+)$/.exec(k); const has = src.includes(`{id:"${id}"`) || src.includes(`id:"${id}",`) || /^a_/.test(id) && src.includes(`id:"a_"+a`); return !has || !(g.run(`!!STY["${kd}"]`) || ["exec", "sto", "ask", "run", "bye", "camp", "lt", "ecn"].includes(kd)); });
  assert.deepEqual(gone, []);
});

test("money from the state reserve is the amount the story names, and power, employer and review stories have a line under every answer", () => {
  for (const off of [0, 1]) { const g = start("NC", "R", 5, off); for (let i = 0; i < 5; i++) g.run(next);
    const ids = J(g, `(()=>{const o={};G.S[G.home].res=1000;G.cap=4;sxRng(()=>{const j=enStart(G.S[G.home],"gas",.6,"util","demand");j.opp=.5;const m=members("SH").find(m=>!m.P),a={id:991,t:"Test Act",q:G.n.q-6,vy:[m.id],lg:{6:{ev:{n:1},du:-.1,dp:.1,dh:0}}};(G.snap=G.snap||[]).push(a);
      for(const[k,s]of[["plant",STY.plant.mk(j.id)],["ind",STY.ind.mk(G.sx.biz.find(b=>b.st==G.home)||sxNewBiz(G.home,1))],["grid",STY.grid.mk()],["agf",STY.agf.mk("S",G.ex.ag.S[0])],["audit",STY.audit.mk(a)]]){sxAsk(s,0);o[k]=s.id}});return o})()`);
    let paid = 0;
    for (const [k, id] of Object.entries(ids)) { const O = J(g, `sxAskOf(G.sx.st.find(s=>s.id==${id})).opts.filter(o=>!o.lock)`); assert.ok(O.length > 1, k);
      const T = O.map(o => { const r = J(g, `(()=>{const o=chxNow("s:${id}:${o.id}");return{h:chxBodyH(o,${JSON.stringify(o.l)}),w:o.why,res:((o.sure||[]).find(f=>f.t=="res")||{}).w}})()`), m = /\(\$([\d.]+) million\)/.exec(o.l);
        assert.ok(r.w, `${k}:${o.id} has no line`); if (m) { paid++; assert.ok(Math.abs(-r.res - +m[1]) <= 1, `${k}:${o.id} says ${m[1]}, the reserve moves ${r.res}`); } return words(r.h); });
      assert.equal(new Set(T).size, T.length, k); } 
    // The legislature sees the price but cannot draw on the reserve. Verify the locked quote against the actual charge in the governor's case.
    const self = J(g, `STY.ind.ask(G.sx.st.find(s=>s.id===${ids.ind})).opts.find(o=>o.id==="self")`);
    const price = /\(\$([\d.]+) million\)/.exec(self.l);
    assert.ok(price);
    assert.equal(+price[1], g.run("Math.round(G.S[G.home].pop*3+5)"));
    if (!off) {
      assert.match(self.lock,/only the governor/);
      const before = g.run("sxRes(G.home)");
      g.run(`sxDo0(${ids.ind},"self")`);
      assert.equal(g.run("sxRes(G.home)"),before);
      assert.equal(paid,0);
      g.run("G.off=1;syncSeat();setExec('gov',G.me)");
      const estimate=J(g,`chxNow("s:${ids.ind}:self").sure.find(e=>e.t==="res")`);
      assert.ok(Math.abs(-estimate.w - +price[1]) <= 1);
      g.run(`sxDo0(${ids.ind},"self")`);
      assert.ok(Math.abs(before-g.run("sxRes(G.home)")-Number(price[1])) < 1e-6);
      paid++;
    } else assert.ok(!self.lock);
    assert.ok(paid >= (off ? 3 : 1), `${paid} priced answers`); }
});

test("a card for an office you lost, or for a seat you just won back, closes on election day", () => {
  for (const [c, n] of [[["OH", "R", 6, 2], 8], [["OH", "R", 3, 0], 24], [["TX", "D", 9, 0], 24]]) { const g = start(...c); let elections = 0;
    for (let q = 0; q < n; q++) { g.run(next); if (g.run("G.n.q%4") === 0) elections++;
      assert.deepEqual(J(g, `G.inbox.filter(i=>i.st=="open"&&(i.k=="run"&&G.off>=0||i.k=="con"&&!i.sub&&G.off<0||i.k=="exec"&&i.sub!="cvote"&&i.sub!="ctarg"&&(!exLv()||exMessageLevel(i)&&exMessageLevel(i)!==exLv()))).map(i=>[G.n.q,i.k,i.sub||"",i.t])`), []);
      for (const k of J(g, CARDS)) { const o = k.o[(q + k.k.length + +k.k.slice(2)) % k.o.length]; if (o) g.run(k.k[0] === "s" ? `sxDo(${k.k.slice(2)},"${o.id}")` : `inboxAct(${k.k.slice(2)},"${o.id}")`); } }
    assert.ok(elections >= 1); }
});

test("the filing card says whether you are on the ballot, and when the next chance comes", () => {
  let n = 0;
  for (const c of [["TX", "D", 22], ["OH", "R", 3], ["MI", "D", 31]]) { const g = start(...c); g.run("G.off=-1;G.me.held=1;syncSeat();G.run='none'");
    for (let q = 0; q < 14; q++) { g.run(next); g.run(`if(G.off<0&&filingOpen()&&!G.inbox.some(i=>i.k=="run"&&i.yr==NEXTY()))post("run",{key:"run",yr:NEXTY(),t:"x",body:"",opts:[{id:"no",l:"x"}]});genFile()`);
      for (const id of J(g, `G.inbox.filter(i=>i.st=="open"&&i.k=="run"&&i.sub=="file").map(i=>i.id)`)) { n++;
        const yr = g.run(`G.inbox.find(i=>i.id==${id}).yr`), nx = g.run(`nextBallotYr("seat")`), t = o => words(g.run(`chxFillH("i:${id}:${o}",chxNow("i:${id}:${o}"),"")`)); assert.ok(nx > yr);
        for (const o of ["no", "~"]) { assert.match(t(o), new RegExp(`${yr} ballot\\. The next chance is the ${nx} election\\.`)); assert.doesNotMatch(t(o), /Nobody holds|nobody holds/); }
        if (g.run(`G.inbox.find(i=>i.id==${id}).opts.some(o=>o.id=="yes")`)) { assert.match(t("yes"), g.run("!!runPet()") ? /^You cannot run: you need/ : /ballot when filing closes/); g.run("G.cash=5000;for(let i=0;i<40&&runPet();i++){G.cap=4;balDrive(\"seat\")}"); assert.match(t("yes"), new RegExp(`Your name goes on the ${yr} ballot when filing closes`)); g.run("G.cash=0"); } } } }
  assert.ok(n >= 1);
});
test("no card in any office leaves every answer at the neutral line", () => {
  const bare = new Set();
  for (const [st, pt, sd, off] of [["TX", "D", 22, -1], ["PA", "D", 11, 1], ["CA", "D", 12, 2], ["FL", "R", 14, 3]]) { const g = start(st, pt, sd); g.run(off < 0 ? "G.off=-1;G.me.held=1;syncSeat()" : `G.off=${off};syncSeat();if(${off}<3)setExec(${off}==1?"gov":"pres",G.me);G.bud=OFFB[${off}]||0;G.me.held=1`); const seen = new Set();
    for (let q = 0; q < 16; q++) { g.run(next); for (const k of J(g, CARDS)) { if (!k.o.length) continue;
      if (!seen.has(k.kd)) { seen.add(k.kd); if (k.o.every(o => /^(Nobody holds it.*)?$/.test(words(g.run(`chxBodyH(chxNow(${JSON.stringify(k.k + ":" + o.id)}),${JSON.stringify(o.l)})`))))) bare.add(k.kd + ":" + k.o.map(o => o.id)); }
      const o = k.o[(q * 7 + k.k.length + +k.k.slice(2)) % k.o.length]; g.run(k.k[0] === "s" ? `sxDo(${k.k.slice(2)},"${o.id}")` : `inboxAct(${k.k.slice(2)},"${o.id}")`); } } }
  assert.deepEqual([...bare], []);
});
test("an answer that works today keeps its description when it would be missing under other hidden facts", () => {
  const g = start("OH", "R", 3), r = g.run(`(()=>{const real=chxTry;chxTry=(k,n)=>n===0?{length:0,map(){return[]},find(){},__proto__:Array.prototype}:null;CXC.clear();try{return chxStep("s:0:bill")===null&&CXC.get("s:0:bill").runs.length===1&&(chxStep("s:0:bill"),CXC.get("s:0:bill").runs.length===2)}finally{chxTry=real;CXC.clear()}})()`);
  assert.equal(r, true);
});
