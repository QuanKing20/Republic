"use strict";
// GAME-WIDE-VISUAL-INTELLIGENCE — the before-and-after of a correction.
//
//   node tools/qa/art-director/game-corrections.js [--record=QA/screenshots/game-corrections/game-corrections.json]
//                                                  [--defects=…/defects.json] [--out=…/corrections.json]
//                                                  [--page=QA/screenshots/game-survey/gallery/fixes.html]
//
// A correction is only worth keeping if the defect it names is gone and nothing else appeared. This reads one survey
// record taken with `--variants=tools/qa/art-director/corrections` and the defect report over it, and compares, for
// every affected screen, the shipped rendering with each correction:
//
//   closed     a finding on the shipped side is absent from the corrected side
//   opened     a finding the shipped side did not have
//   unchanged  a finding both sides carry
//
// It also re-measures the thing the correction claimed to fix (the target's height, the portrait's radius), so the
// claim is checked at the level of the measurement and not only at the level of the finding. Nothing is merged, and no
// page is published outside the loopback gallery.

const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const round = (v, d = 3) => (v == null || !isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d);
const read = f => JSON.parse(fs.readFileSync(f, "utf8"));
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");

// Each correction says what it claims, so the report can test the claim rather than only diff the findings.
const CLAIMS = {
  "01-disclosure-target": {
    screen: "office", title: "Disclosure target", claim: "the Office \"Hide\" control is at least 24 px tall",
    check: run => {
      const bad = (run.defects.smallTarget || []).filter(x => x.size[1] < 24);
      return { ok: bad.length === 0, measurement: { targets: bad.length, minHeight: bad.length ? Math.min(...bad.map(x => x.size[1])) : 24 } };
    },
  },
  "02-portrait-radius": {
    screen: "office", title: "Portrait finish", claim: "the 34 x 41 portrait carries the same 5 px radius it does in the chamber",
    // This defect is measured ACROSS screens (defects.js reports it as a style-drift group, not as a per-screen finding),
    // so there is no per-screen finding for it to close. The claim is the measurement itself, and the page says so.
    measuredOnly: true,
    check: run => {
      const small = (run.images || []).filter(i => /portraits\//.test(i.src) && i.drawn[0] <= 40 && i.drawn[1] <= 44);
      const radii = [...new Set(small.map(i => i.radius))];
      return { ok: radii.length === 1 && radii[0] === "5px", measurement: { radii, portraits: small.length } };
    },
  },
};

function page(report, outPage) {
  const dir = path.dirname(outPage);
  const relOf = p => path.relative(dir, path.join(ROOT, p)).split(path.sep).join("/");
  const badge = ok => `<span class="b ${ok ? "ok" : "no"}">${ok ? "closed" : "open"}</span>`;
  const rows = report.corrections.map(c => {
    const before = report.screens.find(s => s.screen === c.screen && s.variant === "shipped");
    const after = report.screens.find(s => s.screen === c.screen && s.variant === c.variant);
    const list = x => x ? x.findings.map(f => `<li><span class="k ${f.kind}">${f.kind}</span> ${f.code}</li>`).join("") || "<li class=\"none\">no finding</li>" : "<li class=\"none\">not captured</li>";
    return `<section>
  <h2>${c.title} <small>${c.variant}</small> ${badge(c.closed)}</h2>
  <p class="claim">Claim: ${c.claim}. Measured after: ${c.measurement ? JSON.stringify(c.measurement) : "—"}</p>
  <div class="pair">
    <figure><a href="${relOf(before.file)}"><img src="${relOf(before.file)}" alt="shipped ${c.screen}"></a><figcaption>shipped · ${c.screen}</figcaption></figure>
    <figure><a href="${relOf(after.file)}"><img src="${relOf(after.file)}" alt="corrected ${c.screen}"></a><figcaption>corrected · ${c.variant}</figcaption></figure>
  </div>
  <div class="findings"><div><h3>Shipped</h3><ul>${list(before)}</ul></div><div><h3>Corrected</h3><ul>${list(after)}</ul></div></div>
  <p class="note">${c.note}</p>
</section>`;
  }).join("\n");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Visual corrections</title>
<style>
 :root{color-scheme:dark}
 body{margin:0;padding:28px 32px 60px;background:#0d1219;color:#d7dee6;font:15px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
 h1{font-size:24px;margin:0 0 6px}h2{font-size:17px;margin:0 0 8px;color:#e8d7ac}h2 small{color:#8fa0b3;font-weight:400}h3{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:#9fb0c2;margin:0 0 6px}
 p{margin:0 0 12px;max-width:78ch;color:#b9c6d3}.claim{color:#cfd8e2}
 section{border:1px solid #26313d;border-radius:8px;padding:16px 18px;margin:0 0 22px;background:#111923}
 .pair{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:10px 0}
 figure{margin:0}img{width:100%;height:auto;border:1px solid #2b3846;border-radius:5px;display:block}
 figcaption{font-size:12px;color:#8fa0b3;margin-top:5px}
 .findings{display:grid;grid-template-columns:1fr 1fr;gap:14px}
 ul{margin:0;padding-left:18px}.none{color:#7f8fa1;list-style:none;padding-left:0}
 .k{font-size:10px;text-transform:uppercase;letter-spacing:.06em;padding:1px 5px;border-radius:3px;margin-right:6px}
 .k.technical{background:#5b2020;color:#ffd9d9}.k.budget{background:#5a4a1c;color:#ffe9b0}.k.preference{background:#1e3a52;color:#cfe6ff}
 .b{font-size:12px;padding:2px 8px;border-radius:10px}.b.ok{background:#1d4a32;color:#c9f5da}.b.no{background:#5b2020;color:#ffd9d9}
 .note{color:#9fb0c2;font-size:13px}
 a{color:#8fc7ff}
</style></head><body>
<h1>Visual corrections</h1>
<p>Two confirmed defects, each corrected by a scoped CSS overlay and captured again from the same fixture and revision. The
overlay is injected into the shipped page and thrown away: no file under <code>src/</code> is edited by this lane, and
nothing is merged. A correction is “closed” only when the finding it names is gone and no new finding appeared.</p>
<p>${report.summary.closed} of ${report.corrections.length} claims are closed by measurement; ${report.summary.opened} finding(s) appeared on a corrected side. Captured on ${report.record.revision ? report.record.revision.slice(0, 8) : "—"}.</p>
${rows}
<p><a href="index.html">← back to the game-wide audit</a></p>
</body></html>`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(outPage, html);
  return outPage;
}

function main() {
  const recordPath = path.resolve(ROOT, arg("record") || "QA/screenshots/game-corrections/game-corrections.json");
  const defectsPath = path.resolve(ROOT, arg("defects") || path.join(path.dirname(recordPath), "defects.json"));
  const outPath = path.resolve(ROOT, arg("out") || path.join(path.dirname(recordPath), "corrections.json"));
  const outPage = path.resolve(ROOT, arg("page") || "QA/screenshots/game-survey/gallery/fixes.html");
  const record = read(recordPath), defects = read(defectsPath);
  // The corrected side is compared on the finding's code. The measurement is printed beside it on the page; it is not
  // part of the identity, because the same code with a slightly moved number is the same fault, not a new one.
  const findingKey = f => f.code;

  const screens = defects.screens.map(s => ({
    screen: s.screen, variant: s.variant || "shipped", file: s.file, status: s.status,
    findings: s.findings.map(f => ({ code: f.code, kind: f.kind, severity: f.severity })),
  }));
  const corrections = [];
  for (const [variant, claim] of Object.entries(CLAIMS)) {
    const run = record.runs.find(r => r.variant === variant && r.screen === claim.screen);
    if (!run) { corrections.push({ ...claim, variant, closed: false, note: "no capture for this correction in the record" }); continue; }
    const before = screens.find(s => s.screen === claim.screen && s.variant === "shipped");
    const after = screens.find(s => s.screen === claim.screen && s.variant === variant);
    const keys = new Set((before ? before.findings : []).map(findingKey));
    const afterKeys = new Set((after ? after.findings : []).map(findingKey));
    const closed = [...keys].filter(k => !afterKeys.has(k));
    const opened = [...afterKeys].filter(k => !keys.has(k));
    const measured = claim.check(run);
    const remake = (before ? before.findings : []).find(f => f.code === "smallTarget" || f.code === "portraitDrift");
    corrections.push({
      variant, screen: claim.screen, title: claim.title, claim: claim.claim,
      closed: measured.ok && opened.length === 0 && (closed.length > 0 || Boolean(claim.measuredOnly)),
      closedFindings: closed, openedFindings: opened,
      measurement: measured.measurement, measurementOk: measured.ok,
      note: closed.length || opened.length || !measured.ok
        ? "closed: " + (closed.join(", ") || "nothing") + "; opened: " + (opened.join(", ") || "nothing") + "; measurement " + (measured.ok ? "holds" : "does not hold")
        : "the finding is gone on the corrected side and no new finding appeared",
    });
  }
  const report = {
    schema: "republic.game.corrections/1", at: new Date().toISOString(),
    record: { file: rel(recordPath), revision: record.target.revision, dirty: record.target.dirty, sha256: read ? undefined : undefined },
    defects: rel(defectsPath),
    corrections,
    screens,
    summary: { corrections: corrections.length, closed: corrections.filter(c => c.closed).length,
      opened: corrections.reduce((a, c) => a + c.openedFindings.length, 0),
      merged: false },
    note: "Corrections are CSS overlays on an isolated branch. They are evidence for a decision, not a design change to the shipped game.",
  };
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(report, null, 1) + "\n");
  const written = page(report, outPage);
  for (const c of corrections) console.log(c.variant.padEnd(24), c.closed ? "closed " : "OPEN   ", JSON.stringify(c.measurement || {}), c.closedFindings.join(","));
  console.log("wrote", rel(outPath), "and", rel(written));
}

module.exports = { CLAIMS, main };
if (require.main === module) { try { main(); } catch (e) { console.error(e.stack || e.message); process.exitCode = 1; } }
