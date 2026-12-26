// A refusing committee chair must not say "I could vote yes" about a change that still would not get the bill a hearing,
// and when no single change wins them over the chair says so plainly.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
test("chair offers are truthful about the hearing", () => {
  let checked = 0, promised = 0, plain = 0, hearingOffers = 0;
  for (const st of ["OH", "TX", "FL", "GA", "NC", "MO", "IN", "AL"]) for (const sd of [91, 92, 93]) {
    const g = load();
    g.run(`newGame({st:"${st}",pt:"D",sd:${sd},nm:"QA",start:"office",age:40});G.intro=0;MN.on=0`);
    if (g.run("G.ld.SH.maj") !== "R") continue;
    g.run(`(()=>{const r=parse("Raise the minimum wage by $2. Spend $400 million on education. Raise the income tax by 0.5 points.",h0());const b=mkB('Test Act',r.P,G.me,h0(),G.bid++);fileBill(b,'SH',false);globalThis.B=b})()`);
    let it = null;
    for (let q = 0; q < 3 && !it; q++) { g.run("tick()"); it = J(g, `(G.inbox.find(i=>i.k=="chair"&&i.bill==B.id)||null)`); }
    if (!it) continue;
    g.run(`talk(${it.mid},B.id)`);
    const cv = J(g, "G.cv");
    const text = cv.lines.join(" ");
    const acc = cv.opts.find(o => o.id.startsWith("fix:"));
    checked++;
    if (acc) {
      promised++;
      const held = J(g, `(()=>{const b=G.bills.find(x=>x.id==B.id);return !!(b.hd||b.hn)})()`);
      if (held) assert.match(text, /vote yes/, "after the hearing the chair offers a committee vote");
      else assert.match(text, /put it on the schedule/, "chair names the hearing, not a vote");
      if (!held) hearingOffers++;
      const ok = J(g, `(()=>{const b=G.bills.find(x=>x.id==B.id),m=who(${it.mid});const P=b.ver[b.ch]||b.p;const a=amendOpts(b,P).find(x=>"fix:"+x.id=="${acc.id}");return chairOK(m,{...b,ver:{...b.ver,[b.ch]:a.fn(P)}},0)})()`);
      assert.ok(ok, "the change the chair offers does pass the chair's own test");
    } else if (/No single change|Nothing you could add/.test(text)) plain++;
    assert.ok(!/I’d need to see real changes/.test(text), text);
  }
  assert.ok(checked >= 6, "enough hostile chairs reached: " + checked);
  assert.ok(plain + promised >= 1);
});
