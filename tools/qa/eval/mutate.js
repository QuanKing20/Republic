"use strict";
// Mutation testing of the visual detectors on REAL Republic screens.
// A mutation operator injects one known defect into a live screen. Before the detector is asked, an independent in-page predicate (written from the
// standard, e.g. the WCAG 1.4.3 formula, not from the detector) confirms the defect really exists; operators whose predicate fails are reported as
// "invalid", never counted as detector misses. The detector is then scored differentially: only findings that are NEW compared with the unmutated
// screen count, and a finding must name the right element (selector inside the mutated element, or its box centred in/overlapping it).
// Legitimate-variation operators change the design in ways that are not defects (type scale, spacing, ink, weight, order, tint); any new finding on
// them is a false positive candidate and is reported with the finding text so it can be judged, not assumed.
const S = require("./stats");

const LIB = `window.__EV = (() => {
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const parse = s => { const m = String(s).match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const over = (f, b) => [0, 1, 2].map(i => Math.round(f[i] * f[3] + b[i] * (1 - f[3])));
  const effBg = el => { const chain = []; for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage !== "none") return null; const c = parse(cs.backgroundColor); if (c && c[3] > 0) { chain.push(c); if (c[3] >= 1) break; } } let base = [255, 255, 255]; for (let i = chain.length - 1; i >= 0; i--) base = chain[i][3] >= 1 ? chain[i].slice(0, 3) : over(chain[i], base); return base; };
  const R = e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  const inView = e => { const r = R(e), cs = getComputedStyle(e); return r.w > 0 && r.h > 0 && r.y >= 0 && r.y + r.h <= innerHeight && r.x >= 0 && r.x + r.w <= innerWidth && cs.visibility !== "hidden" && cs.display !== "none" && +cs.opacity > 0.9 && !e.closest("svg,[aria-hidden=true],script,style,#tip"); };
  const own = e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("").trim();
  const textLeaves = () => [...document.querySelectorAll("body *")].filter(e => own(e).length >= 8 && inView(e) && R(e).w >= 50 && R(e).h >= 12 && effBg(e));
  const controls = () => [...document.querySelectorAll("button, a[href], [role=button]")].filter(e => inView(e) && R(e).w >= 30 && R(e).h >= 24 && !e.disabled && !e.closest("nav") && getComputedStyle(e).display !== "inline");
  const headings = () => [...document.querySelectorAll("h2, h3, h4")].filter(e => inView(e) && own(e).length >= 4);
  const sections = () => [...document.querySelectorAll("section, article, .card, .paper, .panel")].filter(e => { const h = e.querySelector(":scope > h2, :scope > h3, :scope > h4"); return h && inView(h) && [...e.children].filter(c => c !== h && (c.textContent || "").trim().length > 5).length >= 1; });
  const pick = (list, k) => (list.length ? list[k % list.length] : null);
  const mark = e => { document.querySelectorAll("[data-eval-target]").forEach(x => x.removeAttribute("data-eval-target")); e.setAttribute("data-eval-target", "1"); };
  const scrollsInside = e => { for (let p = e.parentElement; p && p !== document.documentElement; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (/(hidden|auto|scroll|clip)/.test(o)) return true; } return false; };
  return { lum, ratio, parse, over, effBg, R, inView, own, textLeaves, controls, headings, sections, pick, mark, scrollsInside };
})()`;

