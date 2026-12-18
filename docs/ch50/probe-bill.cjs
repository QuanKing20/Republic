"use strict";
// CH50 read-only probe: inspect one bill's history and memory records in the exact OH 60q budget career.
const path = require("node:path"), ROOT = path.resolve(__dirname, "../..");
const { STRATEGIES } = require(path.join(ROOT, "tools/qa/play/strategies"));
const { Bot } = require(path.join(ROOT, "tools/qa/play/bot"));
const { DesktopBot } = require(path.join(ROOT, "tools/qa/play/desktop-bot"));
const arm = process.argv[2] || "desktop", billId = +(process.argv[3] || 299), owner = +(process.argv[4] || 6);
const P = arm === "desktop" ? DesktopBot : Bot, S = STRATEGIES.ascender;
const b = new P({ st: "OH", pt: "D", sd: 9001, start: "office", se: "comp", age: 45 }, { label: "ch50-probe" });
for (let i = 0; i < 60; i++) { S.quarter(b, i); b.call("en", "(()=>{try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}})()"); b.tick(); }
const out = b.g.run(`(()=>{
  const find=id=>[...(G.bills||[]),...(G.done||[]),...(G.arch||[])].find(x=>x.id==id);
  const bb=find(${billId});
  let bill=null; if(bb){const {rc, rcl, ver, log, ...rest}=bb; bill={...rest, hasRc:!!rc, rc:(rc||[]).map(r=>({ch:r.ch,kind:r.kind,q:r.q,y:r.y,n:r.n})), rclY:rcl&&rcl.y, log:(log||[]).map(l=>({q:l.q,k:l.k,t:l.t,s:l.s}))};}
  const p=G.pool[${owner}]; const recs=p?(p.mem||[]).filter(e=>e.b==${billId}):[];
  const allForBill=[]; for(const id in G.pool) for(const e of (G.pool[id].mem||[])) if(e.b==${billId}) allForBill.push({owner:+id,k:e.k,w:e.w,q:e.q,t:e.t});
  return JSON.stringify({saveSha:null, bill, owner:${owner}, ownerRole:p?{nm:p.nm,p:p.p,out:p.out}:null, ownerRecs:recs, allForBillCount:allForBill.length, allForBillSample:allForBill.slice(0,25)});
})()`);
const parsed = JSON.parse(out);
parsed.saveSha = require("node:crypto").createHash("sha256").update(b.g.run("saveText()")).digest("hex");
console.log(JSON.stringify(parsed, null, 2));
