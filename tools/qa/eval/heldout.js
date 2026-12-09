"use strict";
// An independently authored held-out corpus for the visual detectors. It shares NO text, layout code, colour list or generator with the development
// fixtures (tools/qa/visual/fixtures/*): different vocabulary, flow layout (tables, lists, cards, inline text) instead of absolutely positioned boxes,
// different fonts and sizes, and strata the development set lacks (near-threshold contrast, gradients, legitimate truncation, contained overflow).
// Ground truth is authored from the standard (WCAG formula implemented here, element geometry measured in the browser), never from detector output.
// Every corpus is parameterised by a salt: a new salt is a new, unseen corpus, which is how a burned held-out set is replaced (see dataset.js).
const S = require("./stats");

const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const hex = c => "#" + c.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");

const FONTS = ["Georgia, serif", "Verdana, sans-serif", "'Trebuchet MS', sans-serif", "Arial, sans-serif", "'Courier New', monospace", "Tahoma, sans-serif"];
const NOUNS = ["levy", "ordinance", "tributary", "easement", "caucus", "ballot", "warrant", "census", "tariff", "charter", "docket", "referendum", "subpoena", "quorum", "audit", "annex"];
const VERBS = ["Reviewing", "Amending", "Certifying", "Rescinding", "Scheduling", "Appealing", "Ratifying", "Auditing"];
const phrase = r => VERBS[Math.floor(r() * VERBS.length)] + " the " + NOUNS[Math.floor(r() * NOUNS.length)] + " " + NOUNS[Math.floor(r() * NOUNS.length)] + " notice";
const pick = (r, list) => list[Math.floor(r() * list.length)];
const between = (r, lo, hi) => lo + r() * (hi - lo);

/** A background and ink whose WCAG ratio lies in [lo, hi]; the ratio is the formula's, not a detector's. */
function colours(r, lo, hi) {
  for (let i = 0; i < 4000; i++) {
    const bg = [between(r, 0, 255), between(r, 0, 255), between(r, 0, 255)].map(Math.round), fg = [between(r, 0, 255), between(r, 0, 255), between(r, 0, 255)].map(Math.round), q = ratio(bg, fg);
    if (q >= lo && q <= hi) return { bg, fg, ratio: q };
  }
  throw Error("no colour pair in range " + lo + "-" + hi);
}
const page = (body, { font, bg = "#ffffff", extra = "" }) => "<!doctype html><meta charset=utf-8><style>*{box-sizing:border-box}body{margin:0;padding:22px;font:15px/1.45 " + font + ";background:" + bg + ";color:#161616}h2{margin:18px 0 8px;font-size:21px}p{margin:6px 0}ul{margin:6px 0;padding-left:22px}table{border-collapse:collapse}td,th{padding:5px 10px;border:1px solid #bbb}" + extra + "</style>" + body;
const filler = r => "<p>" + phrase(r) + " for the " + pick(r, NOUNS) + " committee, effective on the first day of the next period.</p><ul><li>" + phrase(r) + "</li><li>" + phrase(r) + "</li></ul>";

