"use strict";
// Political intelligence for the automated player (QA laboratory).
//
// The scripted strategies file whatever bill their rotation reaches and then hope. This module instead reads the game's own
// model before acting, the way an experienced player would with the Drafting desk, the whip count, the committee list and
// the conversations:
//   1. Objectives — before a bill is filed, every candidate provision is parsed and scored on whether it can actually move:
//      committee chair, committee majority (with the engine's own compromise), floor majority, the other chamber, and the
//      executive's veto test. "Passable today" outweighs an attractive but doomed policy.
//   2. Persuasion — the bill's path is read stage by stage and the next meeting is chosen from the members whose vote is
//      actually in play (closest to flipping), not from a fixed list. Compromises come from the game's own `fix:` offers.
//   3. Coalition — co-sponsors, chosen witnesses and public pressure are used before a vote is requested.
//   4. Learning — a failed bill's recorded reason (`b.why`) becomes a penalty on that exact text and a preference for the
//      gate that failed, so the same mistake is not filed again.
//   5. Money — campaign and office cash are kept above a reserve; nothing is bought that the account cannot cover.
//
// Everything runs through the interface's own functions (parse, whip, talk, cvAct, cosAsk, setWit, rally, fund, adBuy...).
// Reads are pure: nothing here writes game state except by calling those player actions. No random numbers are used, so a
// career remains reproducible from its seed.

// Candidate policy text. Each is ordinary drafting-desk language; the parser decides what is legal where. Amounts are
// modest because an unaffordable bill cannot pass a chamber that must balance its budget.
const TEXTS = [
  ["Classroom Funding Act", "Spend $40 million on education."],
  ["School Investment Act", "Spend $90 million on education."],
  ["Health Access Act", "Spend $45 million on health care."],
  ["Rural Clinics Act", "Spend $90 million on health care."],
  ["Roads and Bridges Act", "Spend $50 million on roads."],
  ["Transit Renewal Act", "Spend $110 million on roads."],
  ["Housing Supply Act", "Spend $35 million on housing."],
  ["Affordable Homes Act", "Spend $70 million on housing."],
  ["Family Support Act", "Spend $40 million on welfare."],
  ["Child and Family Act", "Spend $80 million on welfare."],
  ["Sales Tax Relief Act", "Cut sales tax by 0.3 points."],
  ["Sales Tax Adjustment Act", "Raise sales tax by 0.2 points."],
  ["Income Tax Relief Act", "Cut income tax by 0.5 points."],
  ["Income Tax Adjustment Act", "Raise the income tax by 0.5 points."],
  ["Small Business Tax Act", "Cut corporate tax by 1 point."],
  ["Corporate Responsibility Act", "Raise corporate tax by 1 point."],
  ["Property Tax Relief Act", "Cut property tax by 0.15 points."],
  ["Fair Wage Act", "Increase the minimum wage by $1."],
  ["Permit Reform Act", "Loosen business regulation by 1 point."],
  ["Building Safety Act", "Tighten business regulation by 1 point."],
];

const j = x => JSON.stringify(x);
const num = (x, d = 2) => +Number(x).toFixed(d);

