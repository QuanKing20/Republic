"use strict";
// Scores the repository's visual detector on a sealed, independently authored held-out corpus (heldout.js).
// Order of operations is the point: (1) generate, (2) prove disjoint from development data, (3) seal ids/content/labels, (4) admit against the ledger
// (a different detector revision on an already-scored set is refused), (5) only then render and run the detector.
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");
const S = require("./stats"), D = require("./detector"), H = require("./heldout"), DS = require("./dataset"), M = require("./mutate");

const ADVISORY = new Set(["contrast.comfort", "target.small", "state.colour-only", "clip.truncated", "text.tiny"]);
const stripTags = html => html.replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const rawFamily = f => f.check;

/** Development data = the fixtures the audit was built and calibrated on. */
function developmentCases(root) {
  const out = [];
  const hold = require(path.join(root, "tools/qa/visual/fixtures/design-holdout"));
  for (const family of hold.families) for (let i = 0; i < hold.sampleCount; i++) for (const defective of [true, false]) { const f = hold.fixture(family, i, defective); out.push({ id: "dev171:" + family + ":" + i + ":" + defective, contentSha256: DS.sha256(f.markup), text: stripTags(f.markup) }); }
  for (const name of ["clean.html", "defects.html"]) { const f = path.join(root, "tools/qa/visual/fixtures", name); if (fs.existsSync(f)) { const html = fs.readFileSync(f, "utf8"); out.push({ id: "dev:" + name, contentSha256: DS.sha256(html), text: stripTags(html) }); } }
  return out;
}
const VALID = { // does the labelled situation really hold in the rendered page? (independent of the detector)
  "contrast.text": (e, n) => { const cs = getComputedStyle(e), p = x => x.match(/[\d.]+/g).slice(0, 3).map(Number), lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, L = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    const a = L(p(cs.color)), b = L(p(getComputedStyle(e.parentElement).backgroundColor)), q = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); return Math.abs(q - n.ratio) < 0.06; },
  "clip.text": (e, n, d) => (d ? e.scrollWidth > e.clientWidth + 2 : e.scrollWidth <= e.clientWidth + 2 || getComputedStyle(e).textOverflow === "ellipsis"),
  "heading.duplicate": (e, n, d) => { const hs = [...document.querySelectorAll("h2")].filter(h => h.textContent === e.textContent); return d ? hs.length === 2 && Math.abs(hs[1].getBoundingClientRect().y - hs[0].getBoundingClientRect().y) < 400 : hs.length === 1 || Math.abs(hs[1].getBoundingClientRect().y - hs[0].getBoundingClientRect().y) > 900; },
  "section.empty": (e, n, d) => { const s = e.parentElement; return d ? s.textContent.trim() === e.textContent.trim() : s.textContent.trim().length > e.textContent.trim().length + 3; },
  "clip.page-overflow": (e, n, d) => (document.documentElement.scrollWidth > innerWidth + 2) === d,
  occlusion: (e, n, d) => { const r = e.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return (top !== e) === d; },
  "target.small": (e, n, d) => { const r = e.getBoundingClientRect(); return (Math.min(r.width, r.height) < 24) === d; },
  "text.tiny": (e, n, d) => (parseFloat(getComputedStyle(e).fontSize) < 9) === d,
  // the gradient family is constructed so that both stops keep the labelled side of the threshold; here only the ink is confirmed
  "contrast.gradient": (e, n) => getComputedStyle(e).color.startsWith("rgb") && getComputedStyle(e.parentElement).backgroundImage.includes("gradient"),
};