// each family returns {html, viewport, label:{check, defective, stratum}, notes}; #subject (and #subject2 when a defect involves a pair, e.g. two identical headings)
// is the element the label refers to: the label region is their union, so a detector may name either element of a duplicate pair
const FAMILIES = {
  "contrast.text": (r, defective, i) => {
    const stratum = i % 8 === 7 ? "near-threshold" : "clear", large = r() < 0.2, px = large ? Math.round(between(r, 24, 30)) : Math.round(between(r, 13, 19));
    const lim = large ? 3 : 4.5, [lo, hi] = stratum === "near-threshold" ? (defective ? [lim - 0.2, lim - 0.03] : [lim + 0.03, lim + 0.25]) : defective ? [1.3, lim - 0.9] : [lim + 1.6, 18];
    const c = colours(r, lo, hi), font = pick(r, FONTS);
    return { html: page("<h2>" + phrase(r) + "</h2><div style='background:" + hex(c.bg) + ";padding:14px;border-radius:6px'><span id=subject style='color:" + hex(c.fg) + ";font-size:" + px + "px'>" + phrase(r) + " (ref " + (100 + i) + ")</span></div>" + filler(r), { font }),
      viewport: { width: Math.round(between(r, 760, 1280)), height: 520 }, label: { check: "contrast.text", defective, stratum }, notes: { ratio: +c.ratio.toFixed(2), px, limit: lim } };
  },
  "contrast.gradient": (r, defective, i) => {
    const c = colours(r, defective ? 1.3 : 9, defective ? 2.4 : 18), c2 = c.bg.map(v => Math.max(0, Math.min(255, v + (i % 2 ? 14 : -14))));
    return { html: page("<div style='background:linear-gradient(90deg," + hex(c.bg) + "," + hex(c2) + ");padding:16px'><span id=subject style='color:" + hex(c.fg) + ";font-size:17px'>" + phrase(r) + "</span></div>" + filler(r), { font: pick(r, FONTS) }),
      viewport: { width: 900, height: 480 }, label: { check: "contrast.text", defective, stratum: "gradient-background" }, notes: { ratio: +c.ratio.toFixed(2) } };
  },
  "clip.text": (r, defective, i) => {
    const text = phrase(r) + " and " + phrase(r).toLowerCase(), w = defective ? Math.round(between(r, 70, 150)) : 0;
    const style = defective ? "display:block;width:" + w + "px;overflow:hidden;white-space:nowrap" : "display:block;max-width:100%;";
    return { html: page("<table><tr><th>Item</th><th>Status</th></tr><tr><td><span id=subject style='" + style + "'>" + text + "</span></td><td>Open</td></tr></table>" + filler(r), { font: pick(r, FONTS) }),
      viewport: { width: Math.round(between(r, 700, 1200)), height: 460 }, label: { check: "clip.text", defective, stratum: "clear" }, notes: {} };
  },
  "clip.ellipsis": (r, defective, i) => ({ // legitimate, intentional truncation: a labelled ambiguous stratum, not scored as right/wrong
    html: page("<div style='width:220px'><span id=subject style='display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis' title='" + phrase(r) + "'>" + phrase(r) + " " + phrase(r) + "</span></div>" + filler(r), { font: pick(r, FONTS) }),
    viewport: { width: 800, height: 420 }, label: { check: "clip.text", defective: false, stratum: "ambiguous-ellipsis" }, notes: {} }),
  "heading.duplicate": (r, defective, i) => {
    const t = phrase(r);
    return { html: page("<section><h2 id=subject>" + t + "</h2>" + (defective ? "<h2 id=subject2>" + t + "</h2>" : "<h2>" + pick(r, NOUNS) + " timeline</h2>") + filler(r) + "</section>", { font: pick(r, FONTS) }),
      viewport: { width: 900, height: 520 }, label: { check: "heading.duplicate", defective, stratum: "clear" }, notes: {} };
  },
  "heading.repeat-far": (r, defective, i) => { // the same words far apart in different sections: legitimate (e.g. "Notes"); not a defect
    const t = phrase(r), spacer = "<div style='height:1100px'></div>";
    return { html: page("<section><h2 id=subject>" + t + "</h2>" + filler(r) + "</section>" + spacer + "<section><h2>" + t + "</h2>" + filler(r) + "</section>", { font: pick(r, FONTS) }),
      viewport: { width: 900, height: 700 }, label: { check: "heading.duplicate", defective: false, stratum: "legitimate-repeat" }, notes: {} };
  },
  "section.empty": (r, defective, i) => {
    const body = defective ? "" : pick(r, ["<p>No entries were filed this quarter.</p>", "<table><tr><td>Open</td><td>2</td></tr></table>", "<ul><li>" + phrase(r) + "</li></ul>"]);
    return { html: page("<section><h2 id=subject>" + phrase(r) + "</h2>" + body + "</section><section><h2>" + phrase(r) + "</h2>" + filler(r) + "</section>", { font: pick(r, FONTS) }),
      viewport: { width: 900, height: 520 }, label: { check: "section.empty", defective, stratum: "clear" }, notes: {} };
  },
  "clip.page-overflow": (r, defective, i) => {
    const over = Math.round(between(r, 60, 360));
    const body = defective ? "<div id=subject style='width:" + (900 + over) + "px;background:#e9eef5;padding:8px'>" + phrase(r) + "</div>" : "<div id=subject style='width:100%;overflow-x:auto'><div style='width:" + (900 + over) + "px;background:#e9eef5;padding:8px'>" + phrase(r) + "</div></div>";
    return { html: page(body + filler(r), { font: pick(r, FONTS) }), viewport: { width: 900, height: 480 }, label: { check: "clip.page-overflow", defective, stratum: defective ? "clear" : "contained-scroll" }, notes: { over } };
  },
  "occlusion": (r, defective, i) => {
    const cover = defective ? "<div style='position:fixed;left:24px;top:44px;width:150px;height:44px;background:#303030;z-index:9'></div>" : "<div style='position:fixed;left:210px;top:44px;width:150px;height:44px;background:#303030;z-index:9'></div>";
    return { html: page("<button id=subject style='position:absolute;left:24px;top:44px;width:150px;height:44px;font:15px Arial;background:#27476b;color:#fff;border:0'>Submit filing " + (i + 1) + "</button>" + cover + "<div style='margin-top:120px'>" + filler(r) + "</div>", { font: pick(r, FONTS) }),
      viewport: { width: 800, height: 420 }, label: { check: "occlusion", defective, stratum: "clear" }, notes: {} };
  },
  "target.small": (r, defective, i) => {
    const size = defective ? Math.round(between(r, 12, 20)) : Math.round(between(r, 28, 44));
    return { html: page("<button id=subject style='width:" + size + "px;height:" + size + "px;padding:0;font:11px Arial;background:#27476b;color:#fff;border:0;overflow:hidden'>x</button><div style='margin-top:40px'>" + filler(r) + "</div>", { font: pick(r, FONTS) }),
      viewport: { width: 800, height: 420 }, label: { check: "target.small", defective, stratum: "clear" }, notes: { size } };
  },
  "text.tiny": (r, defective, i) => {
    const px = defective ? Math.round(between(r, 5, 8)) : Math.round(between(r, 12, 16));
    return { html: page("<p id=subject style='font-size:" + px + "px'>" + phrase(r) + " " + phrase(r) + "</p>" + filler(r), { font: pick(r, FONTS) }),
      viewport: { width: 800, height: 420 }, label: { check: "text.tiny", defective, stratum: "clear" }, notes: { px } };
  },
};
const FAMILY_ORDER = Object.keys(FAMILIES);
/** Checks that count as the same defect (one cause, several detector names). */
const EQUIV = { "contrast.text": ["contrast.text"], "clip.text": ["clip.text", "clip.truncated"], "heading.duplicate": ["heading.duplicate"], "section.empty": ["section.empty"], "clip.page-overflow": ["clip.page-overflow"],
  occlusion: ["occlusion.hit-test", "occlusion.click", "occlusion.label", "occlusion.cut-off", "occlusion.edge-strip"], "target.small": ["target.small"], "text.tiny": ["text.tiny"] };

/** A corpus: for each family, `perFamily` defective and `perFamily` clean (or legitimate-variation) cases. Ambiguous families have clean cases only. */
function generate({ salt = "v1", perFamily = 24 } = {}) {
  const cases = [];
  for (const family of FAMILY_ORDER) {
    const ambiguousOnly = family === "clip.ellipsis", legitOnly = family === "heading.repeat-far";
    for (const defective of [true, false]) {
      if ((ambiguousOnly || legitOnly) && defective) continue;
      const n = ambiguousOnly || legitOnly ? Math.max(4, Math.round(perFamily / 3)) : perFamily;
      for (let i = 0; i < n; i++) {
        const r = S.rng(S.hash32(salt + "|" + family + "|" + defective + "|" + i)), c = FAMILIES[family](r, defective, i);
        cases.push({ id: salt + ":" + family + ":" + (defective ? "bad" : "ok") + ":" + i, family, ...c });
      }
    }
  }
  return cases;
}
module.exports = { generate, FAMILIES, FAMILY_ORDER, EQUIV, ratio, lum };