// Every operator runs in the page and returns { valid, why, rect, detail }. "expect" lists the check families a correct detector may use.
const DEFECTS = {
  contrast: { expect: ["contrast.text"], spec: "WCAG 2.2 1.4.3", apply: k => { const E = window.__EV, e = E.pick(E.textLeaves(), k); if (!e) return { valid: false, why: "no eligible text" };
      const bg = E.effBg(e), dark = E.lum(bg) > 0.4; let fg = bg.slice();
      for (let step = 1; step < 80; step++) { const t = fg.map(v => Math.max(0, Math.min(255, v + (dark ? -step : step) * 2))); if (E.ratio(t, bg) >= 1.6) { fg = t; break; } fg = t; }
      e.style.setProperty("color", "rgb(" + fg.join(",") + ")", "important"); E.mark(e);
      const cs = getComputedStyle(e), px = parseFloat(cs.fontSize), large = px >= 24 || (px >= 18.66 && +cs.fontWeight >= 700), r = E.ratio(E.parse(cs.color), bg);
      return { valid: r < (large ? 2.6 : 2.6), why: "ratio " + r.toFixed(2), rect: E.R(e), detail: { ratio: +r.toFixed(2) } }; } },
  clip: { expect: ["clip.text", "clip.truncated"], spec: "WCAG 1.4.4/1.4.10 content must not be lost", apply: k => { const E = window.__EV, e = E.pick(E.textLeaves().filter(x => E.R(x).w >= 120 && E.own(x).length >= 14), k); if (!e) return { valid: false, why: "no wide text" };
      const rg = document.createRange(); rg.selectNodeContents(e); const w = Math.max(20, Math.round(rg.getBoundingClientRect().width * 0.4)); e.style.setProperty("display", "block", "important"); e.style.setProperty("width", w + "px", "important"); e.style.setProperty("max-width", w + "px", "important"); e.style.setProperty("overflow", "hidden", "important"); e.style.setProperty("white-space", "nowrap", "important"); e.style.setProperty("text-overflow", "clip", "important"); E.mark(e);
      return { valid: e.scrollWidth > e.clientWidth + 4, why: "scrollWidth " + e.scrollWidth + " > " + e.clientWidth, rect: E.R(e) }; } },
  tiny: { expect: ["text.tiny"], spec: "legibility: text under 8 px is not readable at 100 %", apply: k => { const E = window.__EV, e = E.pick(E.textLeaves(), k); if (!e) return { valid: false, why: "no eligible text" };
      e.style.setProperty("font-size", "5px", "important"); E.mark(e); const px = parseFloat(getComputedStyle(e).fontSize); return { valid: px <= 6, why: px + "px", rect: E.R(e) }; } },
  overflow: { expect: ["clip.page-overflow"], spec: "WCAG 2.2 1.4.10 reflow: no horizontal scrolling of the page", apply: k => { const E = window.__EV, e = E.pick([...document.querySelectorAll("body div, body section, body header")].filter(x => E.inView(x) && E.R(x).w > 150 && E.R(x).h > 20 && !E.scrollsInside(x)), k); if (!e) return { valid: false, why: "no block outside a scroll pane" };
      e.style.setProperty("min-width", (innerWidth + 700) + "px", "important"); E.mark(e); const inside = E.scrollsInside(e), r = E.R(e);
      return { valid: !inside && (document.documentElement.scrollWidth > innerWidth + 2 || r.x + r.w > innerWidth + 2), why: inside ? "contained by a scroll pane (legitimate)" : "page scrolls", rect: r }; } },
  duplicateHeading: { expect: ["heading.duplicate"], spec: "WCAG 2.2 2.4.6 headings describe distinct topics", apply: k => { const E = window.__EV, e = E.pick(E.headings(), k); if (!e) return { valid: false, why: "no heading" };
      const c = e.cloneNode(true); e.insertAdjacentElement("afterend", c); E.mark(c); const r = E.R(c); return { valid: c.textContent === e.textContent && r.h > 0, why: "clone placed after", rect: r }; } },
  emptySection: { expect: ["section.empty"], spec: "a heading must introduce content", apply: k => { const E = window.__EV, e = E.pick(E.sections(), k); if (!e) return { valid: false, why: "no section" };
      const h = e.querySelector(":scope > h2, :scope > h3, :scope > h4"); [...e.children].forEach(c => { if (c !== h) c.remove(); }); E.mark(h); const left = (e.textContent || "").replace(h.textContent, "").trim().length;
      return { valid: left === 0, why: left + " characters left", rect: E.R(h) }; } },
  occlude: { expect: ["occlusion.hit-test", "occlusion.click", "occlusion.label", "occlusion.cut-off", "occlusion.edge-strip"], spec: "WCAG 2.2 2.4.11 focus not obscured / a control must be operable", apply: k => { const E = window.__EV, e = E.pick(E.controls(), k); if (!e) return { valid: false, why: "no control" };
      const r = E.R(e), d = document.createElement("div"); d.setAttribute("data-eval-cover", "1"); d.style.cssText = "position:fixed;z-index:2147483000;background:#2b2b2b;left:" + r.x + "px;top:" + r.y + "px;width:" + (r.w * 0.85) + "px;height:" + r.h + "px"; document.body.appendChild(d); E.mark(e);
      const top = document.elementFromPoint(r.x + r.w * 0.4, r.y + r.h / 2); return { valid: top === d, why: "covered", rect: r }; } },
  smallTarget: { expect: ["target.small"], spec: "WCAG 2.2 2.5.8 target size (24 px)", apply: k => { const E = window.__EV, e = E.pick(E.controls().filter(x => E.R(x).w >= 32 && E.R(x).h >= 28), k); if (!e) return { valid: false, why: "no control" };
      e.style.setProperty("width", "12px", "important"); e.style.setProperty("height", "12px", "important"); e.style.setProperty("min-width", "0", "important"); e.style.setProperty("min-height", "0", "important"); e.style.setProperty("padding", "0", "important"); e.style.setProperty("overflow", "hidden", "important"); E.mark(e);
      const r = E.R(e); return { valid: r.w < 24 && r.h < 24, why: Math.round(r.w) + "x" + Math.round(r.h), rect: r }; } },
};

