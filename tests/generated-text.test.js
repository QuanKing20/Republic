// Grammar scan: plays careers in the desktop preview (several states and parties, seven years each) and checks the generated
// news, inbox and history text for common errors. Skips without Playwright.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
const RULES = [
  ["doubled word", /\b([A-Za-z]{3,})\s+\1\b/],
  ["a before a vowel sound", /\ba (?!us|uni|one|eu|use|ubi|ura|uti)[aeiou]\w+/i],
  ["an before a consonant", /\ban (?!hour|honest|honor|heir|MRI|SUV|FBI|NRC|EPA|FERC|EIA|HVAC|ICE|NGO|HR|X)[bcdfgjklmnpqrstvwxyz]\w+/],
  ["1 with a plural noun", /(?<![\d.,])1 (?:seats|incumbents|points|comebacks|votes|bills|members|colleagues|years|days|months|quarters|states|districts|orders|departments|cases|justices|senators|representatives|governors|presidents|people|voters|delegates|petitions|signatures|amendments|hearings|witnesses|agencies|programs|projects|jobs|workers|residents)\b/],
  ["0 with a singular noun", /(?<![\d.,])0 (?:seat|incumbent|point|vote|bill|member|year|day|month|quarter|state|district|order|case|justice|senator|representative|governor|president|person|voter|delegate|petition|hearing|witness|agency|program|project|job|worker|resident)\b/],
  ["abbreviated points in a sentence", /\b\d+(?:\.\d+)?\s(?:pt|pts|pp)\b/],
  ["negative zero", /[−-]0\.0\b/],
  ["abbreviated years", /\b(?:1 yr|\d+ yrs)\b/],
  ["hyphen as a minus sign", /(?:^|[\s(·:"])-\d|\bnet -\d/],
  ["money as raw millions or yrs", /\$\d[\d,.]*M\b/],
  ["office title used as an adjective", /\b(?:the|The) (?:Governor|President) race\b/],
  ["double space", /\S {2,}\S/],
  ["raw value", /\b(undefined|NaN|\[object|\$\{)/],
  ["possessive without a noun", /(?:Speaker|Gov\.|Governor) [^|.]*’s the /],
  ["sentence starts in lowercase", /(?<!vs|etc|e\.g|i\.e)\. [a-z]{3,} [a-z]/],
];
async function play(b, st, pt, seed) {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } }), out = [];
  try {
    p.setDefaultTimeout(15000);
    await p.goto(pathToFileURL(path.join(ROOT, "desktop-preview/index.html")).href);
    await p.locator('button[onclick="mnNew()"]').click();
    const fresh = p.locator('button[onclick="startFresh()"]');
    await p.locator('button[onclick="startFresh()"], #pfg, #ng-nm').first().waitFor({ state: "visible" });
    if (await fresh.isVisible()) { await fresh.click(); await p.locator("#pfg, #ng-nm").first().waitFor({ state: "visible" }); }
    if (await p.locator("#pfg").isVisible()) { await p.locator('#pfg button[data-g="pid"]').first().click(); await p.locator("#wnext").click(); }
    await p.locator("#ng-nm").fill("Dana Whitfield"); await p.locator("#wnext").click();
    await p.click(`[data-g="pa"][data-v="${pt}"]`); await p.click("#wnext"); await p.click('[data-g="bg"][data-v="owner"]'); await p.click("#wnext");
    await p.locator('[data-g="start"][data-v="office"]').click(); await p.locator("#ng-st").selectOption(st); await p.locator("#wnext").click();
    await p.evaluate(() => { const d = document.querySelector("details.wz-adv"); if (d) d.open = true; }); await p.locator("#ng-sd").fill(String(seed)); await p.locator("#wnext").click();
    await p.locator("#main-content").waitFor({ state: "visible" }); await p.locator("#st-go").click();
    for (let q = 0; q < 28; q++) {
      const o = await p.evaluate(() => { G.cap = 4; tick(1); return [...(G.news || []).slice(0, 30).flatMap(x => [x.h, x.b]), ...(G.inbox || []).flatMap(x => [x.t || x.h || x.title, x.b || x.body, x.why]), ...((G.al && G.al.log) || []).slice(-30).map(x => x.t || x.x), ...(G.dig || []).map(x => x.t)]; });
      out.push(...o);
    }
  } finally { await p.close(); }
  return out;
}
test("generated news, inbox and history text has no common grammar errors", { skip: pw ? false : "playwright is not installed", timeout: 600000 }, async () => {
  const b = await pw.chromium.launch(), seen = new Set();
  try {
    let seed = 100;
    for (const [st, pt] of [["OH", "D"], ["TX", "R"], ["CA", "D"], ["WY", "R"]]) (await play(b, st, pt, ++seed)).forEach(s => typeof s == "string" && seen.add(s));
  } finally { await b.close(); }
  assert.ok(seen.size > 500, "the scan must read real text");
  const bad = [];
  for (const s of seen) for (const [name, re] of RULES) if (re.test(s)) bad.push(name + ": " + s.slice(0, 400));
  assert.deepEqual(bad.slice(0, 10), []);
});
