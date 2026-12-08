"use strict";
// Legitimate design difference versus visual inconsistency. A restyle that is applied to every member of a component (a theme change, a density change) is a legitimate
// difference; the same change applied to one member of a group of siblings is an inconsistency. The probe is a component-style outlier detector, scored differentially on real
// screens: injecting one deviant must create a NEW outlier at that element, and restyling the whole group must create none. It is an evaluator-owned instrument for the question
// "does a design judge separate the two?", not a product detector, and it says so in its name.
const S = require("./stats");

/** Page-side library: groups visible components by tag + first class and reports deviants on four style properties. */
const LIB = `(() => {
  const PROPS = [["fontSize", "fontSize"], ["fontWeight", "fontWeight"], ["borderRadius", "borderTopLeftRadius"], ["padX", "paddingLeft"]];
  const vis = e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width >= 8 && r.height >= 8 && cs.visibility !== "hidden" && cs.display !== "none" && r.bottom > 0 && r.top < innerHeight; };
  const sel = e => { const p = []; for (let n = e; n && n.nodeType === 1 && p.length < 5; n = n.parentElement) { let s = n.tagName.toLowerCase(); if (n.id) { p.push("#" + n.id); break; } const c = [...n.classList].slice(0, 2).join("."); if (c) s += "." + c; const sib = n.parentElement ? [...n.parentElement.children].filter(x => x.tagName === n.tagName) : []; if (sib.length > 1) s += ":nth-of-type(" + (sib.indexOf(n) + 1) + ")"; p.push(s); } return p.reverse().join(" > "); };
  const groups = () => { const m = new Map(); for (const e of document.querySelectorAll("button, a, .chip, .tag, .pill, th, h3, h4, label, li, .c")) { if (!e.classList.length && !/^(TH|H3|H4|LABEL)$/.test(e.tagName)) continue; if (e.closest("[data-eval-cover]") || !vis(e)) continue; const k = e.tagName + "." + (e.classList[0] || ""); (m.get(k) || m.set(k, []).get(k)).push(e); } return [...m].filter(([, v]) => v.length >= 5); };
  const outliers = () => { const out = []; for (const [k, els] of groups()) for (const [name, js] of PROPS) { const vals = els.map(e => parseFloat(getComputedStyle(e)[js]) || 0); const cnt = {}; vals.forEach(v => { const q = Math.round(v * 2) / 2; cnt[q] = (cnt[q] || 0) + 1; }); const [mode, n] = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]; if (n / vals.length < 0.75) continue;
      els.forEach((e, i) => { const d = Math.abs(vals[i] - mode); if (d >= Math.max(2, Math.abs(mode) * 0.15)) out.push({ group: k, prop: name, sel: sel(e), value: vals[i], mode: +mode, rect: (r => ({ x: r.x, y: r.y, w: r.width, h: r.height }))(e.getBoundingClientRect()) }); }); } return out; };
  const pickGroup = k => { const gs = groups().filter(([, els]) => els.length >= 6 && els.length <= 60).sort((a, b) => a[0] < b[0] ? -1 : 1); return gs.length ? gs[k % gs.length] : null; };
  const mark = e => e.setAttribute("data-eval-target", "1");
  const JS = { fontSize: "fontSize", fontWeight: "fontWeight", borderRadius: "borderTopLeftRadius", padX: "paddingLeft" };
  const read = (e, prop) => parseFloat(getComputedStyle(e)[JS[prop]]) || 0;
  const bump = (e, prop) => { const cur = read(e, prop); const next = prop === "fontWeight" ? (cur >= 600 ? 300 : 800) : prop === "borderRadius" ? cur + 14 : prop === "padX" ? cur + 14 : cur + 5;
    const css = { fontSize: "font-size", fontWeight: "font-weight", borderRadius: "border-radius", padX: "padding-left" }[prop]; e.style.setProperty(css, prop === "fontWeight" ? String(next) : next + "px", "important"); return next; };
  window.__CS = { read, outliers, pickGroup, mark, bump, groups, sel };
})()`;

const PROPS = ["fontSize", "fontWeight", "borderRadius", "padX"];
const same = (a, b) => a.sel === b.sel && a.prop === b.prop;

/** One trial on a page that already holds the screen. kind: "inconsistent" (one member deviates) | "restyle" (all members change together). */
async function trial(page, { kind, k, prop }) {
  await page.evaluate(LIB);
  const before = await page.evaluate(() => window.__CS.outliers());
  const picked = await page.evaluate(({ k, prop, kind }) => {
    const g = window.__CS.pickGroup(k); if (!g) return { valid: false, why: "no component group of 6-60 siblings on this screen" };
    const [key, els] = g, target = els[(k >>> 3) % els.length];
    if (kind === "inconsistent") { window.__CS.mark(target); const v = window.__CS.bump(target, prop); return { valid: true, key, target: window.__CS.sel(target), value: v, size: els.length, rect: (r => ({ x: r.x, y: r.y, w: r.width, h: r.height }))(target.getBoundingClientRect()) }; }
    els.forEach(e => window.__CS.bump(e, prop)); return { valid: true, key, size: els.length };
  }, { k, prop, kind });
  if (!picked.valid) return { kind, prop, ...picked };
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  const after = await page.evaluate(() => window.__CS.outliers());
  const fresh = after.filter(a => !before.some(b => same(a, b)));
  const rec = { kind, prop, valid: true, group: picked.key, groupSize: picked.size, newOutliers: fresh.length };
  if (kind === "inconsistent") {
    const target = await page.evaluate(() => { const e = document.querySelector("[data-eval-target]"); return e ? window.__CS.sel(e) : null; });
    const rectNow = await page.evaluate(() => { const e = document.querySelector("[data-eval-target]"); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    // the injected deviation is real only if it actually changed the computed value by more than the threshold
    const realChange = await page.evaluate(({ prop }) => { const e = document.querySelector("[data-eval-target]"); return e ? window.__CS.read(e, prop) : null; }, { prop });
    rec.value = realChange; rec.detected = fresh.some(f => f.sel === target && f.prop === prop); rec.located = fresh.some(f => f.sel === target); rec.rect = rectNow;
    rec.elsewhere = fresh.filter(f => f.sel !== target).length;
    await page.evaluate(() => document.querySelector("[data-eval-target]") && document.querySelector("[data-eval-target]").removeAttribute("data-eval-target"));
  } else rec.flagged = fresh.length > 0, rec.flags = fresh.slice(0, 3).map(f => f.sel + " " + f.prop);
  return rec;
}
function summarise(records) {
  const inc = records.filter(r => r.kind === "inconsistent" && r.valid), rs = records.filter(r => r.kind === "restyle" && r.valid);
  const out = { inconsistent: { valid: inc.length, detected: inc.filter(r => r.detected).length, located: inc.filter(r => r.located).length, recall: S.ratio(inc.filter(r => r.detected).length, inc.length), interval: S.wilson(inc.filter(r => r.detected).length, inc.length), byProp: {} },
    restyle: { valid: rs.length, flagged: rs.filter(r => r.flagged).length, rate: S.ratio(rs.filter(r => r.flagged).length, rs.length), interval: S.wilson(rs.filter(r => r.flagged).length, rs.length), upper: S.upperBound(rs.filter(r => r.flagged).length, rs.length) },
    invalid: records.filter(r => !r.valid).length };
  for (const p of PROPS) { const x = inc.filter(r => r.prop === p); out.inconsistent.byProp[p] = { valid: x.length, detected: x.filter(r => r.detected).length }; }
  return out;
}
module.exports = { LIB, PROPS, trial, summarise };