async function run({ root, out, salt = "v1", perFamily = 24, ledger, families }) {
  const det = D.load(root), all = H.generate({ salt, perFamily }), cases = families ? all.filter(c => families.includes(c.family)) : all;
  const toSeal = cases.map(c => ({ id: c.id, contentSha256: DS.sha256(c.html + JSON.stringify(c.viewport)), text: stripTags(c.html), label: c.label }));
  DS.assertDisjoint(developmentCases(root), toSeal);
  const manifest = DS.seal(toSeal, { split: "heldout", generator: "tools/qa/eval/heldout.js", generatorSha256: DS.sha256(fs.readFileSync(path.join(__dirname, "heldout.js"), "utf8")) });
  const entry = DS.admit(ledger, manifest, det.sha256);
  fs.mkdirSync(path.join(out, "png"), { recursive: true });
  fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify(manifest, null, 1) + "\n", { flag: "wx" });
  const browser = await chromium.launch({ args: ["--force-color-profile=srgb", "--font-render-hinting=none"] }), rows = [];
  try {
    for (const c of cases) {
      const page = await browser.newPage({ viewport: c.viewport, deviceScaleFactor: 1 });
      try {
        await page.setContent(c.html); await page.evaluate(() => document.fonts.ready);
        const subject = await page.evaluate(() => { const box = [...document.querySelectorAll("#subject, #subject2")].map(e => e.getBoundingClientRect()), x0 = Math.min(...box.map(r => r.x)), y0 = Math.min(...box.map(r => r.y)), x1 = Math.max(...box.map(r => r.x + r.width)), y1 = Math.max(...box.map(r => r.y + r.height)); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; });
        const familyKey = c.label.check, check = VALID[c.family] || VALID[familyKey], defective = c.label.defective;
        const valid = check ? await page.evaluate(({ f, n, d }) => { const e = document.querySelector("#subject"); return (0, eval)("(" + f + ")")(e, n, d); }, { f: check.toString(), n: c.notes, d: defective }) : true;
        const res = await det.inspect(page, c.id, "heldout");
        const file = path.join(out, "png", c.id.replace(/[^a-z0-9.-]/gi, "_") + ".png"); fs.writeFileSync(file, res.buf);
        const label = { ...subject, x: subject.x - 4, y: subject.y - 4, w: subject.w + 8, h: subject.h + 8 };
        const equiv = H.EQUIV[familyKey] || [familyKey], match = res.findings.filter(f => equiv.includes(f.check));
        const hit = match.filter(f => f.rect && (M.centreIn(f.rect, label) || M.iou(f.rect, label) >= 0.3 || (f.selector && f.selector.includes("#subject"))));
        const unmatched = res.findings.filter(f => !hit.includes(f)), review = res.review.filter(f => equiv.includes(f.check));
        rows.push({ id: c.id, family: c.family, check: familyKey, defective, stratum: c.label.stratum, valid, notes: c.notes, png: path.relative(out, file),
          findings: res.findings.map(f => ({ check: f.check, severity: f.severity, selector: f.selector, rect: f.rect })), review: res.review.map(f => ({ check: f.check, selector: f.selector })),
          detected: hit.length > 0, rightFamilyElsewhere: match.length > 0 && hit.length === 0, abstained: hit.length === 0 && review.length > 0,
          unmatched: unmatched.map(f => ({ check: f.check, advisory: ADVISORY.has(f.check), selector: f.selector })) });
      } catch (error) { rows.push({ id: c.id, family: c.family, check: c.label.check, defective: c.label.defective, stratum: c.label.stratum, valid: false, error: String(error.message).split("\n")[0].slice(0, 160) }); }
      finally { await page.close(); }
    }
  } finally { await browser.close(); }
  DS.record(ledger, entry);
  const report = { schema: "republic.eval.heldout/1", split: manifest.id, labelsSha256: manifest.labelsSha256, detectorSha256: det.sha256, salt, perFamily, browser: null, rows, summary: summarise(rows) };
  fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 1) + "\n");
  return report;
}

const ratio = S.ratio;
function metrics(rows) {
  const ok = rows.filter(r => r.valid), pos = ok.filter(r => r.defective), neg = ok.filter(r => !r.defective);
  const tp = pos.filter(r => r.detected).length, fn = pos.length - tp, abst = pos.filter(r => !r.detected && r.abstained).length;
  const fpPages = neg.filter(r => r.unmatched === undefined ? false : r.findings.length > 0), fpStrict = neg.filter(r => r.findings.some(f => !ADVISORY.has(f.check)));
  const extra = ok.flatMap(r => (r.unmatched || []).filter(u => !u.advisory)).length;
  const fpCount = extra, precision = tp + fpCount ? ratio(tp, tp + fpCount) : null;
  return { positives: pos.length, negatives: neg.length, tp, fn, missedButAbstained: abst, recall: ratio(tp, pos.length), recallInterval: S.wilson(tp, pos.length), unmatchedFindings: fpCount, precision, precisionInterval: S.wilson(tp, tp + fpCount),
    cleanPagesWithAnyFinding: fpPages.length, cleanPagesWithNonAdvisoryFinding: fpStrict.length, falsePositiveRateClean: ratio(fpStrict.length, neg.length), falsePositiveInterval: S.wilson(fpStrict.length, neg.length), falsePositiveUpper: S.upperBound(fpStrict.length, neg.length),
    misplaced: pos.filter(r => r.rightFamilyElsewhere).length };
}
function summarise(rows) {
  const out = { invalid: rows.filter(r => !r.valid).map(r => ({ id: r.id, error: r.error || "label predicate failed" })), perFamily: {}, byStratum: {} };
  const clear = rows.filter(r => r.stratum === "clear" || r.stratum === "contained-scroll" || r.stratum === "legitimate-repeat");
  out.headline = metrics(clear.filter(r => !["text.tiny", "target.small"].includes(r.check)));
  out.advisoryFamilies = metrics(clear.filter(r => ["text.tiny", "target.small"].includes(r.check)));
  for (const f of H.FAMILY_ORDER) out.perFamily[f] = metrics(rows.filter(r => r.family === f));
  for (const s of [...new Set(rows.map(r => r.stratum))]) out.byStratum[s] = metrics(rows.filter(r => r.stratum === s));
  out.all = metrics(rows);
  return out;
}
module.exports = { run, summarise, metrics, developmentCases, VALID, ADVISORY };