/** One read of every candidate bill against the real model: committee, floor, other chamber and the executive. */
function SCAN() {
  return `(()=>{const ch=pch()||introOpts()[0];if(!ch)return{ch:null,cands:[]};const h=G.S[G.home],ld=G.ld[ch],M=members(ch),fed=FEDQ(ch),out=[],executive=G.off===1||G.off===2,sponsor=executive?(ld.maj===G.me.p?ld.lead:ld.min):0;
   const oth=(c)=>c=="USH"?"USS":c=="USS"?"USH":c=="SH"&&G.sen.length?"SS":c=="SS"?"SH":null;
   for(const[nm,text] of ${j(TEXTS)}){
    let r;try{r=parse(text,h,fed)}catch(e){continue}
    if(!r.P.length||r.bad.length||liveTwin(ch,r.P))continue;
    const b={id:-1,t:nm,p:r.P,sp:{id:sponsor,p:G.me.p},i:bi(r.P),def:stat(h,r.P)/rev(h),ch,ver:{}};b.ver[ch]=b.p;
    const bb=bv(b,b.p),w=whip(b,ch);
    const C=cmte(ch,commOf(b)),cm=C.mem.map(who).filter(m=>m&&!m.P),need=Math.floor(cm.length/2)+1,cmY=cm.filter(m=>V(m,bb)>0).length;
    let cmF=cmY,cpx=0;if(cmY<need){const c=compromise(b,b.p,cm,need);cmF=yesN(cm,b,c.P);cpx=c.names.length}
    const chair=who(C.chair),cOk=!!chairOK(chair,b,0),cV=chair&&!chair.P?+V(chair,bb).toFixed(2):0;
    const L=who(ld.lead),lv=L&&!L.P?+V(L,bb).toFixed(2):0,maj=M.filter(m=>m.p==ld.maj&&!m.P),ym=maj.filter(m=>V(m,bb)>0).length/Math.max(1,maj.length);
    const sched=lv>-.1&&ym>=.5?1:0;
    // the same test in the other chamber (a bill that dies there wasted the session) and at the executive's desk
    const o=oth(ch);let p2=1,oY=0,oT=0;if(o&&members(o).length){const M2=members(o),ld2=G.ld[o];const w2=M2.filter(m=>!m.P&&V(m,bb)>0).length/Math.max(1,M2.filter(m=>!m.P).length);const L2=who(ld2.lead);const lv2=L2&&!L2.P?V(L2,bb):0;oY=M2.filter(m=>!m.P&&V(m,bb)>0).length;oT=M2.length;p2=lv2>-.1&&w2>=.5?1:0}
    let veto=0;try{const x=fed?G.prs:G.gov;if(x&&vetoes(x,b,bb))veto=1}catch(e){}
    const x2=bx(bb),iss=[...x2.iss],sal=iss.reduce((a,k)=>a+((G.sal||{})[k]||0),0);
    let bel=0;try{bel=beliefTerm(G.me,x2.pv)[0]||0}catch(e){}
    out.push({nm,text,ch,executive,def:+b.def.toFixed(4),y:w.yy,tot:w.tot,cmY,cmF,cmTot:cm.length,need,cpAmend:cpx,chairOk:cOk?1:0,chairV:cV,chairTxt:chair?chair.nm:"",
     leaderV:lv,ym:+ym.toFixed(2),sched,sal:+sal.toFixed(2),plat:(G.plat||[]).filter(k=>iss.includes(k)).length,dist:iss.includes(G.me.cat)?1:0,bel:+bel.toFixed(2),issues:iss,
     p2,oY,oT,veto,cmName:C.nm,chairId:chair?chair.id:0,chairRel:chair&&!chair.P?relOf(chair):0});
   }return{ch,cands:out,tot:M.length,needFloor:Math.floor(M.length/2)+1,cmName:G.cm&&G.cm[ch]?G.cm[ch].length:0}})()`;
}

/** Rank candidates by whether they can become law, then by what they do for this member's district and platform. */
function rank(scan, penalty) {
  const pen = penalty || {};
  return (scan.cands || []).map(c => {
    const floorPass = c.y > c.tot / 2;
    const committeePass = c.cmF >= c.need;
    const pass = c.chairOk && committeePass && floorPass && c.sched ? 1 : 0;
    const allChambers = pass && c.p2 ? 1 : 0;
    const sig = c.issues.slice().sort().join(",") + "|" + Math.round(c.def * 1000);
    const near = c.chairOk && committeePass ? (c.y / c.tot) : Math.min(c.chairOk, c.cmF / c.need) * 0.6;
    const score = 120 * allChambers + 40 * pass + 30 * near + 14 * c.chairOk + 8 * c.cmF / Math.max(1, c.need) +
      6 * c.sched + 3 * c.sal + 5 * c.plat + 1.5 * c.dist + 2 * c.bel - 25 * Math.max(0, c.def) - 12 * c.veto -
      (pen[sig] || 0) - (pen[c.text] || 0);
    return { ...c, sig, pass: !!pass, feasible: !!(c.chairOk && committeePass), score: num(score) };
  }).sort((a, b) => b.score - a.score || (a.text < b.text ? -1 : 1));
}

