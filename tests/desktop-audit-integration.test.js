"use strict";
// INDEPENDENT REVIEW OF THE #230 CORRECTIONS (integrated on the #229 successor).
// These checks are written from the game's rules, not from the review branch's own test file:
//   - Nebraska is unicameral: confirmations and the state budget use the 49-member legislature, never an empty SS.
//   - A tied chamber keeps its organized leadership's party on the consensus nominee.
//   - Malformed optional co-sponsorship data cannot replace a live career; a valid ledger still round-trips.
//   - The four-signature cap holds for the player's recruitment and for NPC recruitment.
//   - The inbox names the creditor as the bill's sponsor only when they actually sponsor it.
//   - Visible control names match their accessible names (label in name), and Colour -> Color follows STYLE.md.
//   - A manual slot restores the whole career; a fractional hiring charge is exact.
const test = require("node:test");
const assert = require("node:assert/strict");
const { newGame, load } = require("./harness");

const read = (g, body) => JSON.parse(g.run("JSON.stringify((()=>{" + body + "})())"));

test("Nebraska confirms judges and cabinet officers in its one elected chamber", () => {
  const g = newGame("NE", "D", 1);
  const r = read(g, `
    G.off=1;syncSeat();setExec("gov",G.me);
    const c=CT();c.sc.S[0]=null;c.vac.push({lv:"S",i:0,f:0,q:G.n.q});ctNom("S",c.vac[0]);
    const jn=G.ex.nom.at(-1);
    const a=ags("S")[0];a.head=null;openNom("S",a);const cn=G.ex.nom.find(n=>!n.jud&&n.ag===a.id);
    return {sh:members("SH").length,ss:members("SS").length,conf:confirmationCh("S"),federal:confirmationCh("F"),
      why:G.inbox.find(i=>i.nid===jn.id).why,jproj:jn.proj,cproj:cn&&cn.proj};`);
  assert.equal(r.sh, 49, "the Nebraska Legislature has 49 members");
  assert.equal(r.ss, 0, "Nebraska has no second state chamber");
  assert.equal(r.conf, "SH");
  assert.equal(r.federal, "USS");
  assert.match(r.why, /Nebraska Legislature has 49 members and 25 votes confirm/);
  for (const p of r.jproj) { assert.equal(p.y + p.n, 49); assert.equal(p.ok, p.y >= 25); }
  assert.ok(r.cproj && r.cproj.length === 3, "the cabinet nomination is projected too");
  for (const p of r.cproj) assert.equal(p.y + p.n, 49, "a cabinet vote is not counted in an empty chamber");
});

test("Nebraska's budget is voted in the legislature it has, and a friendly chamber can pass it", () => {
  const g = newGame("NE", "D", 1);
  const r = read(g, `
    G.off=1;syncSeat();setExec("gov",G.me);
    bOpen();const first=Object.keys(bTally().ch).sort();
    members("SH").forEach(m=>{if(!m.P){m.p="D";m.rel=30}});
    bSet("edu",2);bSet("hlt",1);const t=bTally();
    return {keys:first,tot:t.ch.SH&&t.ch.SH.tot,ok:t.ok,chambers:Object.keys(t.ch).sort(),federal:chs(true).join(",")};`);
  assert.deepEqual(r.keys, ["SH"], "a Nebraska budget is tallied only in the 49-member legislature");
  assert.deepEqual(r.chambers, ["SH"]);
  assert.equal(r.tot, 49);
  assert.equal(r.ok, true, "a friendly unicameral legislature can pass a budget");
  assert.equal(r.federal, "USH,USS", "the federal budget still needs both chambers");
});

test("a tied chamber keeps its organized leadership's party on the third nominee", () => {
  // Florida, seed 20: the state senate is tied 20-20 and the governor is a Democrat.
  const g = newGame("FL", "D", 20);
  const r = read(g, `
    const M=members("SS"),d=M.filter(m=>m.p==="D").length,rr=M.filter(m=>m.p==="R").length;
    if(d!==rr)return {error:"the chamber is not tied"};
    G.gov.p="D";G.ld.SS.maj="R";G.ld.SS.lead=M.find(m=>m.p==="R").id;
    const c=CT();c.sc.S[0]=null;c.vac.push({lv:"S",i:0,f:2,q:G.n.q});ctNom("S",c.vac[0]);
    const n=G.ex.nom.at(-1),k=n.cands[2],med=M.map(m=>m.ideo||0).sort((a,b)=>a-b)[Math.floor(M.length/2)];
    return {tie:d===rr,n:M.length,party:k.p,lead:G.ld.SS.maj,med,ideo:k.ideo,proj:n.proj,st:n.st};`);
  assert.equal(r.error, undefined, r.error);
  assert.equal(r.tie, true);
  assert.equal(r.party, "R", "the consensus nominee follows the chamber's organized majority, not the chief's party");
  assert.equal(r.ideo, r.med, "the consensus nominee sits at the chamber median");
  for (const p of r.proj) { assert.equal(p.y + p.n, r.n); assert.equal(p.ok, p.y * 2 > r.n); }
});

