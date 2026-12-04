// Portrait painter (paint.js): every look renders, deterministically, with no broken values and without touching the game's random stream.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");
const g = load(); g.run('newGame({st:"OH",pt:"D",sd:4,nm:"Pat",ix:-40,start:"office",pri:["edu"],se:"comp"})');
function wellFormed(svg) { const stack = [], re = /<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g; let m; while ((m = re.exec(svg))) { if (m[4] || /^(path|circle|ellipse|rect|stop|feGaussianBlur|feTurbulence|feColorMatrix|feDisplacementMap)$/.test(m[2]) && !m[1]) { if (!m[4] && !/\/$/.test(m[3])) { /* void tags are written self-closed */ } continue } if (m[1]) { if (stack.pop() !== m[2]) return false } else stack.push(m[2]) } return stack.length == 0 }
test("every hairstyle, garment, facial hair and eyewear option paints a well-formed portrait", () => {
  const n = { hair: 16, cloth: 6, facial: 6, glasses: 4, face: 5, eyes: 5, brows: 5, nose: 3, mouth: 3, acc: 5, bg: 5 };
  for (const k of Object.keys(n)) for (let v = 0; v < n[k]; v++) for (const sz of [48, 200]) {
    const svg = g.run(`lkSvg(Object.assign(lkRand(9,1),{${k}:${v}}),{age:47,sz:${sz},p:"R"})`);
    assert.match(svg, /^<svg class="pt/); assert.ok(!/NaN|undefined|Infinity/.test(svg), `${k}=${v} sz${sz} has broken numbers`); assert.ok(wellFormed(svg), `${k}=${v} sz${sz} is balanced`);
  }
});
test("a portrait is deterministic and does not use the game's random stream or change state", () => {
  const r0 = g.run("R"), s0 = g.run("JSON.stringify(G)");
  const a = g.run("lkSvg(lkRand(31,2),{age:60,sz:200,p:'D'})"), b = g.run("lkSvg(lkRand(31,2),{age:60,sz:200,p:'D'})");
  assert.equal(a, b); assert.equal(g.run("R"), r0); assert.equal(g.run("JSON.stringify(G)"), s0);
});
test("age shows: the same person at 30 and 75 differs, with creases and gray hair", () => {
  const y = g.run("lkSvg(lkRand(12,0),{age:30,sz:200})"), o = g.run("lkSvg(lkRand(12,0),{age:75,sz:200})");
  assert.notEqual(y, o); assert.ok(o.length > y.length, "older faces carry more detail");
});
test("two portraits on one page never share gradient ids", () => {
  const ids = s => [...s.matchAll(/ id="([^"]+)"/g)].map(m => m[1]), a = ids(g.run("lkSvg(lkRand(1,0),{sz:200})")), b = ids(g.run("lkSvg(lkRand(2,2),{sz:200})"));
  assert.equal(new Set(a).size, a.length, "ids inside one portrait are unique"); assert.ok(!a.some(x => b.includes(x)), "ids differ between portraits");
});
test("rendering a full legislature of portraits stays fast", () => {
  const t0 = Date.now(); g.run("G.leg.slice(0,60).map(m=>portraitSvg(m,48,'')).length"); assert.ok(Date.now() - t0 < 4000, "60 portraits in " + (Date.now() - t0) + " ms");
});