/** What the player's own live bills look like right now: stage, gate, momentum and the count that is still missing. */
function BILLS() {
  return `(()=>{const out=[];for(const b of G.bills){if(b.sp.id!=0||b.req||b.st=="dead"||b.st=="law")continue;
   const ch=b.ch,P=b.ver[ch]||b.p,bb=bv(b,P),M=members(ch),ld=G.ld[ch],C=b.cm?cmte(ch,b.cm):null,chair=C?who(C.chair):null;
   const cm=C?C.mem.map(who).filter(m=>m&&!m.P):[],need=Math.floor(cm.length/2)+1,w=whip(b,ch);
   const L=who(ld.lead),lv=L&&!L.P?+V(L,bb).toFixed(2):0,maj=M.filter(m=>m.p==ld.maj&&!m.P),ym=maj.filter(m=>V(m,bb)>0).length/Math.max(1,maj.length);
   const iss=[...bx(bb).iss];
   out.push({id:b.id,t:b.t,ch,st:b.st,att:+(b.att||0).toFixed(2),age:b.age||0,hn:b.hn||0,hd:b.hd||0,iss,cmY:cm.filter(m=>V(m,bb)>0).length,cmTot:cm.length,need,
    chairOk:chair&&!chair.P?!!chairOK(chair,b,0):false,chairId:chair?chair.id:0,chairNm:chair?chair.nm:"",chairRel:chair&&!chair.P?relOf(chair):0,
    leaderV:lv,ym:+ym.toFixed(2),sched:lv>-.1&&ym>=.5?1:0,y:w.yy,n:w.n,u:w.u,tot:w.tot,needFloor:w.need,cos:(b.cos||[]).length,wit:(b.wit||[]).length,
    fv:b.fv||0,ver:P})}return out})()`;
}

/** Committee and floor members whose vote is genuinely in play, with the reason (a visible objection, not a hidden term). */
function TARGETS(bid) {
  return `(()=>{const b=G.bills.find(x=>x.id==${+bid}),m0=[];if(!b)return m0;const ch=b.ch,P=b.ver[ch]||b.p,bb=bv(b,P),C=b.cm?cmte(ch,b.cm):null;
   const pool=(C&&["committee"].includes(b.st)?C.mem.map(who):members(ch)).filter(m=>m&&!m.P&&m.id!=0);
   for(const m of pool){if(G.met&&G.met[m.id]==G.n.q)continue;const v=V(m,bb);if(!(v>-.92&&v<.4))continue;
    let o=null,fx=[];try{o=objOf(m,b,P);fx=fixesFor(m,b,P,o&&o.key).slice(0,2).map(f=>({id:f.a.id,l:f.a.l,ok:f.ok?1:0,gain:+f.gain.toFixed(2)}))}catch(e){}
    const trade=G.bills.some(x=>x.sp.id==m.id&&x.st!="dead"&&x.st!="law"),act=fx.some(f=>f.ok)||v>.45||trade;
    m0.push({id:m.id,nm:m.nm,p:m.p,fac:FNAME(m.fac),rel:relOf(m),v:+v.toFixed(2),oty:o?o.txt:"",fixes:fx,trade:trade?1:0,act:act?1:0})}
   m0.sort((a,c)=>(c.act-a.act)||Math.abs(a.v)-Math.abs(c.v)||a.id-c.id);return m0.slice(0,6)})()`;
}

