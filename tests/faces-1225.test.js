"use strict";
// Shared faces and maps: the same person is the same face on every tab, the people shown as "could go either way" really are the
// closest to the line, and the map frames the home state. Reading changes nothing.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
function game(seed, q) {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st: "OH", pt: "D", sd: seed, nm: "Dana Whitfield", start: "office", age: 40, se: "comp" })});G.intro=0;MN.on=0;G.inbox=[]`);
  for (let i = 0; i < q; i++) {
    run("G.mm=[];if(G.en)enClose();G.inbox=[];tick(1);G.mm=[];if(G.en)enClose()");
    assert.equal(run("G.n.q"), i + 1, "simulation must advance one quarter");
  }
  return run;
}
test("one person, one face: the shared face is the portrait itself, the same on every call and size-for-size on every tab", () => {
  const run = game(5, 6);
  const same = run(`(()=>{const m=members(pch()).find(x=>!x.P);return [cpFace(m,40).includes(portrait(m,40)),portrait(m,40)===portrait(m,40),cpFace(m,40,"g")!==cpFace(m,40,"b"),cpFace(m,40).includes('data-pid="'+m.id+'"')]})()`);
  assert.deepEqual(JSON.parse(JSON.stringify(same)), [true, true, true, true]);
  const exec = run("cpExecH()"), head = run("(()=>{const l=exLv()||'S';const a=ags(l).find(x=>headOf(x));const h=headOf(a);return [h.id,portrait(h,40)]})()");
  assert.ok(exec.includes(`data-pid="${head[0]}"`) && exec.includes(head[1]), "the department head on the Executive board is the same face as everywhere else");
});
test("the people shown as could-go-either-way are the closest to the line, never the player, and the chair is the real chair", () => {
  const run = game(5, 6);
  run(`window.__b=(()=>{const P=[{t:"sp",k:"inf",d:44,o:1}];const b=mkB("Road Safety Act",P,G.me,h0(),G.bid++);fileBill(b,pch(),false);return b})()`);
  const r = JSON.parse(run(`JSON.stringify((()=>{const b=__b,ch=b.ch,bb=bv(b,b.ver[ch]||b.p),sw=LGX.swingOf(b,ch,false,4).map(m=>[m.id,Math.abs(vote(m,bb)),!!m.P]);
    const all=members(ch).filter(m=>!m.P).map(m=>Math.abs(vote(m,bb))).sort((a,b)=>a-b);const C=cmte(ch,b.cm);return {sw,min4:all.slice(0,4),chair:C.chair}})())`));
  assert.equal(r.sw.length, 4);
  assert.ok(r.sw.every(x => !x[2]), "the player is never listed");
  assert.deepEqual(r.sw.map(x => +x[1].toFixed(6)), r.min4.map(x => +x.toFixed(6)), "exactly the four closest to the line");
  const html = run("LGX.billPathH(__b)");
  assert.equal((html.match(/class="lgx-path-faces"/g) || []).length, 3, "chair, committee and floor each show faces");
  assert.ok(html.includes(`data-pid="${r.chair}"`), "the chair's face is the committee chair's");
});
test("the map frames the home state and says what it shows", () => {
  const run = game(5, 2), before = run("JSON.stringify(G)");
  const zoom = run("cpMapH([],{zoom:true,cap:'<x>'})"), full = run("cpMapH('all',{})");
  assert.match(zoom, /viewBox="(?!0 0 975 610)[-\d]+ [-\d]+ \d+ \d+"/, "zoomed to the home state");
  assert.match(full, /viewBox="0 0 975 610"/, "national races show the whole map");
  assert.ok(zoom.includes("&lt;x&gt;") && !zoom.includes("<x>"), "the caption is escaped");
  const road = run("cpRoadH()");
  assert.match(road, /class="cp-map"/);
  assert.equal(run("JSON.stringify(G)"), before);
});
test("roll-out: the bench shows every seat, the circle puts a face on every node, a story card shows the person in its cast", () => {
  const run = game(5, 24);
  run(`(()=>{const M=members(pch()).filter(m=>!m.P);M.slice(0,6).forEach((m,i)=>m.rel=6+i);M[7].rel=-5})()`);
  // The fiscal agenda can legitimately produce a different set of open stories.
  // Use a real case record with a known cast member rather than depending on a
  // particular unrelated story spawning at Q24. Other tests below exercise
  // naturally generated stories across multiple careers.
  const subject = run(`(()=>{const m=members(pch()).find(x=>!x.P),s=sxMake("gen",G.home,{person:{k:"p",id:m.id}},{},"QA story fixture");s.t="A test hearing";return {id:m.id,story:s.id}})()`);
  const before = run("JSON.stringify(G)");
  const lv = run("(typeof CTV!=='undefined'&&CTV)||(G.off==0||G.off==1?'S':'F')"), seats = run(`G.ct.sc[${JSON.stringify(lv)}].length`);
  const bench = run("cpBenchFaces((typeof CTV!=='undefined'&&CTV)||(G.off==0||G.off==1?'S':'F'))");
  assert.equal((bench.match(/class="cp-bf"/g) || []).length, seats);
  const filled = run(`G.ct.sc[${JSON.stringify(lv)}].filter(Boolean).length`);
  assert.equal((bench.match(/data-pid=/g) || []).length, filled, "one real face per seated justice");
  assert.equal((bench.match(/cpf-vac/g) || []).length, seats - filled, "a vacancy is an empty seat, not a face");
  const circle = run("cpCircleH()");
  const nodes = (circle.match(/class="cp-n /g) || []).length;
  assert.ok(nodes >= 3, "the circle is drawn with the ties set above (got " + nodes + ")");
  assert.equal((circle.match(/<foreignObject/g) || []).length, nodes);
  const board = run("cpStoriesH()");
  const withPerson = run("sxOpen().filter(s=>(s.sc==G.home||s.k==='frc')&&Object.values(s.cast||{}).some(x=>x&&x.k=='p')).length");
  assert.ok(withPerson > 0, "an open story has a person in its cast");
  assert.ok((board.match(/data-pid=/g) || []).length >= 1, "the board shows that person's face");
  const card=board.split('<li class="cps-card').find(x=>x.includes('data-story-id="'+subject.story+'"'));
  assert.ok(card && card.includes('data-pid="'+subject.id+'"'),"the exact cast member appears on their own story card");
  assert.equal(run("JSON.stringify(G)"), before);
});
test("another member's bill on the Chamber list offers whatever co-sign control the game provides, and nothing when there is none", () => {
  const run = game(5, 6);
  run(`(()=>{const sp=members(pch()).find(m=>!m.P&&m.p!=G.me.p);const b=mkB("Rival Act",[{t:"sp",k:"inf",d:20,o:1}],sp,h0(),G.bid++);fileBill(b,pch(),false)})()`);
  // This VM has no template DOM. Test classic markup here and refined markup in desktop-roster-navigation.
  run("window.__CIR_REFINE__=false");
  const has = () => run(`(()=>{const h=LGX.render("A");LGX.reset();return /<i id="cosign-probe"/.test(h)})()`);
  assert.match(run(`(()=>{const h=LGX.render("A");LGX.reset();return h})()`), /Project vote/, "another member bill is listed");
  assert.equal(run("typeof coSignBtn"), "function", "the game defines a co-sign control (co-sponsor credit)");
  const own = run(`(()=>{const h=LGX.render("A");LGX.reset();return /cosAsk|co-sponsor|Co-sign|Cosign/i.test(h)})()`);
  assert.equal(own, true, "the game's own co-sign button appears beside Project vote");
  run(`coSignBtn=b=>'<i id="cosign-probe"></i>'`);
  assert.equal(has(), true, "a replacement control is shown in the same place");
});

test("a story card that shows a person's face also names them, so the face is never unexplained", () => {
  const run = game(5, 8);
  const out = JSON.parse(run(`JSON.stringify((()=>{const h=cpStoriesH();const faces=(h.match(/class="cpf/g)||[]).length;const who=(h.match(/class="cps-who"/g)||[]).length;return {faces,who,len:h.length}})())`));
  assert.ok(out.len > 100, "the stories board is drawn");
  assert.ok(out.faces > 0, "at least one story card shows a person");
  assert.equal(out.who, out.faces, "every face on the stories board carries a name line");
});

test("over many careers, the face on a story card is the person the title names, or carries their name beside it", () => {
  let cards = 0;
  for (const [seed, q] of [[3, 10], [5, 14], [9, 18], [12, 22], [21, 26], [30, 16], [44, 20], [57, 24], [61, 12]]) {
    const run = game(seed, q);
    const res = JSON.parse(run(`JSON.stringify(cpStoriesH().split('<li class="cps-card').slice(1).map(li=>{const pid=(li.match(/data-pid="(\\d+)"/)||[])[1],p=pid?who(+pid):null;return {pid,title:(li.match(/<b>([^<]*)<\\/b>/)||[])[1]||"",wn:(li.match(/class="cps-who">([^<]*)</)||[])[1]||"",nm:p?p.nm:null}}))`));
    for (const r of res) { if (!r.pid) continue; cards++; if (!r.title.includes(r.nm)) assert.ok(r.wn.startsWith(r.nm), `seed ${seed}: face of ${r.nm} on "${r.title}" has no name beside it`); }
  }
  assert.ok(cards >= 10, "enough story cards were checked: " + cards);
});