test("a valid obligation ledger round-trips and malformed ledgers cannot replace the career", () => {
  const g = newGame("OH", "D", 3);
  const r = read(g, `
    render=()=>{};
    const b=G.bills.find(x=>x.ch===pch()&&x.st==="committee"&&x.sp.id!==0&&!x.req);
    const o=obMake(who(b.sp.id),G.me,b,"cosponsor");o.q=G.n.q;
    const before=saveText();const ok=loadText(before),same=saveText()===before;
    const base=JSON.parse(before).G;
    const bad={
      "not an array":{...base,ob:"x",obId:1},
      "null entry":{...base,ob:[null],obId:1},
      "string creditor":{...base,ob:[{...o,cr:"1"}],obId:o.id},
      "negative debtor":{...base,ob:[{...o,db:-1}],obId:o.id},
      "debtor is creditor":{...base,ob:[{...o,db:o.cr}],obId:o.id},
      "unknown state":{...base,ob:[{...o,st:"maybe"}],obId:o.id},
      "unknown kind":{...base,ob:[{...o,kind:"favor"}],obId:o.id},
      "called before it started":{...base,ob:[{...o,q:G.n.q,called:G.n.q-1}],obId:o.id},
      "ends in the future":{...base,ob:[{...o,q:0,end:G.n.q+4}],obId:o.id},
      "starts after now":{...base,ob:[{...o,q:G.n.q+1}],obId:o.id},
      "duplicate open pair":{...base,ob:[{...o,id:1},{...o,id:2}],obId:2},
      "id above the counter":{...base,ob:[{...o,id:9}],obId:2},
      "negative counter":{...base,obId:-1},
      "counter max":{...base,obId:Number.MAX_SAFE_INTEGER}
    };
    const kept={};for(const [k,G2] of Object.entries(bad)){const z=JSON.parse(before);z.G=G2;const beforeNow=saveText();kept[k]=!loadText(JSON.stringify(z))&&saveText()===beforeNow}
    return {ok,same,entries:G.ob.length,kept};`);
  assert.equal(r.ok, true);
  assert.equal(r.same, true, "loading a valid ledger does not rewrite the save");
  assert.equal(r.entries, 1);
  for (const [k, kept] of Object.entries(r.kept)) assert.equal(kept, true, k + ": a malformed ledger was accepted or replaced the career");
});

test("the four-signature cap is enforced for the player's own bill", () => {
  const g = newGame("OH", "D", 3);
  const r = read(g, `
    render=()=>{};
    const b=G.bills.find(x=>x.ch===pch()&&x.st==="committee"&&x.sp.id!==0&&!x.req);
    const mine={...b,id:98765,sp:{id:0,p:G.me.p},req:0,cos:[],hist:[]};G.bills.push(mine);
    const cands=members(pch()).filter(m=>!m.P);
    mine.cos=cands.slice(0,4).map(m=>m.id);
    const first=coH(mine).includes("Ask</button>");
    cosAsk(mine.id,cands[4].id);
    const afterFull={cos:mine.cos.length,msg};
    mine.cos=cands.slice(0,3).map(m=>m.id);
    const room=coH(mine).includes("Ask</button>");
    return {first,afterFull,room};`);
  assert.equal(r.first, false, "a bill at the cap offers no further co-sponsors");
  assert.equal(r.afterFull.cos, 4, "the cap cannot be exceeded through a request");
  assert.match(r.afterFull.msg, /at most 4 co-sponsors/);
  assert.equal(r.room, true, "a bill below the cap still offers names");
});

test("NPC recruitment never passes the cap", () => {
  const g = newGame("OH", "D", 3);
  const r = read(g, `
    render=()=>{};
    const ch=pch(),M=members(ch),ld=G.ld[ch];
    const sp=M.find(m=>!m.P&&m.p!==ld.maj);
    // a bill some majority member really supports is the template recruitment can act on
    let t=null;for(const x of G.bills){if(x.ch!==ch||x.st!=="committee"||x.req)continue;const bb=bv(x,x.ver[x.ch]||x.p);if(M.some(m=>!m.P&&m.p===ld.maj&&m.id!==sp.id&&V(m,bb)>.6)){t=x;break}}
    if(!t)return {error:"no supported template"};
    const full={...t,id:98771,sp:{id:sp.id,p:sp.p},cos:M.filter(m=>!m.P&&m.id!==sp.id).slice(0,4).map(m=>m.id),hist:[],cmt:{},hn:0};
    const open={...t,id:98772,sp:{id:sp.id,p:sp.p},cos:[],hist:[],cmt:{},hn:0};
    G.bills=[full,open];
    while(hn(open.id,G.n.q+41)>.3)G.n.q++;
    obTick();
    return {fullCos:full.cos.length,fullEntries:(G.ob||[]).filter(o=>o.bill===full.id).length,openEntries:(G.ob||[]).filter(o=>o.bill===open.id).length};`);
  assert.equal(r.fullCos, 4, "the NPC never signs on past the cap");
  assert.equal(r.fullEntries, 0, "a full bill creates no obligation");
  assert.equal(r.openEntries, 1, "a bill with room still recruits");
});

