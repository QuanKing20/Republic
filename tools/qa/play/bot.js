"use strict";
// A scripted player. It drives the game only through the same functions the interface calls (newGame, inboxAct, sxDo, setRun, intro, fund, tick ...),
// never by editing G, except in clearly labeled CONTROLLED scenarios (promotion to higher office) that exist because natural play cannot reach them in a test run.
const { load } = require("../../../tests/harness.js");
const D = require("../diag"), FN = require("../lab/funnel");

const OFFICES = { "-1": "Citizen", 0: "State House", 3: "State Senate", 4: "U.S. House", 5: "U.S. Senate", 1: "Governor", 2: "President" };
const norm = s => String(s || "").replace(/\$[\d.,]+\s?(million|billion|k|M|B)?/g, "$#").replace(/\d+(\.\d+)?/g, "#").replace(/\b[A-Z][a-z]+(\s[A-Z][a-z]+)+/g, "@").replace(/\s+/g, " ").trim().slice(0, 90);

class Bot {
  /** cfg: {st, pt, sd, start, se, nm, ix, pri}; opts: {label, controlled} */
  constructor(cfg, opts = {}) {
    this.cfg = { st: "OH", pt: "D", sd: 1, start: "office", se: "comp", nm: "QA Player", ix: -40, pri: ["edu", "hlt"], ...cfg };
    this.opts = opts; this.label = opts.label || "play"; this.controlled = !!opts.controlled;
    this.g = (opts.load || load)(); this.errors = []; this.seenErr = new Set(); this.col = new D.Collector();
    this.m = { quarters: 0, office: [], elections: [], bills: { filed: 0, enacted: 0, died: 0, tried: 0 }, decisions: { n: 0, multi: 0, kinds: {} }, idleSlots: 0, slotQuarters: 0, texts: [], actions: {}, reach: {}, ladder: {}, stuck: [] };
    this.trace = []; this.lastEn = null; this.lastOff = null;
    try { if (this.cfg.age) this.cfg.app = this.g.run(`lkRand(${+this.cfg.sd || 1},0)`); this.g.run("newGame(__qaData)",this.cfg); this.g.run("var __qaRender=render;render=function(){}"); }
    catch (e) { this.exception("newGame", e); this.dead = true; }
  }
  repro(extra) { return { ...this.cfg, start: this.cfg.start, label: this.label, controlled: this.controlled, ...(extra || {}) }; }
  get q() { try { return this.g.run("G.n.q"); } catch (e) { return -1; } }
  /** run game code; exceptions become findings (with the place they happened) and never stop the whole run */
  call(where, code, data) {
    try { return arguments.length===3?this.g.run(code,data):this.g.run(code); }
    catch (e) { this.exception(where, e); return undefined; }
  }
  exception(where, e) {
    if (this.quiet) return; // inside a what-if trial (lab/fork.js): the real career is judged, not the question asked about it
    const stack = String(e && e.stack || e).split("\n"), msg = String(e && e.message || e);
    const frame = (stack.find(l => /\w+\.js:\d+/.test(l)) || "").match(/(\w+\.js):(\d+)/);
    const key = (frame ? frame[1] : "?") + ":" + msg.slice(0, 60);
    const f = { check: "play.exception", key: where + "|" + key, system: "game code", sev: "high", title: "Unhandled exception while playing",
      expect: "No player action or quarter advance throws.", actual: `${where}: ${msg} (${stack.slice(1, 4).map(s => s.trim()).join(" <- ")})`,
      src: frame ? ["src/" + frame[1] + ":" + frame[2]] : [], fix: "Reproduce with the command below, add a regression test, guard the failing access.", cfg: this.repro(), q: this.q, label: this.label, extra: null };
    this.col.add([f]);
    this.errors.push(f);
  }
  state() { return this.call("state", `(()=>({q:G.n.q,off:G.off,run:G.run,cash:G.cash,cap:G.cap,max:slotMax(),camp:G.camp&&!G.camp.dead?G.camp.k:null,ph:G.camp&&!G.camp.dead?G.camp.ph:null,cit:G.me.cit||0,held:!!G.me.held,age:plAge(),yr:Y0(),nx:NEXTY()}))()`) || {}; }
  // ---------------------------------------------------------------- generic actions
  /** answer open inbox and story decisions with a policy (item) => option id or null */
  answerInbox(policy) {
    let done = 0;
    const items = this.call("openI", "openI().filter(i=>i.opts&&i.opts.length&&i.k!='sx').map(i=>({id:i.id,k:i.k,t:i.t,opts:i.opts.map(o=>o.id),lk:i.opts.filter(o=>o.lock).map(o=>o.id)}))") || [];
    for (const it of items.slice(0, 6)) { const pick = policy(it); if (!pick) continue; this.call("inboxAct "+it.k,"inboxAct(__qaData.id,__qaData.pick)",{id:it.id,pick}); this.decided(it.k, it.opts.length - it.lk.length); done++; }
    return done;
  }
  answerStories(policy) {
    let done = 0;
    for (let round = 0; round < 4; round++) {
      const ids = this.call("sxOpen", "sxOpen().filter(s=>s.pend&&s.sc==G.home).map(s=>s.id)") || []; let any = 0;
      for (const id of ids) {
        const ask = this.call("sxLiveAsk", `(()=>{const s=G.sx.st.find(x=>x.id==${id});const a=s&&sxLiveAsk(s);return a?{k:s.k,opts:a.opts.filter(o=>!o.lock).map(o=>o.id),all:a.opts.length}:null})()`);
        if (!ask || !ask.opts.length) continue; const pick = policy({ id, k: ask.k, opts: ask.opts }); if (!pick) continue;
        this.call("sxDo "+ask.k,"sxDo(__qaData.id,__qaData.pick)",{id,pick}); this.decided("sx." + ask.k, ask.opts.length); done++; any++;
      }
      if (!any) break;
    }
    return done;
  }
  decided(kind, n) { if (this.quiet) return; this.m.decisions.n++; if (n > 1) this.m.decisions.multi++; this.m.decisions.kinds[kind] = (this.m.decisions.kinds[kind] || 0) + 1; }
  act(name,code,...data){if(!this.quiet)this.m.actions[name]=(this.m.actions[name]||0)+1;return this.call(name,code,...data)}
  /** write and file a bill; returns true if filed */
  file(text, title) {
    const ok = this.call("draft", '(()=>{TXT=__qaData;if(typeof dfSplit=="function")dfSplit();tab="Draft";const n=G.bills.length+G.done.length;an();intro();return G.bills.length+G.done.length>n})()',(title?"Title: "+title+"\n":"")+text);
    this.m.bills.tried++; if (ok) this.m.bills.filed++; return !!ok;
  }
  /** work the votes on the player's own bills the way a player would: meet the nearest swing members, accept the fix that wins them, ask for a commitment, or trade.
   *  Uses only talk()/cvAct(); returns how many conversations were held. */
  negotiate(maxTalks = 3) {
    const targets = this.call("neg-scan", `(()=>{const o=[];for(const b of G.bills){if(b.sp.id!=0||b.req||b.st=="dead"||b.st=="law"||b.st=="exec")continue;const P=b.ver[b.ch]||b.p,bb=bv(b,P);
      const ok=m=>m&&!m.P&&!(b.cmt&&b.cmt[m.id]>0)&&(!G.met||G.met[m.id]!=G.n.q),gate=b.st=="committee"?who((cmte(b.ch,b.cm)||{}).chair):G.ld[b.ch]&&who(G.ld[b.ch].lead);
      if(ok(gate)&&gate.p!=G.me.p||ok(gate)&&V(gate,bb)<.3)o.push({bid:b.id,mid:gate.id,v:V(gate,bb),gate:1});
      const M=members(b.ch).filter(ok);const sc=M.map(m=>[m.id,V(m,bb)]).filter(x=>x[1]<=.3&&x[1]>-.9).sort((a,c)=>c[1]-a[1]).slice(0,${maxTalks});
      for(const x of sc)if(!o.some(y=>y.mid==x[0]&&y.bid==b.id))o.push({bid:b.id,mid:x[0],v:x[1]})}return o.slice(0,${maxTalks})})()`) || [];
    let n = 0;
    for (const t of targets) {
      if (this.call("neg-slot", "G.cap")<1) { const rel = this.call("neg-rel", `(who(${t.mid})||{}).rel||0`); if (rel < 30) break; }
      this.call("talk", `talk(${t.mid},${t.bid})`);
      const opts = this.call("cv", "G.cv&&G.cv.opts?G.cv.opts.map(o=>o.id):[]") || [];
      const pick = opts.find(o => o.startsWith("fix:")) || (opts.includes("ask") ? "ask" : null) || (opts.includes("callfav") ? "callfav" : null) || (opts.includes("trade") ? "trade" : null) || (opts.includes("tradepress") ? "tradepress" : null) || (opts.includes("thanks") ? "thanks" : null) || (opts.includes("leave") ? "leave" : null);
      if (pick) { this.act("negotiate:" + pick.split(":")[0], "cvAct(__qaData)",pick); this.m.neg = this.m.neg || { talks: 0, deals: 0 }; this.m.neg.talks++; if (pick.startsWith("fix:") || pick === "ask" || pick === "trade" || pick === "tradepress" || pick === "callfav") this.m.neg.deals++; n++; }
      this.call("cvclose", "G.cv=null");
    }
    return n;
  }
  /** do what the game itself says is missing for ballot access (petition signatures, filing fee) until `legal(key).ok`; returns {ready, bad}.
   *  Readiness is asked of the game (legal/balRoute): signature counts live in different places for a State House seat (G.me.gr.sig) and other offices (G.me.pet). */
  prepare(key) {
    return this.call("prepare", `(()=>{const K=__qaData;let guard=0,l=legal(K);
      while(!l.ok&&G.cap>=1&&guard++<4){const r=balRoute(K),b=r&&r.b||{};
        if(b.fee&&G.cash<b.fee&&(!b.sig||(r.have||0)>=b.sig*0.8||G.cash>=b.fee*0.5)){fund()}else if(b.sig&&!r.ok){balDrive(K)}else if(b.fee&&G.cash<b.fee){fund()}else break;
        l=legal(K)}
      return{ready:!!l.ok,bad:l.items.filter(i=>!i.ok).map(i=>i.t)}})()`,key);
  }
  /** run for the next office up the ladder if legally open now */
  climb(order = ["pres", "gov", "uss", "ush", "ss", "seat"]) {
    const r = this.call("climb", "(()=>{const nx=NEXTY();for(const k of __qaData){const a=avail(k,nx);if(a.ok&&!eligP(k)&&filingOpen()){const was=G.run;setRun(k);return{k,ok:G.camp&&!G.camp.dead&&G.camp.k==k}}}return null})()",order);
    if (r) this.act("declare:" + r.k, "0");
    return r;
  }
  /** advance one quarter; a throw inside tick leaves the game half-updated, so the run stops there (later findings would only be consequences) */
  tick() { const s = this.state(); if (s.max) { this.m.slotQuarters++; this.m.idleSlots += Math.max(0, s.cap || 0) / s.max; } const before = this.errors.length; this.call("tick", "tick(1)"); if (this.errors.length > before) { this.crashed = true; return; } this.after(); }
  // ---------------------------------------------------------------- measurement after every quarter
  after() {
    const s = this.state(); this.m.quarters++;
    const lvl = s.off === undefined ? "?" : s.off;
    if (this.lastOff !== lvl) { this.m.office.push({ q: s.q, off: lvl, name: OFFICES[lvl] }); if (!(lvl in this.m.reach)) this.m.reach[lvl] = s.q; this.lastOff = lvl; }
    const en = this.call("en", "G.en&&{yr:G.en.yr,pl:G.en.pl,w:G.en.w,k:G.en.k,t:G.en.title,none:G.en.none,seen:G.en.seen}");
    if (en && en.yr && (!this.lastEn || this.lastEn.yr !== en.yr || this.lastEn.k !== en.k)) { this.lastEn = en; if (en.pl) this.m.elections.push({ yr: en.yr, office: en.k, title: en.t, won: en.w === this.cfg.nm, q: s.q }); if (!en.seen) this.call("enClose", "(()=>{try{enSkip();enClose()}catch(e){}})()"); }
    // opportunity tracking for the ladder (is each rung ever open, and why not)
    const lad = this.call("ladder", `(()=>{const o={};for(const k of ["seat","ss","ush","uss","gov","pres"]){let a,l;try{a=avail(k,NEXTY());l=legal(k)}catch(e){continue}let v=null;try{v=viab(k).s}catch(e){}o[k]={ok:!!a.ok,legal:!!l.ok,v,why:a.ok?(l.ok?"":l.bar||""):a.why||""}}return o})()`) || {};
    for (const [k, v] of Object.entries(lad)) { const L = this.m.ladder[k] || (this.m.ladder[k] = { open: 0, legal: 0, seen: 0, why: {} }); L.seen++; if (v.ok) L.open++; if (v.ok && v.legal) L.legal++; if (v.v != null) { L.vmax = Math.max(L.vmax || 0, v.v); if (v.v >= 0.65 && L.ready === undefined) L.ready = s.q; }
      if (!v.ok || !v.legal) { const w = norm(v.why || "n/a").slice(0, 70); L.why[w] = (L.why[w] || 0) + 1; } }
    FN.record(this.m, this.quiet ? null : this.call("funnel", FN.READ, FN.READ_DATA));
    // texts for the repetition measure
    const t = this.call("texts", `(()=>{const o=[];for(const i of G.inbox.filter(x=>x.q==G.n.q))o.push('inbox:'+i.k+':'+i.t,'inbox-body:'+i.k+':'+i.body);for(const n of G.news.slice(0,8))if(n.q==dt())o.push('news:'+n.h);return o})()`) || [];
    for (const x of t) this.m.texts.push(norm(x));
  }
  /** end-of-run: law results and bill outcomes */
  finish() {
    const b = this.call("bills", "(()=>{const d=G.done.concat(G.arch||[]).filter(b=>b.sp&&b.sp.id==0&&!b.req);return{enacted:Math.max((G.me.acc||[]).length,d.filter(b=>b.st=='law').length),died:d.filter(b=>b.st=='dead').length,live:G.bills.filter(b=>b.sp&&b.sp.id==0).length}})()");
    if (b) { this.m.bills.enacted = b.enacted; this.m.bills.died = b.died; this.m.bills.live = b.live; }
    const seen = new Map(); for (const t of this.m.texts) seen.set(t, (seen.get(t) || 0) + 1);
    const total = this.m.texts.length, uniq = seen.size, top = [...seen].sort((a, b) => b[1] - a[1]).slice(0, 5);
    this.m.repeat = { total, unique: uniq, ratio: total ? +(uniq / total).toFixed(3) : 1, top }; delete this.m.texts;
    this.m.finalOffice = this.lastOff; this.m.slotUse = this.m.slotQuarters ? +(1 - this.m.idleSlots / this.m.slotQuarters).toFixed(2) : 0;
  }
}
module.exports = { Bot, OFFICES, norm };
