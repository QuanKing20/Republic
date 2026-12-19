"use strict";
// CH75: machine-readable generation queue for NEW original portrait identities. Usage: node tools/qa/ch75/queue.js [out.json]
// Demand is MEASURED, not assumed: real careers (3 states x 2 seeds, 9 quarters) are booted in the test harness and every person the game can draw is bucketed by
// presentation (g) and skin tone (sk). Supply is the current library by the same rule the game uses (pfCompatible: same presentation, tone within one step).
// New identities are allocated to the buckets with the largest unmet demand until the library reaches TARGET identities. No image is made here.
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..", "..");
const { load } = require(path.join(ROOT, "tests", "harness.js"));
const OUT = process.argv[2] || path.join(ROOT, "docs/ch75/portrait-queue.json");
const TARGET = 260, STAGES = [{ s: 0, l: "a", age: 28 }, { s: 1, l: "b", age: 42 }, { s: 2, l: "c", age: 57 }, { s: 3, l: "d", age: 72 }, { s: 4, l: "e", age: 85 }];
const LIB = fs.readFileSync(path.join(ROOT, "assets/portraits/index.js"), "utf8");
const demand = {}, careers = []; let total = 0;
for (const [st, seed] of [["OH", 7], ["OH", 19], ["CA", 11], ["CA", 23], ["TX", 5], ["TX", 31]]) {
  const g = load(); vm.runInContext(LIB, g.ctx); g.run("PFL=PLIB;ST.pf=1");
  g.run(`newGame({st:'${st}',pt:'D',sd:'${seed}',se:'comp',nm:'T',ix:-40,start:'office',pri:['edu']});render=function(){}`);
  for (let i = 0; i < 9; i++) g.run("tick(1);G.inbox=[]");
  const people = g.run(`(()=>{const o=[],seen=new Set(),home=G.home;const add=m=>{if(!m||m.P||!(m.id>0)||seen.has(m.id))return;seen.add(m.id);const a=lookOf(m);o.push([a.g==null?0:a.g,a.sk==null?3:a.sk])};
    for(const c of CHALL)for(const m of members(c))if(c==="SH"||c==="SS"||m.st===home)add(m);for(const m of Object.values(G.pool||{}))add(m);return o})()`);
  careers.push({ st, seed, people: people.length }); total += people.length;
  for (const [pg, sk] of people) { const k = pg + "/" + sk; demand[k] = (demand[k] || 0) + 1 }
}
const lib = (() => { const c = {}; vm.runInNewContext(LIB + ";this.PLIB=PLIB", c); return c.PLIB; })();
const avgPeople = total / careers.length, cells = Object.keys(demand).sort();
const supply = k => { const [g, sk] = k.split("/").map(Number); return lib.filter(e => e.g === g && e.sk.some(x => Math.abs(x - sk) <= 1)).length };
const share = {}; for (const k of cells) share[k] = demand[k] / total;
// Greedy: repeatedly add an identity (anchored on the cell with the highest demand-per-compatible-identity) until TARGET.
const added = [], pool = lib.map(e => ({ g: e.g, sk: e.sk })), count = (g, sk) => pool.filter(e => e.g === g && e.sk.some(x => Math.abs(x - sk) <= 1)).length;
while (pool.length < TARGET) {
  let best = null, bs = -1;
  for (const k of cells) { const [g, sk] = k.split("/").map(Number), sc = demand[k] / (count(g, sk) + 1); if (sc > bs) { bs = sc; best = [g, sk] } }
  const [g, sk] = best, e = { g, sk: sk >= 7 ? [6, 7] : [sk, sk + 1] }; pool.push(e); added.push(e);
}
// Deterministic attribute plan inside each presentation: hair colour group (0 black, 1 brown, 2 red, 3 blond), beard (masculine only), glasses.
const h = (a, b) => { let x = 2166136261; const s = a + "|" + b; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619) } return (x >>> 0) / 4294967296 };
const SKINW = ["very fair", "fair", "light tan", "tan olive", "medium brown", "brown", "dark brown", "deep dark brown"];
const HAIRW = ["black", "dark brown", "auburn", "light brown"], HAIRG = [0, 1, 2, 3];
const CLOTH = { 0: ["a dark navy blazer and white blouse", "a charcoal blazer and soft blue blouse", "a deep green jacket and cream blouse", "a black blazer and pearl necklace"], 2: ["a dark navy suit, white shirt and blue tie", "a charcoal suit, white shirt and burgundy tie", "a grey suit, light blue shirt and navy tie", "a black suit and white shirt, open collar"] };
const STYLE = "formal oil painting portrait, realistic face, subtle brush strokes, muted natural colors, head and shoulders, head centred with space above, facing the camera, plain solid dark navy studio backdrop, soft even frontal lighting";
const NEG = "cartoon, anime, 3d render, deformed, blurry, text, signature, watermark, frame, border, cropped head, profile view, extra limbs, hands, teeth, saturated, neon, celebrity, real person, likeness of a famous person";
const AGEW = { 28: "about 28 years old, youthful smooth skin", 42: "about 42 years old, faint lines around the eyes", 57: "about 57 years old, visible lines, hair greying at the temples", 72: "about 72 years old, deep lines, white hair", 85: "about 85 years old, deep wrinkles, thin white hair" };
const ids = added.map((e, n) => {
  const num = String(n + 1).padStart(3, "0"), id = "cx75" + num, fem = e.g === 0, hairI = Math.floor(h(id, "hair") * (fem ? 4 : 4)), fh = !fem && h(id, "fh") < .3 ? 1 : 0, gl = h(id, "gl") < .25 ? 1 : 0;
  const base = `${SKINW[e.sk[0]]}-skinned ${fem ? "woman" : "man"} with ${HAIRW[hairI]} hair${fh ? " and a short trimmed beard" : ""}${gl ? ", wearing glasses" : ""}`, cloth = CLOTH[e.g][Math.floor(h(id, "cl") * 4)];
  return { id, g: e.g, sk: e.sk, hc: HAIRG[hairI], fh, gl, b: [0, 1, 2, 3, 4], n: 5, stageFiles: STAGES.map(s => id + s.l + ".webp"),
    group: { base: STAGES[1].l, order: ["b", "a", "c", "d", "e"], rule: "Paint stage b (age 42) first from the prompt; every other stage is image-to-image from the approved b image so one face ages across five stages" },
    seed: 75000 + n * 10,
    stages: STAGES.map(s => ({ stage: s.s, file: id + s.l + ".webp", age: s.age, mode: s.s === 1 ? "text-to-image" : "image-to-image", strength: s.s === 1 ? null : [.55, 0, .5, .55, .6][s.s], seed: 75000 + n * 10 + s.s,
      prompt: `head and shoulders portrait of a ${base}, ${AGEW[s.age]}, wearing ${cloth}, neutral calm expression, looking at the camera, ${STYLE}`, negative: NEG })) };
});
const q = {
  schema: "republic-ch75-portrait-queue/1", generated: "deterministic (no clock, no network)", purpose: "New original painted identities so a career can show distinct faces for most people it draws.",
  rules: { originality: "Every face is invented. Prompts name no real person, never ask for a likeness, and reject outputs that resemble a recognisable person.", cost: "Free local generation only (ComfyUI with an open-licence checkpoint chosen and recorded by the operator). No paid API.",
    ids: "cx75NNN + stage letter a-e, 5 stages each (ages ~28, 42, 57, 72, 85); the file name is the identity and is never reused or renamed.", import: "node tools/qa/ch75/art-import.py validate <dir> (fail-closed); only then add the printed entries to assets/portraits/index.js, then pid75Import()" },
  measured: { careers, demandPeople: total, averagePeoplePerCareer: +avgPeople.toFixed(1), currentLibrary: lib.length, target: TARGET, newIdentities: ids.length, newImages: ids.length * 5,
    demandByCell: Object.fromEntries(cells.map(k => [k, { people: demand[k], share: +(share[k] * 100).toFixed(2), supplyNow: supply(k), supplyAfter: count(...k.split("/").map(Number)) }])) },
  quotas: (() => { const o = {}; for (const e of added) { const k = (e.g === 0 ? "feminine" : "masculine") + " sk" + e.sk[0] + "-" + e.sk[1]; o[k] = (o[k] || 0) + 1 } return o })(),
  identities: ids
};
fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(q, null, 1) + "\n");
console.log(JSON.stringify({ out: OUT, newIdentities: ids.length, images: ids.length * 5, avgPeople: q.measured.averagePeoplePerCareer, quotas: q.quotas }, null, 1));
