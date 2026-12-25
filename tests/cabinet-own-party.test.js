"use strict";
// A new president or governor chooses their own team. Presidents sometimes keep or pick someone from the other party, but it is rare
// (PolitiFact, 10 Feb 2009: Kennedy 2, Carter 1, Clinton 1, G. W. Bush 1, Obama 3, the rest none), so the staff recommendation crosses the aisle
// only when none of the president's own party's names could win the vote, never for a second department, and the news says why.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
for (const [off, l, ch] of [[2, "F", "USS"], [1, "S", "SS"]]) test(`staff recommendations for a ${off === 2 ? "President" : "governor"} stay in the president's party unless nobody of it could be confirmed`, () => {
  let crossed = 0, checked = 0;
  for (const sd of [5, 6, 7, 8, 9]) {
    const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:${sd},nm:"Dana Whitfield",start:"office",age:50,se:"comp"});MN.on=0;G.inbox=[];setExec('${off === 2 ? "pres" : "gov"}',{nm:G.me.nm,p:'D',ideo:0,int:50,id:0,P:1},"defeated");G.off=${off}`);
    run(`members("${ch}").forEach(m=>{if(!m.P)m.p="R"});G.ld.${ch}.maj="R"`); // the other party runs the confirming chamber: the case that used to push staff across the aisle
    const r = JSON.parse(run(`JSON.stringify((()=>{const out=[];for(const a of ags("${l}")){a.head=null;openNom("${l}",a)}
      for(const n of G.ex.nom.filter(x=>x.st=="pick"&&!x.jud&&x.l=="${l}")){projOf(n);const ownOk=n.cands.some((m,i)=>m.p==="D"&&n.proj[i].ok);const res=appoint(n.id,null);const m=n.cands[n.pick];out.push({p:m.p,ownOk,res,heads:ags("${l}").filter(a=>{const h=headOf(a);return h&&h.p!=="D"}).length})}
      return out})())`));
    for (const x of r) { checked++; if (x.p !== "D") { crossed++; assert.equal(x.ownOk, false, "crossed the aisle although one of the president's own names could win"); } }
    assert.ok(Math.max(0, ...r.map(x => x.heads)) <= 1, "never more than one cross-party department head at once, got " + JSON.stringify(r.map(x => x.heads)));
  }
  assert.ok(checked >= 20, "enough nominations were exercised: " + checked);
});
test("the news names why when staff cross the aisle", () => {
  const src = require("node:fs").readFileSync(ROOT + "/src/exec.js", "utf8");
  assert.match(src, /Staff named a nominee of the other party because none of/);
});
