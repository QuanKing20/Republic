"use strict";
// Lines a player meets again and again must not be one sentence with the names changed (docs/AI-LOOK-REVIEW.md).
const test = require("node:test"), assert = require("node:assert/strict");
const load = require("../tools/qa/play/preview-load").previewLoader();
const json = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const start = (st, sd) => { const g = load(); g.run(`newGame(${JSON.stringify({ st, pt: "D", sd, nm: "Zebulon Quist", start: "office", age: 40 })});G.mm=[]`); return g; };
const mold = s => s.replace(/“[^”]+”|\d[\d.,–%]*|(?:[A-Z][\w’]+ )*[A-Z][\w’]+/g, "N");

test("different states give the same kind of law different names, and a state keeps its own", () => {
  const g = start("GA", 8), t = (k, s, st) => g.run(`alNamed(ALT.${k}[${s}],"${k}",${s},"${st}").t`), all = json(g, "Object.keys(G.S)");
  for (const k of json(g, "Object.keys(ALT)")) for (const s of [0, 1]) { const T = all.map(st => t(k, s, st)), n = new Set(T); assert.ok(n.size >= 4, `${k} ${s}: only ${[...n].join(", ")}`); assert.ok(T.every(x => /^[A-Z][\w’ -]+ Act$/.test(x)), [...n].join()); assert.deepEqual(all.map(st => t(k, s, st)), T); }
  const names = json(g, `Object.keys(ALT).flatMap(k=>[0,1].flatMap(s=>[ALT[k][s].t,...ALTN[k][s]]))`); assert.equal(new Set(names).size, names.length, "one name never stands for two kinds of law");
  g.run("G.fnm=1"); assert.equal(t("spend", 1, "OH"), "Spending Discipline Act"); assert.equal(t("spend", 1, "TX"), "Spending Discipline Act");
});
test("governors who win again are told apart in the history by their numbers and more than one sentence", () => {
  const g = start("GA", 8); for (let q = 0; q < 16; q++) g.run("tick(1);G.mm=[];G.en=null;EN=null;QREP=null");
  const L = json(g, `G.al.ev.map(e=>e.t).filter(t=>/term|eturned|re-elected/.test(t)&&/approval/.test(t))`); assert.ok(L.length >= 8, L.length + " re-elections"); assert.ok(new Set(L.map(mold)).size >= 3, [...new Set(L.map(mold))].join(" | ")); assert.ok(!L.some(t => /wins another term/.test(t)));
});
test("letters about a law with no verdict do not all begin alike", () => {
  const g = start("GA", 8), L = json(g, `[1,2,3,4,5,6,7,8].map(i=>conLawQ({id:i,iss:"wel",lc:1,town:"Dayton"},{s:{t:"Fair Wages Act",id:40,q:-6},st:{v:{k:"flat"}},mine:0}))`);
  assert.ok(new Set(L).size >= 5, new Set(L).size + " different letters of 8");
});
test("letters do not all carry the same title", () => {
  const g = start("GA", 8), T = json(g, `(()=>{const o=[];for(let q=1;q<60&&o.length<9;q++){G.n.q=q;G.inbox=[];genCon();const i=G.inbox.find(x=>x.k=="con");if(i)o.push(i.t)}return o})()`);
  assert.ok(T.length >= 9, T.length + " letters"); assert.ok(new Set(T.map(mold).map(x => x.replace(/about .+/, "about"))).size >= 3, T.join(" | "));
});
test("the Energy page lists a state's laws, never bills that were vetoed or failed", () => {
  const g = start("GA", 8), h = g.run(`(()=>{const f=(t,r)=>({i:9000,q:0,a:"env",sd:0,t,r,st:"active",x:"x"});alInit().lb.TX=[f("Vetoed Power Act","vetoed"),f("Failed Power Act","failed"),f("Signed Power Act","signed")];return enLawsH("TX")})()`);
  assert.match(h, /Signed Power Act/); assert.doesNotMatch(h, /Vetoed|Failed/);
});