const LEGIT = {
  typeScale: { spec: "heading one step larger", apply: k => { const E = window.__EV, e = E.pick(E.headings(), k); if (!e) return { valid: false, why: "no heading" }; e.style.setProperty("font-size", (parseFloat(getComputedStyle(e).fontSize) * 1.15) + "px", "important"); E.mark(e); return { valid: true, rect: E.R(e) }; } },
  spacing: { spec: "8 px more space above a block", apply: k => { const E = window.__EV, e = E.pick(E.textLeaves(), k); if (!e) return { valid: false, why: "no text" }; e.style.setProperty("margin-top", "8px", "important"); E.mark(e); return { valid: true, rect: E.R(e) }; } },
  ink: { spec: "text switched to the highest-contrast ink", apply: k => { const E = window.__EV, e = E.pick(E.textLeaves(), k); if (!e) return { valid: false, why: "no text" }; const bg = E.effBg(e), ink = E.ratio([0, 0, 0], bg) >= E.ratio([255, 255, 255], bg) ? "rgb(0,0,0)" : "rgb(255,255,255)"; e.style.setProperty("color", ink, "important"); E.mark(e); const r = E.ratio(E.parse(getComputedStyle(e).color), bg); return { valid: r >= 7, why: "ratio " + r.toFixed(1), rect: E.R(e) }; } },
  weight: { spec: "bolder, slightly tracked text", apply: k => { const E = window.__EV, e = E.pick(E.textLeaves(), k); if (!e) return { valid: false, why: "no text" }; e.style.setProperty("font-weight", "700", "important"); e.style.setProperty("letter-spacing", "0.01em", "important"); E.mark(e); return { valid: true, rect: E.R(e) }; } },
  tint: { spec: "a card re-tinted with ink that keeps 7:1", apply: k => { const E = window.__EV, e = E.pick(E.sections(), k); if (!e) return { valid: false, why: "no card" }; const bgc = [236, 240, 244]; e.style.setProperty("background-color", "rgb(236,240,244)", "important"); e.style.setProperty("background-image", "none", "important");
      let worst = 99; e.querySelectorAll("*").forEach(x => { if (!E.own(x).length) return; const bg = E.effBg(x); if (!bg) return; const ink = E.ratio([20, 24, 32], bg) >= E.ratio([255, 255, 255], bg) ? "rgb(20,24,32)" : "rgb(255,255,255)"; x.style.setProperty("color", ink, "important"); worst = Math.min(worst, E.ratio(E.parse(getComputedStyle(x).color), bg)); });
      E.mark(e); return { valid: worst >= 7 && E.ratio([20, 24, 32], bgc) >= 7, why: "re-tinted, worst text ratio " + worst.toFixed(1), rect: E.R(e) }; } },
  reorder: { spec: "two sibling cards swapped", apply: k => { const E = window.__EV, c = E.sections().filter(x => x.nextElementSibling && x.nextElementSibling.tagName === x.tagName); const e = E.pick(c, k); if (!e) return { valid: false, why: "no sibling pair" }; e.parentElement.insertBefore(e.nextElementSibling, e); E.mark(e); return { valid: true, rect: E.R(e) }; } },
  noop: { spec: "an attribute nothing reads", apply: k => { const E = window.__EV, e = E.pick(E.textLeaves(), k); if (!e) return { valid: false, why: "no text" }; e.setAttribute("data-noop", "1"); E.mark(e); return { valid: true, rect: E.R(e) }; } },
};

const overlap = (a, b) => { const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)), y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)); return x * y; };
const iou = (a, b) => { const i = overlap(a, b); return i ? i / (a.w * a.h + b.w * b.h - i) : 0; };
const centreIn = (r, box, pad = 6) => { const cx = r.x + r.w / 2, cy = r.y + r.h / 2; return cx >= box.x - pad && cx <= box.x + box.w + pad && cy >= box.y - pad && cy <= box.y + box.h + pad; };
/** Does this finding point at the mutated element? By selector (inside or equal to it) or by box (centre inside it, or overlapping it). */
async function pointsAt(page, finding, target) {
  const bySelector = finding.selector && await page.evaluate(sel => { try { const t = document.querySelector("[data-eval-target]"), e = document.querySelector(sel); return !!(t && e && (e === t || t.contains(e))); } catch (e) { return false; } }, finding.selector).catch(() => false);
  const rect = finding.rect, byBox = !!(rect && target && rect.w > 0 && (centreIn(rect, target) || iou(rect, target) >= 0.3 || overlap(rect, target) / Math.max(1, rect.w * rect.h) >= 0.5));
  return { bySelector: !!bySelector, byBox, located: !!bySelector || byBox };
}
const keyOf = f => f.check + "|" + f.selector;