for (const kind of ["sponsor", "supporter"]) test("the inbox calls the creditor the " + kind + " only when they are", () => {
  const g = newGame("OH", "D", 3);
  const r = read(g, `
    render=()=>{};
    const ch=pch(),M=members(ch),ld=G.ld[ch];
    const cr=M.find(m=>!m.P&&m.id!==0);
    const other=M.find(m=>!m.P&&m.id!==cr.id&&m.p===ld.maj);
    // a live bill in the player's chamber, re-pointed; only its sponsor changes
    let b=null;
    if("${kind}"==="sponsor"){const t=G.bills.find(x=>x.ch===ch&&x.st==="committee"&&x.sp.id!==0&&!x.req);b={...t,id:98773,sp:{id:cr.id,p:cr.p},cos:[],hist:[],cmt:{},hn:0};}
    else for(const x of G.bills){if(x.ch!==ch||x.sp.id===0||x.req||!["committee","calendar"].includes(x.st))continue;const cand={...x,id:98773,sp:{id:other.id,p:other.p},cos:[],hist:[],cmt:{},hn:0};if(V(cr,bv(cand,cand.ver[cand.ch]||cand.p))>.35){b=cand;break}}
    if(!b)return {error:"no live bill for this case"};
    G.bills=[b];G.inbox=[];G.ob=[];
    const o=obMake(cr,G.me,b,"cosponsor");o.q=G.n.q-6;o.called=null;
    G.ob=[o];
    obTick();
    const it=G.inbox.find(i=>i.ob===o.id);
    return {error:it?undefined:"no request was posted",wording:it&&it.body,sponsor:b.sp.id===cr.id};`);
  assert.equal(r.error, undefined, r.error);
  assert.equal(r.sponsor, kind === "sponsor");
  assert.match(r.wording, kind === "sponsor" ? /now sponsors “/ : /now supports “/);
});

test("accessible names match the visible control names (label in name)", () => {
  const g = newGame("OH", "D", 3);
  const r = read(g, `
    const leg=vL();
    const buttons=[...leg.matchAll(/<button class="lnk" onclick="openPro\\(\\d+\\)" aria-label="Open dossier for ([^"]*)">([^<]*)<\\/button>/g)];
    const office=officePeopleH();
    const ob=[...office.matchAll(/aria-label="Open dossier for ([^"]*)">([^<]*)</g)];
    return {leg:/aria-label="Color the chamber by"/.test(leg)&&!/Colour/.test(leg),
      centre:/centre/.test(leg),legPairs:buttons.map(x=>x[1]===x[2]),officePairs:ob.map(x=>x[1]===String(x[2]).replace(/&amp;/g,"&"))};`);
  assert.equal(r.leg, true, "the chamber filter's visible name is its accessible name");
  assert.equal(r.centre, false, "spelling follows American English");
  const src = require("fs").readFileSync(require("path").join(__dirname, "../src/legview.js"), "utf8");
  assert.match(src, /<span>Color the chamber by<\/span><select aria-label="Color the chamber by"/, "the full Legislature view pairs its visible label with the accessible name");
  assert.doesNotMatch(src, /Colour|centre/);
  for (const same of r.legPairs) assert.equal(same, true, "a member button's accessible name includes its visible text");
  for (const same of r.officePairs) assert.equal(same, true, "the Office dossier button keeps its role and name in the accessible name");
});

test("manual slot 1 restores the whole career and a fractional hiring charge is exact", () => {
  const g = newGame("OH", "D", 3);
  const r = read(g, `
    G.intro=0;G.cash=321.5;
    const wrote=sv("1",1),text=saveText(),slot=slotText("1");
    G.cash=1;G.n.q+=1;ld("1");
    const back=saveText()===text;
    G.run="seat";ensureCamp();G.camp.k="pres";G.hq={mgr:0,pol:0,fld:0,com:0};G.cash=1000;
    const quote=hqQuote("mgr",G.camp);hqHire("mgr",true);
    return {wrote,slotSame:slot===text,back,quote,cash:G.cash};`);
  assert.equal(r.wrote, true);
  assert.equal(r.slotSame, true, "the slot holds exactly the saved career");
  assert.equal(r.back, true, "loading slot 1 restores the career exactly");
  assert.equal(r.quote.hire, 100.8);
  assert.equal(r.cash, 1000 - 100.8, "the fractional charge is charged exactly, not rounded");
});
