"use strict";
// CH52 fixtures (CH63-R1: the repeal provision now names a real law and title, as the parser writes it; plus one hand-built unresolved void provision): fixed seed, real engine functions. Roles: citizen / office (legislator) / governor, empty or dense.
// "dense" adds eight hand-built laws whose provisions cover every status the engine can produce (including mixed laws).
const boot = (role, dense) => `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"${role === "citizen" ? "citizen" : "office"}"});G.intro=0;G.inbox=[];
for(let i=0;i<${dense ? 24 : 2};i++){tick(1);G.inbox=[]}G.en=null;G.off=${role === "citizen" ? -1 : 1};${role === "governor" ? 'syncSeat();setExec("gov",G.me);' : ""}G.cap=4;MN.on=0;Preview.theme="foundation";
${dense ? `(()=>{const s=G.S[G.home],q=G.n.q,mk=(title,P,sts,extra)=>{const L=mkLaw(G.lid++,title,P,q-6,0);L.items.forEach((it,i)=>{it.st=sts[i]||"active"});s.laws.push(L);return L};
 const W=d=>({t:"cmw",d}),J=(k,d)=>({t:"jus",k,d});
 const w0=mk("Wage Floor Act",[W(1)],["active"]);
 mk("Courts Funding Act",[J("courts",1),J("police",1),J("rehab",1)],["active","enj","pending"]);
 const a=mk("Policing Reform Act",[J("police",-1),J("prev",1)],["void","active"]);a.items[0].blk=[{c:99,m:"void"}];
 const b=mk("Rehabilitation Act",[J("rehab",1),J("prev",1)],["enj","enj"]);b.items.forEach(it=>it.blk=[{c:98,m:"enj"}]);
 const c=mk("Prevention Grants Act",[J("prev",1)],["void"]);c.items[0].blk=[{c:97,m:"void"}];c.st="struck";
 const d=mk("Old Corrections Act",[J("police",1),J("rehab",1)],["ended","ended"]);d.st="repealed";d.items.forEach(it=>it.rep=1);
 const e=mk("Pilot Sentencing Act",[J("courts",1)],["ended"]);e.items[0].end=q-2;
 mk("Future Funding Act",[J("police",1),J("courts",1)],["pending","pending"]);
 const f=mk("Repeal of Cmw Act",[{t:"repeal",law:w0.id,title:w0.title}],["done"]);
 mk("Legacy Record Act",[J("courts",1)],["void"]);})();` : ""}`;
module.exports = { boot, roles: [["citizen", false], ["citizen", true], ["legislator", false], ["legislator", true], ["governor", false], ["governor", true]] };