/** Campaign budget reality: what an advertisement or field operation for this race costs. */
function COSTS() {
  return `(()=>{const C=G.camp&&!G.camp.dead?G.camp:null,k=C?C.k:"seat";let ad=0,field=0;
   if(C&&typeof adAmt==="function")ad=adAmt(C,0,"nat");
   if(C&&typeof fieldOffer==="function"&&C.cs?.[G.me.id])field=fieldOffer(C,C.cs[G.me.id],0).cost;
   return{k,ph:C?C.ph:null,cash:G.cash,ad,field,slots:G.cap}})()`;
}

class Brain {
  constructor(bot) { this.b = bot; this.penalty = {}; this.lessons = []; this.seen = new Set(); this.q = -1; this.blocked = {}; }
  scan() { return rank(this.b.call("intel.scan", SCAN()) || { cands: [] }, this.penalty); }
  bills() { return this.b.call("intel.bills", BILLS()) || []; }

  /** Read a failed bill once, name the cause, and remember not to file that text again for a while. */
  observe() {
    const b = this.b, q = b.q;
    if (q !== this.q) { this.q = q; this.blocked = {}; }
    const dead = b.call("intel.dead", `(()=>G.done.concat(G.arch||[]).filter(x=>x.sp&&x.sp.id==0&&!x.req&&x.st=="dead"&&x.end!=null&&G.n.q-x.end<2).map(x=>({id:x.id,t:x.t,why:x.why||"",p:x.p||[],def:x.def||0})))()`) || [];
    for (const d of dead) {
      if (this.seen.has(d.id)) continue; this.seen.add(d.id);
      const why = String(d.why), cause = /Stalled in the|Never reached the floor/.test(why) ? "stall" : /Committee (tied|voted)/.test(why) ? "committee" :
        /cloture|filibuster/i.test(why) ? "filibuster" : /Veto sustained/.test(why) ? "veto" : /floor/.test(why) ? "floor" : "other";
      const lesson = { q, t: d.t, cause, why: why.slice(0, 200) };
      // A bill that never reached a hearing was a choice of objective, not a weakness in the text: stop filing that text.
      this.penalty[d.t] = (this.penalty[d.t] || 0) + (cause === "stall" ? 90 : cause === "committee" ? 40 : cause === "floor" ? 25 : 15);
      this.lessons.push(lesson);
    }
    b.m.lessons = this.lessons.slice(-8);
    return dead.length;
  }

  /** Answer open decisions, avoiding promises the member cannot keep (pledges to groups they will not follow up). */
  // A promise that costs nothing this quarter but is collected later (a constituent pledge, a group pledge) is taken only
  // when the member can plausibly deliver: it is a real commitment tracked by the game, not a free popularity button.
  decide(max = 4) {
    const b = this.b, lawmaker = [0, 3, 4, 5].includes(b.state().off), AFF = ["yes", "go", "accept", "mend", "reach", "call", "ok", "swap", "y", "help", "talk"];
    let n = 0;
    const items = b.call("openI", "openI().filter(i=>i.opts&&i.opts.length&&i.k!='sx').map(i=>({id:i.id,k:i.k,t:i.t,opts:i.opts.map(o=>o.id),lk:i.opts.filter(o=>o.lock).map(o=>o.id)}))") || [];
    for (const it of items.slice(0, max)) {
      const ok = it.opts.filter(o => !(it.lk || []).includes(o));
      if (!ok.length) continue;
      const binding = o => (it.k === "con" || it.k === "grp") && o === "pledge" || it.k === "ask" && (o === "yes" || o === "swap") && /back/.test(it.t) && !lawmaker;
      const free = ok.filter(o => !binding(o));
      const list = free.length ? free : ok;
      const pick = AFF.find(x => list.includes(x)) || list[0];
      b.call("inboxAct " + it.k, "inboxAct(__qaData.id,__qaData.pick)",{id:it.id,pick}); b.decided(it.k, list.length); n++;
    }
    n += b.answerStories(it => ["speak", "coal", "press", "walk", "vol", "party", "adv", "proj", "inc", "end", "plan", "disc", "meet", "g1", "g2", "ed", "door", "fund", "hit", "pos"].find(x => it.opts.includes(x)) || it.opts.find(o => o !== "ign") || it.opts[0]);
    return n;
  }

