"use strict";
// Out of office the person who beat you stays a character: named, with a real record, and a way to work against or with them.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
// Use an uphill district for the required loss. The multi-seed sample below retains competitive districts.
function lostGame(sd = 7, soft = false) {
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:${sd},nm:"QA",start:"office",age:40${soft ? "" : ',se:"up"'}});G.intro=0;MN.on=0`);
  for (let q = 0; q < 30 && !g.run("G.off<0"); q++) { g.run("tick()"); try { g.run("if(G.en&&!G.en.seen){enSkip();enClose()}"); } catch (e) {} }
  if (soft && !g.run("G.off<0")) return null; // a seed whose career keeps its seat has no rival to check; the loop below requires enough that lose
  assert.ok(g.run("G.off<0"), "the career lost its seat");
  for (let q = 0; q < 2; q++) g.run("tick()");
  return g;
}
const ask = g => J(g, `(()=>{const s=sxOpen().find(x=>x.k=="out");if(!s)return null;const a=sxLiveAsk(s);return {body:a.body,opts:a.opts.map(o=>({id:o.id,l:o.l,lock:o.lock||"",g:o.g||""})),sid:s.id}})()`);
test("losing a race names the winner as the rival, and the comeback desk says who holds the seat and what filing lacks", () => {
  const g = lostGame();
  const nem = J(g, "G.me.nem");
  assert.ok(nem && nem.id != null && nem.k, "rival recorded: " + JSON.stringify(nem));
  const a = ask(g);
  assert.ok(a, "the comeback decision exists");
  const nm = g.run(`who(${nem.id}).nm`);
  assert.match(a.body, new RegExp(nm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ".* holds the .*seat you lost"));
  assert.match(a.body, /(Filing|Rematch for .+, filing) for \d{4}: /);
  assert.doesNotMatch(a.body, /seat seat/);
  assert.ok(a.opts.some(o => o.id === "rv_meet" && ["Your rival", "What fits now"].includes(o.g)), "meeting the rival is offered, under its own heading or among the three that fit now");
});
test("pointing to the rival's record needs a real vote to point to, and cites it", () => {
  const g = lostGame();
  assert.ok(ask(g).opts.find(o => o.id === "rv_press").lock, "no record yet: locked with a reason");
  g.run(`(()=>{const m=who(G.me.nem.id);G.done.push({id:99001,t:"Schools Act",sp:{id:123456,p:"D"},st:"law",ch:"SH",p:[],ver:{},lvl:"S"});m.vr=[[G.n.q,99001,0,"Schools Act"]]})()`);
  const o = ask(g).opts.find(o => o.id === "rv_press");
  assert.equal(o.lock, "", "unlocked once there is a vote");
  assert.match(o.l, /voted against “Schools Act”/);
  const cap0 = J(g, "G.cap");
  const res = g.run(`(()=>{const s=sxOpen().find(x=>x.k=="out");return sxDo(s.id,"rv_press"),G.sx.st.find(x=>x.id==s.id).log.slice(-1)[0].t||''})()`);
  assert.equal(J(g, "G.cap"), cap0 - 1, "a slot is spent");
  assert.match(String(res), /Schools Act|checked/, String(res));
});
test("reaching out spends a slot and either cools the rivalry or is rebuffed", () => {
  const g = lostGame();
  const cap0 = J(g, "G.cap"), rel0 = J(g, "who(G.me.nem.id).rel||0");
  g.run(`(()=>{const s=sxOpen().find(x=>x.k=="out");sxDo(s.id,"rv_meet")})()`);
  assert.equal(J(g, "G.cap"), cap0 - 1);
  const truce = J(g, "!!(G.me.oo&&G.me.oo.rvTruce)");
  assert.ok(truce ? J(g, "who(G.me.nem.id).rel") > rel0 : true);
});
test("when the rival has left the seat, the desk says so and offers no rival actions", () => {
  const g = lostGame();
  g.run("who(G.me.nem.id).out={q:G.n.q,how:'retired'}");
  const a = ask(g);
  assert.match(a.body, /is no longer in office/);
  assert.equal(a.opts.filter(o => /^rv_/.test(o.id)).length, 0);
});
test("a career saved before rivals existed (no nem) shows the desk without rival lines and without errors", () => {
  const g = lostGame();
  g.run("delete G.me.nem");
  const a = ask(g);
  assert.ok(a);
  assert.equal(a.opts.filter(o => /^rv_/.test(o.id)).length, 0);
  assert.doesNotMatch(a.body, /seat you lost\. Their view/);
  g.run("tick()");
});
test("what you did to the rival carries into the next campaign against them", () => {
  const g = lostGame();
  const r = J(g, `(()=>{const m=who(G.me.nem.id),C={k:"seat",seat:m,nom:{},hop:{},cs:{}},o=oo(),R0=R,fav=rv=>{R=R0;o.rv=rv;return csNew(C,m).fav};
    const a=fav(0),b=fav(2),c=fav(3),d=fav(9);o.rv=0;o.rvTruce=G.n.q;const stranger=Object.assign({},m,{id:m.id+1});
    return {a,b,c,d,truce:rvTruceWith(m),other:rvTruceWith(stranger)}})()`);
  assert.equal(r.a - r.b, 3, "two pointed-out votes start the rival 3 points weaker");
  assert.equal(r.d, r.c, "capped at three pointed-out votes");
  assert.equal(r.truce, true);
  assert.equal(r.other, false, "a truce with one rival does not cover everyone");
});
test("the rival options say how likely they are and what they change", () => {
  const g = lostGame();
  const o = ask(g).opts.find(x => x.id === "rv_meet");
  assert.match(o.l, /likely|about even|unlikely|long shot/);
  assert.match(o.l, /no attack ads from them if you face them again/);
});
test("a rematch is a race for the rival's seat, and the race has them as the incumbent", () => {
  const g = lostGame();
  const r = J(g, `(()=>{const m=who(G.me.nem.id),k=G.me.nem.k;let yr=NEXTY(),seat=null;for(let i=0;i<8&&!seat;i++,yr++){const L=k=="seat"?G.leg.filter(x=>!x.P):k=="ss"?G.sen:k=="ush"?G.USH.filter(x=>x.st==G.home):[];seat=nemSeat(k,L,yr)}
    return {k,found:!!seat,id:seat&&seat.id,rid:m.id,pick:k=="seat"?recruitSeat(G.me,yr-1).id:null}})()`);
  assert.equal(r.found, true, "the rival is the incumbent in some election year for " + r.k);
  assert.equal(r.id, r.rid);
  if (r.pick != null) assert.equal(r.pick, r.rid, "recruitSeat gives the rematch seat");
});
test("with no rival recorded, the old seat selection is unchanged", () => {
  const g = lostGame();
  const r = J(g, `(()=>{const a=recruitSeat(G.me,NEXTY()).id;const n=G.me.nem;delete G.me.nem;const b=recruitSeat(G.me,NEXTY()).id,none=nemSeat("seat",G.leg,NEXTY());G.me.nem=n;return {a,b,none}})()`);
  assert.equal(r.none, null);
  assert.ok(Number.isInteger(r.b));
});

// The desk must describe the race that will really be run: file for the rival's office, build the contest, and compare.
test("the desk says the rival is on the ballot exactly when the contest has them as the incumbent", () => {
  let on = 0, off = 0;
  for (const sd of [7, 8, 9, 10, 11, 12, 13, 14, 15, 16]) {
    const g = lostGame(sd, true); if (!g) continue;
    const r = J(g, `(()=>{const n=G.me.nem;if(!n)return null;const said=rvOnBallot(),body=ooRivalLine();
      const yr=NEXTY();let real=null,err="";try{if(OFC[n.k]&&avail(n.k,yr).ok){G.run=n.k;G.camp=null;ensureCamp(1);const C=G.camp;real=!!(C&&C.seat&&C.seat.id===n.id&&C.runs!==false&&[...C.hop.D,...C.hop.R].some(x=>x.id===n.id))}}catch(e){err=String(e)}
      return {said,real,say:/on the ballot for it in [0-9]{4}/.test(body),not:/not on the ballot for that office/.test(body),err,k:n.k}})()`);
    if (!r || r.real === null) continue;
    assert.equal(r.err, "");
    assert.equal(r.said, r.real, `desk and ballot disagree for seed ${sd}: ${JSON.stringify(r)}`);
    assert.equal(r.say, r.real, "text: " + JSON.stringify(r)); assert.equal(r.not, !r.real, "text2: " + JSON.stringify(r));
    r.real ? on++ : off++;
  }
  assert.ok(on + off >= 3, "enough careers could file again to check: " + (on + off));
});
test("when the rival holds a different office than the one filed for next, the desk says they are not on the ballot", () => {
  const g = lostGame();
  const r = J(g, `(()=>{G.me.nem.k="gov";const t=ooRivalLine();return {said:rvOnBallot(),t,seatSeat:/seat seat/.test(t)}})()`);
  assert.equal(r.said, false);
  assert.match(r.t, /now serves in the State House; someone else holds the seat you lost, so the next race is against them/);
  assert.equal(r.seatSeat, false);
});
test("a rival who has moved to another chamber is not said to hold the seat you lost", () => {
  const g = lostGame();
  const r = J(g, `(()=>{const m=who(G.me.nem.id);const before=ooRivalLine();
    const L=members("SH");const i=L.indexOf(m);if(i>=0)L.splice(i,1);members("SS").push(m);const after=ooRivalLine();return {before,after,onBallot:rvOnBallot()}})()`);
  assert.match(r.before, /holds the state legislative seat you lost/);
  assert.doesNotMatch(r.after, /holds the state legislative seat you lost/);
  assert.match(r.after, /now serves in the State Senate; someone else holds the seat you lost/);
  assert.equal(r.onBallot, false);
});
test("the line for a rival who moved on reads correctly for every office", () => {
  const g = lostGame();
  const r = J(g, `(()=>{const m=who(G.me.nem.id),out={};const L=members("SH"),i=L.indexOf(m);if(i>=0)L.splice(i,1);
    for(const [ch,k] of [["SS","ss"],["USH","ush"],["USS","uss"]]){const a=members(ch);a.push(m);G.me.nem.k=k;G.me.nem.k="seat";out[ch]=ooRivalLine();a.pop()}
    G.me.nem.k="gov";m.now="Governor";out.gov=ooRivalLine();return out})()`);
  assert.match(r.SS, /now serves in the State Senate;/);
  assert.match(r.USH, /now serves in the U\.S\. House;/);
  assert.match(r.USS, /now serves in the U\.S\. Senate;/);
  assert.match(r.gov, /now serves as Governor; someone else holds the seat you lost/);
});