// ---- found in careers played by hand, 2027-01-02
const KINDS = ["keeper", "dealer", "fighter", "loyalist", "climber", "crusader", "homebody"];
test("four people of one kind say goodbye in four different ways", () => {
  const g = start("GA", 8), R = json(g, `(()=>{const o={};for(const T of ${JSON.stringify(KINDS)}){G.bye=[];const M=members("SH").filter(m=>!m.P).slice(0,4);o[T]=M.map((m,i)=>{m.chr=T;G.bye.push({id:m.id,T,n:i});m.mem=[1,2].map(k=>({q:k*4,k:"help",w:3,t:"stood with you to pass the "+["Oak","Elm"][k-1]+" Act",b:k}));return[gbSay(m,"w"),...gbLines(m,0).split(/(?<=\\.) /).map(s=>s.replace(/^In \\d+, |^The same year, /,"").replace(/the (Oak|Elm) Act/,"%b"))]})}return o})()`);
  for (const T of KINDS) { assert.equal(new Set(R[T].map(x => x[0])).size, 4, T + ": " + R[T].map(x => x[0]).join(" | "));
    for (let i = 1; i < 4; i++) for (const s of R[T][i].slice(1)) assert.ok(!R[T][i - 1].includes(s), T + " twice running: " + s); }
});
test("the third time somebody speaks for you is not told like the first two", () => {
  const g = start("GA", 8), L = json(g, `(()=>{const m=members("SH").find(x=>!x.P),e={id:m.id,q:0,T:"keeper",n:0};G.bye=[e];m.mem=[{q:0,k:"help",w:3,t:"stood with you to pass the Oak Act",b:1}];G.run="ss";G.camp=buildContest("ss",Y0()+1);const C=G.camp;C.hop[G.me.p]=C.hop[G.me.p].concat(G.me).filter((x,i,a)=>a.indexOf(x)===i);return[1,2,3,4,5].map(n=>{let r="";gbStump({race:C.id,mid:m.id},"yes",m,e,t=>r=t);return r})})()`);
  assert.ok(L.every(x => x.length > 20 && !/over\.$/.test(x)), L.join(" | ")); assert.equal(new Set(L).size, 5, L.join(" | "));
});
test("a law with no verdict brings two letters a year, each in its own words", () => {
  const g = start("GA", 8), L = json(g, `(()=>{const o=[],s={t:"Fair Wages Act",id:40,q:0};conLaw=()=>({s,st:{v:{k:"flat"},g:[],b:[]},mine:0});G.inbox=[];for(let q=1;q<13;q++){G.n.q=q;for(let k=0;k<4;k++)genCon();for(const i of G.inbox)if(i.k=="con"&&i.st=="open"){i.st="done";if(!i.sub)o.push([q,i.body])}}return o})()`);
  const on = L.filter(x => /Fair Wages Act/.test(x[1])); assert.ok(L.length > 6, L.length + " letters");
  for (const [q] of on) assert.ok(on.filter(x => x[0] > q - 4 && x[0] <= q).length <= 2, "a year up to quarter " + q + ": " + on.filter(x => x[0] > q - 4 && x[0] <= q).map(x => x[1]).join(" | "));
  const end = on.map(x => (/no answer|whether the two are connected|nobody has explained why|somebody to check|come back to look|to give the/.exec(x[1]) || [x[1]])[0]); assert.equal(new Set(end).size, end.length, end.join(" | "));
});
test("the people who write do not share a handful of jobs", () => {
  const n = [["GA", 8], ["OH", 1], ["TX", 9]].map(([st, sd]) => new Set(json(start(st, sd), "G.con.map(c=>c.job)")).size); assert.ok(n.every(x => x >= 9), n.join(", ") + " different jobs among ten people");
});
test("a quarter's report gathers the laws nobody can judge yet into one line", () => {
  const g = start("GA", 8), D = json(g, `(()=>{G.dig=[];noVerdict(["Oak Act"].map(t=>({t,why:"the first sign is favorable, but 3 other state laws took effect"})),6);const a=G.dig.map(x=>x.t);G.dig=[];noVerdict(["Oak Act","Elm Act","Ash Act"].map(t=>({t,why:"x"})),6);return[a,G.dig.map(x=>x.t)]})()`);
  assert.match(D[0][0], /Oak Act.*first sign is favorable/); assert.equal(D[1].length, 1); for (const t of ["Oak", "Elm", "Ash"]) assert.ok(D[1][0].includes(t + " Act")); assert.match(D[1][0], /six quarters on/i);
});
test("three unsafe structures get three headlines, and each still gets its own picture", () => {
  const g = start("GA", 8), T = json(g, `["The Carter Street Bridge","The Millbrook Dam","The Eastside Levee"].map(nm=>{const s={k:"inf",id:0,d:{nm}};s.t=STY.inf.title(s);G.sx.st.push(s);return s.t})`);
  assert.equal(new Set(T.map(t => t.replace(/[Tt]he (Carter Street Bridge|Millbrook Dam|Eastside Levee)/, "N"))).size, 3, T.join(" | "));
});
test("one person who chairs the committee and carries the bill is named once", () => {
  const g = start("GA", 8), [t, nm] = json(g, `(()=>{const C=G.cm.SS.find(c=>who(c.chair)&&!who(c.chair).P);return[fbRow({sp:{id:0},org:"SH",ch:"SS",cm:C.id,pass:{SH:1},carry:C.chair}),who(C.chair).nm]})()`), s = JSON.stringify(t);
  assert.equal(s.split(nm).length - 1, 1, s); assert.match(s, /reported it from committee and carried it through/);
});
test("a story that was answered does not say the player let the deadline pass", () => {
  const g = start("GA", 8), r = g.run(`(()=>{const s={id:900,t:"The empty seat",acted:1,k:"vac",open:1,pend:1,stg:0,due:G.n.q};G.sx.st.push(s);const it={k:"sx",sid:900,stage:0,q:G.n.q,dl:0};sxExpire(it);return it.res})()`);
  assert.match(r, /You acted on “The empty seat”/); assert.doesNotMatch(r, /let the rest/);
});
test("the analysis says once when a provision ends, and never gives a range from nothing to nothing", () => {
  const g = start("GA", 8); g.run(`TXT="Spend $20 million on housing. It takes effect in 2 years and expires in 6 years.";an()`);
  const h = g.run("rDfiscal()").replace(/<[^>]+>/g, ""); assert.equal((h.match(/expir/g) || []).length, 1, (h.match(/.{40}expir.{20}/g) || []).join(" | ")); assert.equal((h.match(/in 2 years/g) || []).length, 1);
  assert.equal(g.run("rangeSay('poverty',-.01,.02)"), ""); assert.match(g.run("rangeSay('poverty',-.2,.1)"), /poverty ends [-−]0\.2 to \+0\.1 points/);
});
test("a bill of real size is not called local", () => {
  const g = start("GA", 8); g.run(`TXT="Spend $140 million on housing.";an()`); const h = g.run("cpDraftH()").replace(/<[^>]+>/g, ""); assert.doesNotMatch(h, /effect is local/);
});
test("closed cases are each told in their own words, whoever else was waiting", () => {
  const g = start("GA", 8), L = json(g, `(()=>{G.inbox=[];const o=[];for(let i=0;i<8;i++){const c={id:i,nm:"Ann Poe",job:"roofer",town:"Oakton"};for(const k of i%2?["stall","ok"]:["ok"]){const s=caseSay(k,c,"a lost claim");if(k=="ok")o.push(s.body+" "+s.why);G.inbox.push({k:"con",sub:"res",rk:k})}}return o})()`);
  assert.equal(new Set(L).size, 8, L.join(" | ")); for (const t of L) { assert.match(t, /Ann Poe/); assert.match(t, /^[A-Z]/); assert.doesNotMatch(t, /\b[WNJT]\b/); }
});
test("two people who left do not write about one law, and a bill signed after they left belongs to their last year", () => {
  const g = start("GA", 8), r = json(g, `(()=>{const [a,b]=members("SH").filter(m=>!m.P);G.n.q=44;for(const m of[a,b]){m.out={q:39,how:"retired"};m.chr="fighter";m.mem=[{q:40,k:"help",w:3,t:"stood with you to pass the Keystone Bridges Act",b:1}]}G.me.acc=[{q:40,t:"Keystone Bridges Act"}];G.bye=[{id:a.id,q:39,oq:39,T:"fighter",n:0},{id:b.id,q:39,oq:39,T:"fighter",n:1}];G.inbox=[];const A=gbNews(a,G.bye[0]);G.inbox.push({k:"bye",sub:"letter",body:A.t});const B=gbNews(b,G.bye[1]);return{A:A.t,B:B&&B.t,y:gbLines(a,0),want:gbYr(39)}})()`);
  assert.match(r.A, /Keystone Bridges Act/); assert.ok(!r.B || !/Keystone/.test(r.B), r.B); assert.ok(r.y.startsWith("In " + r.want + ","), r.y);
});
test("somebody who came back for a box introduces the player by telephone, not down the hall", () => {
  const g = start("GA", 8), r = json(g, `[0,1,2].map(n=>{G.bye=Array.from({length:n},(_,i)=>({id:900+i,a:"vouch"}));return[gbVouch({nm:"A B"},{n,q:5,oq:5},"C D"),gbVouch({nm:"A B"},{n,q:9,oq:5},"C D")]})`);
  assert.equal(new Set(r.flat()).size, 6); for (const [, late] of r) assert.doesNotMatch(late, /down the hall|cloakroom|come by/);
});
test("nobody writes about a law seven years later as if it had just passed", () => {
  const g = start("GA", 8), n = json(g, `(()=>{conLaw=()=>({s:{t:"Old Act",id:9,q:0},st:{v:{k:"flat"},g:[],b:[]},mine:0});let n=0,all=0;for(let q=28;q<60;q++){G.n.q=q;G.inbox=G.inbox.filter(i=>i.st!="open");genCon();for(const i of G.inbox)if(i.k=="con"&&i.q===q){all++;if(/Old Act/.test(i.body))n++}}return[n,all]})()`);
  assert.equal(n[0], 0); assert.ok(n[1] > 4, n[1] + " letters");
});
// ---- found by a career played to President, 2027-01-02
test("eight people of one kind end up in eight different jobs, and nobody runs a charity for a budget word", () => {
  const g = start("GA", 8), R = json(g, `(()=>{const o={};for(const T of ${JSON.stringify(KINDS)}){G.bye=[];o[T]=members("SH").filter(m=>!m.P).slice(0,8).map((m,i)=>{m.chr=T;G.bye.push({id:m.id,T,n:i,j8:1});return[gbNow(m,0),gbNow(m,1),gbSay(m,"w")]})}return o})()`);
  for (const T of KINDS) for (const k of [0, 1, 2]) assert.equal(new Set(R[T].map(x => x[k])).size, 8, T + ": " + R[T].map(x => x[k]).join(" | "));
  assert.doesNotMatch(JSON.stringify(R), /charity for (welfare|healthcare|housing|education|infrastructure)|%[a-z]/);
  const old = json(g, `(()=>{const m=members("SH").find(m=>!m.P);m.chr="keeper";return[0,3].map(n=>{G.bye=[{id:m.id,T:"keeper",n}];return gbNow(m,0)})})()`); assert.equal(old[0], old[1], "somebody who left in an older save keeps the job they had");
});
test("five introductions and four funerals are told in their own words", () => {
  const g = start("GA", 8), r = json(g, `(()=>{const v=[],s=[];G.bye=[];for(let i=0;i<8;i++){const e={id:900+i,q:5,oq:5,n:0,a:"vouch"};G.bye.push(e);v.push(gbVouch({nm:"A B"},e,"C D"))}
   const [m,f]=members("SH").filter(x=>!x.P);for(let i=0;i<4;i++){G.bye=G.bye.filter(x=>x.id!==m.id);for(let k=0;k<i;k++)G.bye.push({id:950+i*9+k,a:"sit"});const e={id:m.id,q:5,oq:5,n:0,f:[f.id],a:""};G.bye=G.bye.filter(x=>x.a!="sit").concat(Array.from({length:i},(_,k)=>({id:800+k,a:"sit"})),e);gbAct({mid:m.id,sub:"funeral",opts:[{id:"sit"}]},"sit",m,t=>s.push(t))}return[v,s]})()`);
  assert.equal(new Set(r[0]).size, 8, r[0].join(" | ")); assert.equal(r[1].length, 4); assert.equal(new Set(r[1]).size, 4, r[1].join(" | "));
});
test("each kind of crisis abroad is talked over and ends in its own words", () => {
  const g = start("GA", 8), r = json(g, `(()=>{const f=frInit();return Object.keys(FRK).map(ty=>[frFx({d:{ty,sev:1}},"talks"),...FREND[ty]])})()`);
  assert.ok(r.length >= 7); assert.equal(new Set(r.flat()).size, r.length * 3); for (const t of r.flat()) assert.ok(t.length > 30, t);
});
test("people a President freed do not all get one headline and one meeting", () => {
  const g = start("GA", 8), r = json(g, `[0,1].flatMap(bad=>[0,1,2,3].map(n=>STY.pcb.title({d:{bad,n,pn:{nm:"Keith Bartlett"}}}))).concat(PCBM.map(f=>f("Keith Bartlett")))`);
  assert.equal(new Set(r).size, r.length); for (const t of r) assert.match(t, /Keith Bartlett/);
});
test("a state where homes are cheap is not told that it is expensive", () => {
  const g = start("GA", 8), r = json(g, `(()=>{const L=Object.keys(G.S).sort((a,b)=>G.S[a].h-G.S[b].h);return[L[0],L[L.length-1]].map(st=>{const s=STY.hou.mk(st);return[sn(st),s.log[0].t,s.why]})})()`);
  assert.match(r[0][1], /still cost less than in most states/); assert.doesNotMatch(r[0][1], /climb/); assert.match(r[1][1], /costs climb/); for (const x of r) assert.doesNotMatch(x[2], /the game/);
});
test("four lawsuits on one ground are argued four ways, and one lawsuit keeps its words", () => {
  const g = start("GA", 8), r = json(g, `["text","purp","prec","def"].map(a=>[1,2,3,4].map(id=>argSay({id,claim:"ultra"},a)))`);
  for (const L of r) assert.equal(new Set(L).size, 4, L.join(" | ")); assert.equal(g.run(`argSay({id:3,claim:"taking"},"text")===argSay({id:3,claim:"taking"},"text")&&argSay({id:1,claim:"none"},"text")===argSay({id:1,claim:"ultra"},"text")`), true);
});
test("five people who ask about a new law do not send one letter", () => {
  const g = start("GA", 8), L = json(g, `(()=>{G.inbox=[];const o=[];for(let i=0;i<5;i++){const t=conLawQ({id:i,iss:"hou",town:"Oakton"},{s:{t:"Fair Day’s Pay Act",id:9,q:G.n.q},st:{},mine:1});o.push(t);G.inbox.push({k:"con",body:t})}return o})()`);
  assert.equal(new Set(L).size, 5, L.join(" | "));
});
test("a plant story names the states that compete for it once", () => {
  const g = start("GA", 8), r = json(g, `(()=>{const x={q:G.n.q,h:"Lake Grain shortlists 3 states for 150-job plant",b:"Ann Poe says the company “will go where it can grow.” Finalists: Ohio, Nevada, Utah. Lake Grain needs a site for 150 agriculture & energy jobs and is comparing Ohio, Nevada, and Utah on taxes, workers, roads, and money."};return ["led","her","dis"].map(o=>{const w=pdWrite(x,o);return w.h+" | "+w.b})})()`);
  for (const s of r) { assert.ok(s.split("Nevada").length <= 2, s); assert.doesNotMatch(s, /agriculture &/); }
  assert.match(r[0], /farm and energy jobs/); assert.match(r[0], /Nevada/);
});