  /** File the most achievable bill, not the most attractive one. Returns the chosen candidate or null. */
  file(opts = {}) {
    const b = this.b, s = b.state();
    if (s.off < 0 || s.off === 2) return null;
    const live = this.bills();
    if (live.length >= (opts.maxLive || 2)) return null;
    const ch = b.call("pch", "pch()");
    if (!ch) return null;
    const fed = ch === "USH" || ch === "USS";
    const cands = this.scan();
    if (!cands.length) return null;
    // Portfolio: keep one bill alive on the member's own ground (district concern or platform promise) even if it only reaches
    // a hearing, and one that can actually become law. A member who files only other people's priorities has no record of
    // their own; a member who files only their priorities passes nothing.
    const plat = b.call("intel.plat", "G.plat||[]") || [], cat = b.call("intel.cat", "G.me.cat") || "";
    const own = live.filter(x => (x.iss || []).some(k => plat.includes(k) || k === cat));
    const parked = own.length > 0;
    const chosen = (!parked ? cands.find(c => c.feasible && (c.plat > 0 || c.dist > 0)) : null) || cands.find(c => c.pass) || cands.find(c => c.feasible) || null;
    if (!chosen) return null;
    const title = (fed ? "[Federal] " : "") + chosen.nm;
    if (this.b.call("intel.dup", "(()=>{const r=parse(__qaData.text,G.S[G.home],__qaData.fed);return !!liveTwin(pch(),r.P)})()",{text:chosen.text,fed:!!fed})) return null;
    const ok = b.file(chosen.text, title);
    if (ok) b.m.intel = Object.assign(b.m.intel || {}, { filed: (b.m.intel?.filed || 0) + 1, lastChoice: chosen.text, lastPassable: chosen.pass });
    return ok ? chosen : null;
  }

  /** The next best action on the player's own bills: chair first, then committee swing votes, witnesses, co-sponsors. */
  work(max = 2, budget = true) {
    const b = this.b; let done = 0;
    const bills = this.bills().sort((x, y) => (y.st === "calendar" ? 1 : 0) - (x.st === "calendar" ? 1 : 0) || y.y - x.y);
    for (const bill of bills.slice(0, 2)) {
      if (done >= max) break;
      const cap = () => b.call("cap", "G.cap") || 0;
      if (cap() < 1) break;
      // a hearing that has not happened yet: make sure the witnesses help rather than hurt
      if (bill.st === "committee" && !bill.hn && bill.wit === 0) {
        const ids = b.call("intel.wit", `(()=>{const bl=G.bills.find(x=>x.id==${bill.id});if(!bl)return[];const V0=bl.ver[bl.ch]||bl.p;return witCands(bl,V0).filter(w=>w.side>=0).sort((p,q)=>q.pow-p.pow).map(w=>w.id).slice(0,2)})()`) || [];
        for (const id of ids) b.call("setWit", "setWit(__qaData.bid,__qaData.id)",{bid:bill.id,id});
        if (ids.length) { b.m.intel = Object.assign(b.m.intel || {}, { wit: ((b.m.intel && b.m.intel.wit) || 0) + 1 }); done++; }
      }
      // committee: the chair's gavel is the first gate; then the members whose vote is in play
      if (bill.st === "committee") {
        const t = this.targets(bill.id).filter(x => x.act);
        const chair = t.find(x => x.id === bill.chairId) || null;
        if (!bill.chairOk && chair) { done += this.meet(chair, bill.id); continue; }
        const swing = t.find(x => x.id !== bill.chairId && x.fixes.some(f => f.ok)) || t.find(x => x.id !== bill.chairId);
        if (swing) { done += this.meet(swing, bill.id); continue; }
      }
      if (bill.st === "calendar" && bill.y <= bill.needFloor) {
        const t = this.targets(bill.id).filter(x => x.act);
        const swing = t.find(x => x.fixes.some(f => f.ok)) || t[0];
        if (swing) { done += this.meet(swing, bill.id); continue; }
      }
      // coalition: one co-sponsor while there is room, and public pressure when momentum fades
      if (bill.cos < 4 && cap() >= 1 && done < max) {
        const c = b.call("intel.cos", `(()=>{const bl=G.bills.find(x=>x.id==${bill.id});if(!bl)return null;const C=cosCands(bl).filter(x=>x.ok);const x=C[0];return x?{id:x.m.id,nm:x.m.nm}:null})()`);
        if (c) { b.call("cosAsk", `cosAsk(${bill.id},${c.id})`); done++; continue; }
      }
      if (bill.att < 0.3 && (b.state().cash || 0) >= 8 && cap() >= 1) { b.act("rally", `rally(${bill.id})`); done++; }
    }
    return done;
  }

