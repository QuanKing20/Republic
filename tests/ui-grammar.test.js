// UI grammar scan: opens the desktop preview in a real browser and checks rendered text, labels, tooltips,
// guide and encyclopedia copy for common grammar, unit and sign errors. Skips without Playwright.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
const URL = pathToFileURL(path.join(ROOT, "desktop-preview/index.html")).href;
const RULES = [
  ["doubled word", /\b([A-Za-z]{3,})\s+\1\b/i],
  ["a before vowel sound", /\ba (?!us|uni|one|eu|use|ubi|ura|uti|U\.S|euro|ewe)[aeiou]\w+/],
  ["an before consonant", /\ban (?!hour|honest|honor|heir|MRI|SUV|FBI|NRC|EPA|FERC|EIA|HVAC|ICE|NGO|HR|X|FAA|FDA|FCC|FEMA|GAO|CBO|OMB|LLC|MBA|NRA|NSA|OPEC|RICO|SEC|SSA|TSA|USDA|VA|CDC|DHS|DOJ|DOL|DOD|DOE|HUD|NASA|NATO|U\.S)[bcdfgjklmnpqrstvwxyz]\w+/],
  ["one with plural noun", /(?<![\d.,])1\s(?:seats|incumbents|points|comebacks|votes|bills|members|colleagues|years|days|months|quarters|states|districts|orders|departments|cases|justices|senators|representatives|governors|presidents|people|voters|delegates|petitions|signatures|sponsors|cosponsors|amendments|hearings|witnesses|agencies|programs|projects|plants|jobs|workers|residents|households|businesses|firms|banks|schools|hospitals|prisons|courts|judges|terms|slots|actions|options|choices|stories|items|entries|awards|moments|events|wins|losses|gains|swings|changes|races|primaries|runoffs|caucuses|committees|subcommittees|chapters|sections|articles|clauses|lines|words|characters|advisers|aides|staffers|officials|executives|managers|directors|commissioners|chairs|leaders|allies|rivals|opponents|friends|enemies|donors|supporters|volunteers|organizers|reporters|journalists|papers|outlets|headlines|pieces|minutes|hours|weeks)\b/],
  ["zero with singular noun", /(?<![\d.,])0\s(?:seat|incumbent|point|comeback|vote|bill|member|colleague|year|day|month|quarter|state|district|order|department|case|justice|senator|representative|governor|president|person|voter|delegate|petition|signature|sponsor|cosponsor|amendment|hearing|witness|agency|program|project|plant|job|worker|resident|household|business|firm|bank|school|hospital|prison|court|judge|term|slot|action|option|choice|story|item|entry|award|moment|event|win|loss|gain|swing|change|race|primary|runoff|caucus|committee|chapter|section|article|clause|line|word|character)\b/],
  ["abbreviated points", /\b\d+(?:\.\d+)?\s(?:pt|pts|pp)\b/],
  ["negative zero", /[−-]0\.0\b/],
  ["healthcare one word", /\bhealthcare\b/i],
  ["abbreviated years", /\b(?:1 yr|\d+ yrs)\b/],
  ["hyphen-minus negative or range", /(?:^|[\s(·:])-\d|\d-\d/],
  ["raw millions", /\$\d[\d,.]*M\b/],
  ["raw value", /\b(undefined|NaN|\[object|null)\b/],
  ["double space", /\S {2,}\S/],
  ["lowercase sentence start", /(?<!vs|etc|e\.g|i\.e|U\.S|No|Jr|Sr|St|Mt|Dr|Mr|Ms|Mrs)\. [a-z]{3,} [a-z]/],
  ["its/it's", /\b(?:its a|its the|its been|its not|it's own|it's the|it's a)\b/i],
  ["your/you're", /\byour (?:welcome|right|wrong|invited|fired|hired|elected)\b/i],
  ["their/there", /\b(?:their is|their are|there own|they're own|they're is)\b/i],
  ["there is plural", /\bthere (?:is|was) (?:many|several|two|three|four|five|six|seven|eight|nine|ten|\d+ (?:states|seats|bills|members|votes|days|years))\b/i],
  ["less count noun", /\bless (?:people|voters|seats|votes|bills|states|members|days|years|points|jobs|dollars|cases|justices|senators)\b/i],
  ["could of", /\b(?:could|would|should)\s+of\b/i],
  ["more then", /\b(?:more|less|rather|other) then\b/i],
  ["agree 1 have/are", /(?<![\d.,])1 (?:[a-z]+ )?(?:have|are|were|do)\b/i],
  ["agree 0 is/has", /(?<![\d.,])0 (?:[a-z]+ )?(?:is|was|has|does)\b/i],
  ["Democrat adjective", /\bDemocrat (?:Party|party|voters|legislators|members|senators|representatives|governor|candidate|caucus|primary|state|states|leader|leaders|majority|minority|control|president|nominee|platform|ticket|campaign|county|district)\b/],
  ["different than", /\bdifferent than\b/i],
  ["comprised of", /\bcomprised of\b/i],
  ["e.g. no comma", /\be\.g\. (?!,)/],
  ["i.e. no comma", /\bi\.e\. (?!,)/],
  ["space before percent", /\d\s%/],
  ["British spelling", /\b(?:colour|labour|centre|defence|programme|organise|recognise|licence|travelling|modelling|judgement|grey|whilst|amongst|analyse|authorise|favour|honour|behaviour|neighbour|theatre|metre|litre|cheque|fulfil|enrol|counsellor)\b/i],
];
const collect = p => p.evaluate(() => {
  const out = [];
  if (document.body) out.push(...document.body.innerText.split(/\n+/));
  document.querySelectorAll("[data-t]").forEach(e => out.push(e.getAttribute("data-t")));
  document.querySelectorAll("[title]").forEach(e => out.push(e.getAttribute("title")));
  document.querySelectorAll("[aria-label]").forEach(e => out.push(e.getAttribute("aria-label")));
  document.querySelectorAll("[placeholder]").forEach(e => out.push(e.getAttribute("placeholder")));
  try {
    if (typeof G !== "undefined" && G) {
      for (const x of (G.news || [])) out.push(x.h, x.b);
      for (const x of (G.inbox || [])) { out.push(x.t, x.h, x.title, x.b, x.body, x.why); for (const o of (x.opts || [])) out.push(o.l); }
      for (const x of ((G.al && G.al.log) || [])) out.push(x.t, x.x, x.h, x.b);
      for (const x of (G.dig || [])) out.push(x.t, x.b);
      for (const b of [...(G.bills || []), ...(G.done || [])]) out.push(b.t, b.title, b.txt, b.text);
      if (G.sx && Array.isArray(G.sx.st)) for (const s of G.sx.st) { out.push(s.t, s.title, s.b, s.body, s.kicker); for (const o of (s.opts || [])) out.push(o.l, o.t); }
    }
  } catch (e) { }
  return out.filter(x => typeof x === "string");
});
async function collectPage(p, out) {
  for (const s of await collect(p)) for (const l of String(s).split(/\r?\n/)) {
    const t = l.replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").trim();
    if (t) out.push(t);
  }
}
test("rendered UI, labels, tooltips, guide and encyclopedia copy have no common grammar errors", { skip: pw ? false : "playwright is not installed (set NODE_PATH to the project node_modules)", timeout: 600000 }, async () => {
  const b = await pw.chromium.launch(), seen = new Set(), errs = [];
  try {
    // guide and encyclopedia static text
    const gp = await b.newPage();
    await gp.goto(URL); await gp.waitForTimeout(400);
    const guide = await gp.evaluate(() => {
      const ht = h => { const d = document.createElement("div"); d.innerHTML = String(h).replace(/<\/(?:p|li|div|tr|h[1-6]|summary|details|ul|ol|table)>/gi, "\n").replace(/<br\s*\/?>/gi, "\n").replace(/<\/t[dh]>/gi, " "); const t = d.textContent || ""; d.remove(); return t; };
      const r = [];
      try { for (const x of GT) r.push(x.t, ht(x.h)); } catch (e) { r.push("GT-ERR " + e); }
      try { for (const x of GX) r.push(x.t, ht(x.h)); } catch (e) { r.push("GX-ERR " + e); }
      return r;
    });
    guide.forEach(s => typeof s === "string" && String(s).split(/\r?\n/).forEach(l => l.trim() && seen.add(l.replace(/\s+/g, " ").trim())));
    await collectPage(gp, []); await gp.close();

    const base = { st: "OH", pt: "D", sd: 21, nm: "Dana Whitfield", start: "office", age: 50, se: "comp", pri: ["edu", "hlt"] };
    const scenarios = [
      [base, "", 2],
      [{ ...base, start: "citizen", st: "CA" }, "", 2],
      [base, 'G.off=1;syncSeat();setExec("gov",G.me)', 2],
      [base, 'G.off=2;syncSeat();setExec("pres",G.me)', 2],
      [base, 'G.off=4;syncSeat()', 2],
      [base, 'G.off=5;syncSeat()', 2],
      [base, 'G.off=-1;G.run="none";syncSeat()', 2],
    ];
    for (const [cfg, setup, ticks] of scenarios) {
      const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
      p.on("pageerror", e => errs.push(String(e)));
      try {
        await p.goto(URL); await p.waitForTimeout(350);
        await collectPage(p, []); // menu
        const tabs = await p.evaluate(() => TABS.map(t => t[0]));
        await p.evaluate(({ cfg, setup }) => { startFresh(); newGame(cfg); G.intro = 0; MN.on = 0; (0, eval)(setup || ""); render(); }, { cfg, setup });
        await p.waitForTimeout(150);
        const out = [];
        for (let q = 0; q < ticks; q++) {
          await p.evaluate(() => { try { G.cap = 9; tick(1); } catch (e) { } });
          for (const t of tabs) {
            try { await p.evaluate(t => { tab = t; PRO = null; HLP = 0; MNU = 0; render(); }, t); await collectPage(p, out); } catch (e) { errs.push("tab " + t + ": " + e.message); }
          }
          for (const code of ["MNU=1;PRO=null;HLP=0;render()", "openGuide(undefined); render()", "openGuide('welcome',0); render()"]) {
            try { await p.evaluate(code); await collectPage(p, out); } catch (e) { }
          }
        }
        out.forEach(s => seen.add(s));
      } finally { await p.close(); }
    }
  } finally { await b.close(); }
  assert.deepEqual(errs.slice(0, 5), [], "no page errors while scanning");
  assert.ok(seen.size > 1200, "the scan must read real text, got " + seen.size);
  const bad = [];
  for (const s of seen) for (const [name, re] of RULES) if (re.test(s)) { bad.push(name + ": " + s.slice(0, 300)); break; }
  assert.deepEqual(bad.slice(0, 10), []);
});
