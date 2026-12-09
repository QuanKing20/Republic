// Defending the seat you hold is a contest of kind "seat" whatever the chamber. Its names (chronicle, milestones, election night,
// poll list) must say the chamber the player holds, not "State legislative seat" (#169, career-state consistency).
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");

const NAME = { 0: "legislative seat", 3: "State Senate", 4: "U.S. House", 5: "U.S. Senate" };
for (const off of [3, 4, 5]) {
  test(`${NAME[off]}: a re-election is named for the chamber the player holds`, () => {
    let g, ok = false;
    for (const seed of [11, 12, 13, 14, 15, 16]) { g = newGame("OH", "D", seed); g.run("render=function(){};scandal=function(){};G.bills=[];G.inbox=[];pchron('Won the first race');G.me.acc=G.me.acc||[];G.off=" + off + ";G.run='seat';syncSeat();G.me.nid=85;G.me.fav=40");
      for (let i = 0; i < 24; i++) { g.run("tick(1);G.inbox=[]"); if (g.run("G.en&&!G.en.seen")) g.run("enSkip();enClose()"); }
      if (g.run("(G.me.car||[]).some(e=>/^(Elected|Lost the)/.test(e.t))")) { ok = true; break; } }
    assert.ok(ok, "a re-election was held");
    const car = JSON.parse(g.run("JSON.stringify(G.me.car.map(e=>e.t))")).filter(t => /^(Elected|Lost the)/.test(t));
    assert.ok(car.length > 0 && car.every(t => !/legislative seat/.test(t)), "chronicle: " + car.join(" | "));
    assert.ok(car.every(t => t.includes(NAME[off])), "the chronicle names " + NAME[off] + ": " + car.join(" | "));
    const titles = JSON.parse(g.run("JSON.stringify((G.hq&&G.hq.en||[]).concat(G.en?[G.en]:[]).map(e=>e.title).filter(Boolean))"));
    for (const t of titles) assert.ok(!/legislative seat/.test(t), "election title: " + t);
  });
}
test("a state house member's own seat keeps the legislative-seat name", () => {
  assert.equal(newGame("OH", "D", 5).run("kn({k:'seat',ch:'SH'})"), "legislative seat");
  assert.equal(newGame("OH", "D", 5).run("kn({k:'seat',ch:'USH'})"), "U.S. House");
  assert.equal(newGame("OH", "D", 5).run("kn('ush')"), "U.S. House");
  assert.equal(newGame("OH", "D", 5).run("knT({k:'seat',ch:'SH'})"), "State legislative seat");
  assert.equal(newGame("OH", "D", 5).run("knT({k:'seat',ch:'USS'})"), "U.S. Senate");
});