  targets(bid) { return this.b.call("intel.targets", TARGETS(bid)) || []; }

  /** Hold one conversation and take the best offer the game makes (a fix that flips them, a commitment, or a trade). */
  meet(t, bid) {
    const b = this.b;
    if (!t) return 0;
    if (this.blocked["t" + t.id] === this.q) return 0;
    b.call("talk", `talk(${t.id},${bid})`);
    const cv = b.call("cv", "G.cv&&{opts:G.cv.opts.map(o=>o.id),v:G.cv.v,obj:G.cv.obj&&G.cv.obj.k}") || { opts: [] };
    const opts = cv.opts || [];
    let pick = opts.find(o => o.startsWith("fix:")) || (opts.includes("ask") ? "ask" : null) || (opts.includes("trade") ? "trade" : null) || (opts.includes("thanks") ? "thanks" : null) || (opts.includes("leave") ? "leave" : null);
    if (!pick) { b.call("cvclose", "G.cv=null"); this.blocked["t" + t.id] = this.q; return 0; }
    const before = b.call("intel.deals", "G.dl.filter(d=>d.st=='open').length") || 0;
    b.act("meet:" + pick.split(":")[0], "cvAct(__qaData)", pick);
    const after = b.call("intel.deals", "G.dl.filter(d=>d.st=='open').length") || 0;
    b.m.intel = Object.assign(b.m.intel || {}, { meetings: ((b.m.intel && b.m.intel.meetings) || 0) + 1 });
    if (after > before) b.m.intel.deals = (b.m.intel.deals || 0) + (after - before);
    b.call("cvclose", "G.cv=null");
    this.blocked["t" + t.id] = this.q;
    return 1;
  }

  /** Money discipline: a reserve for the next campaign, and no purchase the account cannot cover. */
  finance(target) {
    const b = this.b, s = b.state(), cap = b.call("cap", "G.cap") || 0;
    if (cap < 1) return 0;
    const C = b.call("intel.costs", COSTS()) || { cash: 0, ad: 0 };
    const reserve = target != null ? target : (s.camp ? Math.max(20, C.ad * 1.4) : 45);
    if (s.cash < reserve) { b.act("fund", "fund()"); return 1; }
    return 0;
  }