/** Apply one operator to the current screen and score the detector against the unmutated baseline. */
async function trial(page, det, { family, kind, k, scenario, baseline }) {
  const table = kind === "defect" ? DEFECTS : LEGIT, op = table[family];
  const applied = await page.evaluate(`(${op.apply.toString()})(${k})`);
  const record = { kind, family, scenario, k, valid: !!applied.valid, why: applied.why || null, rect: applied.rect || null, spec: op.spec };
  if (!applied.valid) return record;
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  // is the mutated spot actually visible, or does fixed application chrome (command bar, rail, drawer) sit over it? Recorded so recall can also be reported over visible defects.
  if (applied.rect) record.chromeCover = await page.evaluate(r => { const hide = [...document.querySelectorAll("[data-eval-cover]")].map(c => [c, c.style.pointerEvents]); hide.forEach(([c]) => c.style.pointerEvents = "none");
    const top = document.elementFromPoint(r.x + r.w / 2, r.y + r.h / 2); hide.forEach(([c, v]) => c.style.pointerEvents = v); return top ? !!top.closest(".cmd,.rail,.scrim,.drawer,.toasts") : false; }, applied.rect);
  const after = await det.inspect(page, scenario, "mutated");
  const before = new Set(baseline.findings.map(keyOf)), fresh = after.findings.filter(f => !before.has(keyOf(f)));
  record.newFindings = fresh.length;
  if (kind === "defect") {
    const same = fresh.filter(f => DEFECTS[family].expect.includes(f.check)), located = [];
    for (const f of same) located.push({ f, ...(await pointsAt(page, f, applied.rect)) });
    record.familyHit = same.length > 0; record.detected = located.some(x => x.located); record.misplaced = same.length > 0 && !record.detected;
    record.located = located.filter(x => x.located).map(x => ({ check: x.f.check, bySelector: x.bySelector, byBox: x.byBox }));
    record.collateral = fresh.filter(f => !DEFECTS[family].expect.includes(f.check)).map(f => f.check);
    record.reviewOnly = after.review.filter(f => DEFECTS[family].expect.includes(f.check)).length;
  } else {
    record.flagged = fresh.length > 0; record.flags = fresh.map(f => ({ check: f.check, severity: f.severity, selector: f.selector, message: (f.message || "").slice(0, 160), rect: f.rect }));
  }
  return record;
}

/** Summaries with Wilson intervals; invalid applications are excluded from rates and reported separately. */
function summarise(records) {
  const out = { defects: {}, legit: {} }, d = records.filter(r => r.kind === "defect"), l = records.filter(r => r.kind === "legit");
  const grp = (list, f) => Object.entries(list.reduce((m, r) => ((m[r.family] = m[r.family] || []).push(r), m), {})).forEach(([name, rs]) => f(name, rs));
  grp(d, (name, rs) => { const ok = rs.filter(r => r.valid); out.defects[name] = { applied: rs.length, valid: ok.length, invalid: rs.length - ok.length, detected: ok.filter(r => r.detected).length, familyOnly: ok.filter(r => r.familyHit).length, misplaced: ok.filter(r => r.misplaced).length,
    recall: S.ratio(ok.filter(r => r.detected).length, ok.length), recallInterval: S.wilson(ok.filter(r => r.detected).length, ok.length), bySelector: ok.filter(r => r.located && r.located.some(x => x.bySelector)).length, byBox: ok.filter(r => r.located && r.located.some(x => x.byBox)).length, collateralScreens: ok.filter(r => r.collateral && r.collateral.length).length }; });
  grp(l, (name, rs) => { const ok = rs.filter(r => r.valid), fl = ok.filter(r => r.flagged).length; out.legit[name] = { applied: rs.length, valid: ok.length, flagged: fl, falsePositiveRate: S.ratio(fl, ok.length), interval: S.wilson(fl, ok.length), upper: S.upperBound(fl, ok.length) }; });
  const dv = d.filter(r => r.valid), lv = l.filter(r => r.valid);
  out.totalDefects = { valid: dv.length, detected: dv.filter(r => r.detected).length, recall: S.ratio(dv.filter(r => r.detected).length, dv.length), interval: S.wilson(dv.filter(r => r.detected).length, dv.length) };
  out.totalLegit = { valid: lv.length, flagged: lv.filter(r => r.flagged).length, rate: S.ratio(lv.filter(r => r.flagged).length, lv.length), interval: S.wilson(lv.filter(r => r.flagged).length, lv.length), upper: S.upperBound(lv.filter(r => r.flagged).length, lv.length) };
  return out;
}
module.exports = { LIB, DEFECTS, LEGIT, trial, summarise, pointsAt, iou, centreIn, keyOf };
