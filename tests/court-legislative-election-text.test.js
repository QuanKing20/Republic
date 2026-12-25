"use strict";
// Brennan Center, "How State Judges Are Selected" (21 Apr 2026): "Two states, Virginia and South Carolina,
// provide for the direct selection of judges by the state legislature." The game selects those justices by the
// legislature (CTSEL method "lg"), but the bench card called every seat "appointed YYYY by Governor X", the
// history said "Appointed", replacements were marked "Confirmed", and retirement news said the governor would
// name a successor. Missouri-plan states (mr) appoint by the governor with no confirmation vote, so a new
// justice there was also marked "Confirmed".
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = (st, pt, sd) => {
  const g = load();
  g.run(`newGame(${JSON.stringify({ st, pt, sd, nm: "QA", start: "office", age: 50 })});G.intro=0;MN.on=0;`);
  g.run(`lbills=function(){};scandal=function(){};G.bills=[];render=function(){};`);
  g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('gov',w,"defeated");G.off=1})()`);
  return g;
};
const forceVacancy = g => g.run(`const v={lv:'S',i:0,q:G.n.q,f:0};G.ct.vac=[];G.ct.sc.S[0]=null;G.ct.vac.push(v);ctNom('S',v)`);
for (const [st, pt, sd] of [["VA", "D", 11], ["SC", "R", 12]]) {
  test(`${st}: initial seats elected by the legislature are not called appointed by a governor`, () => {
    const g = mk(st, pt, sd);
    const seats = g.run("G.ct.sc.S.length");
    const html = g.run("benchH('S')");
    const elected = (html.match(/elected \d{4} by the legislature/g) || []).length;
    assert.equal(elected, seats, `${st}: all ${seats} bench cards say the legislature elected the justice: ` + html);
    assert.ok(!/appointed \d{4} by Governor/.test(html), `${st}: no card calls a legislatively elected justice a governor's appointee: ` + html);
    const cars = JSON.parse(g.run(`JSON.stringify(G.ct.sc.S.map(i=>who(i).car&&who(i).car.map(x=>x.t).join(" | ")))`));
    cars.forEach((c, i) => {
      assert.match(c || "", /Elected to the .* Supreme Court by the legislature/, `${st}: seat ${i} history says the legislature elected the justice: ` + c);
    });
  });
  test(`${st}: a replacement elected by the legislature is shown as elected, not appointed or confirmed by a governor`, () => {
    const g = mk(st, pt, sd);
    forceVacancy(g);
    const r = JSON.parse(g.run(`JSON.stringify({nm:who(G.ct.sc.S[0]).nm, apt:who(G.ct.sc.S[0]).apt, car:who(G.ct.sc.S[0]).car.map(x=>x.t), html:benchH('S'), news:G.news.filter(n=>/named to the/.test(n.h)).slice(0,1)})`));
    assert.equal(r.apt.by, "the legislature", st + ": the new justice's record names the legislature");
    assert.ok(r.car.some(t => /Elected to the .* Supreme Court by the legislature/.test(t)), st + ": history says elected by the legislature: " + JSON.stringify(r.car));
    assert.ok(!r.car.some(t => /Confirmed to/.test(t)), st + ": history does not say confirmed: " + JSON.stringify(r.car));
    assert.match(r.html, /elected \d{4} by the legislature/, st + ": the bench card says the legislature elected the justice: " + r.html);
    assert.ok(!/appointed \d{4} by Governor/.test(r.html), st + ": the bench card does not say a governor appointed: " + r.html);
    assert.equal(r.news.length, 1, st + ": the appointment news item exists");
    assert.match(r.news[0].b, /elected by the legislature/, st + ": the news says the legislature elected the justice: " + r.news[0].b);
  });
  test(`${st}: retirement news names the voters' legislature as the source of the seat and successor`, () => {
    const g = mk(st, pt, sd);
    g.run(`(()=>{const m=who(G.ct.sc.S[0]);m.apt={by:"the legislature",p:m.p,q:G.n.q};m.birthYear=2027-75;G.ct.vac=[];G.ex.nom=[];})()`);
    const name = g.run("who(G.ct.sc.S[0]).nm");
    g.run("const _r=rnd;rnd=()=>0.5;try{ctBench()}finally{rnd=_r}");
    const news = JSON.parse(g.run(`JSON.stringify(G.news.filter(n=>/retires/.test(n.h)&&n.h.includes(${JSON.stringify(name)})))`));
    assert.equal(news.length, 1, st + ": the retirement is in the news");
    assert.match(news[0].b, /elected by the legislature/, st + ": retirement news says the legislature elected the justice: " + news[0].b);
    assert.ok(!/appointed by/.test(news[0].b), st + ": retirement news does not say appointed: " + news[0].b);
    assert.match(news[0].b, /The legislature will elect a successor/, st + ": retirement news says the legislature will elect a successor: " + news[0].b);
    assert.ok(!/will name a successor/.test(news[0].b), st + ": retirement news does not say the governor will name a successor: " + news[0].b);
  });
}
test("CA (merit selection): a governor's appointee is not marked confirmed because no confirmation vote is held", () => {
  const g = mk("CA", "D", 42);
  forceVacancy(g);
  g.run(`(()=>{const n=G.ex.nom.find(x=>x.jud&&x.st==='pick');appoint(n.id,0)})()`);
  const r = JSON.parse(g.run(`JSON.stringify({car:who(G.ct.sc.S[0]).car.map(x=>x.t), html:benchH('S')})`));
  assert.ok(r.car.some(t => /Appointed to the .* Supreme Court by Governor/.test(t)), "CA: history says the governor appointed the justice: " + JSON.stringify(r.car));
  assert.ok(!r.car.some(t => /Confirmed to/.test(t)), "CA: history does not say confirmed: " + JSON.stringify(r.car));
  assert.match(r.html, /appointed \d{4} by Governor/, "CA: the bench card says a governor appointed the justice: " + r.html);
});