  /** Spend a campaign's slots when the spending can still matter: advertising halves every quarter, so an ad six quarters
   * before the vote is money thrown away. Off-season money goes into fundraising and the persistent work (debate
   * preparation, organizing), and the account keeps a reserve. */
  campaign(max = 2) {
    const b = this.b, s = b.state();
    if (!s.camp) return 0;
    const cap = () => b.call("cap", "G.cap") || 0;
    if (cap() < 1) return 0;
    const info = b.call("intel.camp", `(()=>{const C=G.camp&&!G.camp.dead?G.camp:null;return C?{yr:C.yr,y0:Y0(),q:G.n.q,ph:C.ph,k:C.k}:null})()`) || {};
    const C = b.call("intel.costs", COSTS()) || { cash: 0, ad: 0 };
    const ad = Math.max(1, C.ad || 1), qy = info.q == null ? 0 : info.q % 4, near = info.yr === info.y0 && qy >= 1;
    // money first: an election year needs a war chest, and no purchase may break the reserve
    const floor = near ? ad * 1.5 : Math.max(20, ad * 1.2);
    if (C.cash < floor) { b.act("fund", "fund()"); return 1; }
    let done = 0;
    // Count a purchase only when money moved, and a visit only when a slot was used.
    const buy = (name, action) => {
      if (done >= max) return;
      const before = b.call("campaign cash", "G.cash");
      b.act(name, action);
      if (b.call("campaign cash", "G.cash") < before) done++;
    };
    const visit = (name, action) => {
      const before = cap();
      if (done >= max || before < 1) return;
      b.act(name, action);
      if (cap() < before) done++;
    };
    if (near) {
      if (C.cash >= ad * 1.2) buy("adBuy", 'adBuy("rec",0)');
      visit("outreach", "outreach()");
      if (C.field > 0 && b.call("campaign cash", "G.cash") >= C.field) buy("fieldBuy", "fieldBuy(0)");
    } else {
      visit("prepDebate", "prepDebate()");
      visit("outreach", "outreach()");
    }
    return done;
  }

  /** With no achievable bill, spend the quarter on the capital a later bill needs: a call round, a mentor, a caucus. */
  network() {
    const b = this.b; if ((b.call("cap", "G.cap") || 0) < 1) return 0;
    const n = b.call("intel.net", `(()=>{try{if(typeof wrRound=="function"&&G.n.q%2==0){wrRound();return"round"}
      const A=G.me.al||{};if(!A.mt&&typeof mtCands==="function"){const c=mtCands()[0];if(c){mtAsk(c.m.id);return"mentor"}}
      if(A.mt&&A.mt.mq!=G.n.q&&typeof mtMeet=="function"){mtMeet();return"meet"}
      if(typeof cauJoin==="function"&&(G.cau||[]).length){const c=G.cau.find(x=>!x.mem.includes(0)&&who(x.lead)&&who(x.lead).rel>=8);if(c){cauJoin(c.id);return"caucus"}}
      return ""}catch(e){return ""}})()`);
    if (n) b.m.intel = Object.assign(b.m.intel || {}, { network: ((b.m.intel && b.m.intel.network) || 0) + 1 });
    return n ? 1 : 0;
  }

  /** Run for the next office the game's own checklist says is reachable: ballot access first, then declare. */
  climb(order) {
    const b = this.b, s = b.state();
    if (s.off < 0 && !s.cit) return null;
    const NEXT = order || ({ "-1": ["seat"], 0: ["ss", "ush", "gov"], 3: ["uss", "ush", "gov"], 4: ["uss", "gov", "pres"], 5: ["pres"], 1: ["uss", "pres"] }[s.off] || []);
    if (s.camp) return null;
    for (const k of NEXT) {
      const ok = b.call("cand", "(()=>{const k=__qaData,a=avail(k,NEXTY());let r={ok:false};try{r=ready(k)}catch(e){}return a.ok&&!eligP(k)&&filingOpen()&&r.ok&&viab(k).s>=.6})()",k);
      if (!ok) continue;
      const p = b.prepare(k) || {}; if (!p.ready) continue;
      const r = b.climb([k]); if (r && r.ok) return k;
    }
    return null;
  }
}

/** The brain for one bot, created on first use (a career has exactly one). */
function of(bot) { return bot.__brain || (bot.__brain = new Brain(bot)); }

module.exports = { Brain, of, TEXTS, SCAN, BILLS, TARGETS, rank };
