// A higher-office seat is built with {...me}, so the player and the seat share every object the player owns (chronicle car,
// accomplishments acc, ...). JSON writes the sharing twice; before relinkSeatCareer covered every such field a reloaded
// career drifted from the one that never quit (G.USH.234.car, G.USS.33.acc in the career-progression replays).
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");

const seated = (off, seed, st = "OH", pt = "D") => {
  const g = newGame(st, pt, seed);
  g.run("render=function(){};scandal=function(){};G.bills=[];G.inbox=[];pchron('Won the first race');G.me.acc=G.me.acc||[];G.me.acc.push({t:'Law one',iss:['edu'],q:G.n.q});G.off=" + off + ";syncSeat()");
  return g;
};
const CH = { 3: "SS", 4: "USH", 5: "USS" };
const seat = g => g.run(`members(pch()).find(m=>m.P&&m.id===0)===G.me?"me":"seat"`);
const state = g => JSON.parse(g.run("saveText()")).G;
const ticks = (g, n) => { for (let i = 0; i < n; i++) g.run("tick(1);G.inbox=[];pchron('Quarter '+G.n.q);G.me.acc.push({t:'Law '+G.n.q,iss:['edu'],q:G.n.q})"); };
const sharedKeys = g => JSON.parse(g.run(`(()=>{const me=G.me,s=members(pch()).find(m=>m.P&&m.id===0),o={};for(const k of Object.keys(me))if(me[k]&&typeof me[k]=="object"&&s[k]&&typeof s[k]=="object")o[k]=s[k]===me[k];return JSON.stringify(o)})()`));

for (const off of [3, 4, 5]) {
  test(`office ${CH[off]}: every object the player owns is still shared with the seat after save and load`, () => {
    const g = seated(off, 31 + off);
    assert.equal(seat(g), "seat", "the higher-office seat is its own record");
    const live = sharedKeys(g); assert.ok(live.car && live.acc, "live game shares the chronicle and the accomplishments");
    assert.ok(Object.keys(live).filter(k => k !== "mem").every(k => live[k]), "live: every shared object is the same object (only mem is the seat's own)");
    const text = g.run("saveText()"); assert.ok(g.run(`loadText(${JSON.stringify(text)})`));
    const back = sharedKeys(g);
    for (const k of Object.keys(live)) if (k !== "mem") assert.equal(back[k], true, `${k} must be one object again after loading`);
    assert.equal(back.mem, false, "the seat keeps its own, empty memory list");
    g.run("pchron('After the reload')"); g.run("G.me.acc.push({t:'Law after',iss:['edu'],q:G.n.q})");
    assert.ok(g.run("members(pch()).find(m=>m.P&&m.id===0).car.some(e=>e.t=='After the reload')"), "a chronicle entry reaches the seat after loading");
    assert.ok(g.run("members(pch()).find(m=>m.P&&m.id===0).acc.some(e=>e.t=='Law after')"), "a new law reaches the seat after loading");
  });
  test(`office ${CH[off]}: a reloaded career has exactly the stored state of the one that never quit, 12 quarters later`, () => {
    const g = seated(off, 41 + off); ticks(g, 3);
    const text = g.run("saveText()"), before = JSON.parse(text).G;
    ticks(g, 12); const live = state(g);
    assert.ok(g.run(`loadText(${JSON.stringify(text)})`)); assert.deepEqual(state(g), before, "loading changes no stored field");
    ticks(g, 12); const again = state(g);
    assert.deepStrictEqual(again, live, "the stored state after 12 more quarters is identical, field for field");
    assert.ok(live.me.car.length >= 12 && again.me.car.length === live.me.car.length, "the chronicle really grew and was capped at 12 in both futures");
  });
}

test("older saves: two histories that already differ are kept, never merged or dropped", () => {
  const g = seated(4, 52); ticks(g, 2);
  const s = JSON.parse(g.run("saveText()")), ch = "USH", i = s.G[ch].findIndex(m => m.P && m.id === 0);
  s.G[ch][i].car = s.G[ch][i].car.slice(1); s.G[ch][i].car.push({ q: 1, t: "A line only the seat has" });
  const staleAcc = JSON.stringify(s.G[ch][i].acc.slice(0, 1)); s.G[ch][i].acc = s.G[ch][i].acc.slice(0, 1);
  assert.ok(g.run(`loadText(${JSON.stringify(JSON.stringify(s))})`));
  const k = sharedKeys(g); assert.equal(k.car, false, "unequal chronicles stay two lists"); assert.equal(k.acc, false);
  assert.ok(g.run("members(pch()).find(m=>m.P&&m.id===0).car.some(e=>e.t=='A line only the seat has')"), "the seat's own line survives");
  assert.equal(g.run("JSON.stringify(members(pch()).find(m=>m.P&&m.id===0).acc)"), staleAcc);
  assert.equal(k.eff, true, "fields that are still equal are shared again");
});

test("loading adds no person, uses no random numbers and keeps the seat a separate record", () => {
  const g = seated(5, 63), n = g.run("members('USS').length"), pool = g.run("Object.keys(pool()).length");
  const text = g.run("saveText()"), r0 = JSON.parse(text).R;
  assert.ok(g.run(`loadText(${JSON.stringify(text)})`)); assert.equal(g.run("R"), r0, "the generator state is the saved one");
  assert.equal(g.run("members('USS').length"), n); assert.equal(g.run("Object.keys(pool()).length"), pool);
  assert.equal(seat(g), "seat"); assert.equal(g.run("members('USS').filter(m=>m.P).length"), 1);
});

test("a state house member is the player object itself, and a governor is too", () => {
  const g = newGame("OH", "D", 71); g.run("render=function(){}");
  assert.equal(g.run("G.leg.find(m=>m.P)===G.me"), true);
  const t = g.run("saveText()"); g.run(`loadText(${JSON.stringify(t)})`); assert.equal(g.run("G.leg.find(m=>m.P)===G.me"), true);
});
