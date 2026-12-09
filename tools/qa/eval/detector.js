"use strict";
// Adapter that runs the audit under test (the repository's own visual audit core) on any Playwright page: the SAME auditView/judgeAll source text
// is lifted from tools/qa/visual-audit.js of the checkout being evaluated, so a change to the audit is a change to what is measured.
// The adapter adds nothing to the judgement; it only supplies the bindings that file gets from its command line.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const sha = text => createHash("sha256").update(text).digest("hex");

function load(root) {
  const file = path.join(root, "tools/qa/visual-audit.js"), text = fs.readFileSync(file, "utf8");
  const a = text.indexOf("/** Judge the current view of `page`"), b = text.indexOf("/** Walk the Tab order");
  if (a < 0 || b < a) throw Error("visual-audit.js no longer has the expected auditView/judgeAll block; the adapter must be reviewed");
  const C = require(path.join(root, "tools/qa/visual/core")), COL = require(path.join(root, "tools/qa/visual/collect")), PNG = require(path.join(root, "tools/qa/visual/png"));
  const factory = new Function("C", "COL", "PNG", "arg", text.slice(a, b) + "\nreturn { auditView, judgeAll };");
  const { auditView } = factory(C, COL, PNG, () => null);
  const inputs = ["tools/qa/visual-audit.js", "tools/qa/visual/core.js", "tools/qa/visual/collect.js", "tools/qa/visual/png.js", "tools/qa/visual/locate.js", "tools/qa/visual/vision.js"];
  const sha256 = sha(inputs.map(f => (fs.existsSync(path.join(root, f)) ? fs.readFileSync(path.join(root, f), "utf8") : "")).join("\n"));
  /** Run the audit on the current page; returns findings with rect/selector/check, plus the screenshot. */
  async function inspect(page, scenario, label = "initial") {
    const viewport = page.viewportSize() || { width: 0, height: 0 };
    const ctx = { scenario, state: { label, viewport: [viewport.width, viewport.height], scale: 1 } };
    const r = await auditView(page, ctx, { noTrial: true });
    const rect = f => (f.evidence && f.evidence.crop) || f.rect || null;
    return { findings: r.findings.map(f => ({ check: f.check, severity: f.severity, selector: f.selector, rect: rect(f), message: f.message })),
      review: r.review.map(f => ({ check: f.check, selector: f.selector, rect: rect(f) })), buf: r.buf0 };
  }
  return { inspect, sha256, auditView };
}
module.exports = { load };
