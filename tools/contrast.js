// Contrast audit: for every visible text element on every screen, compute WCAG contrast of its colour against the nearest opaque background.
// Usage: NODE_PATH=$(npm root -g) node tools/contrast.js [width]   (prints distinct failing colour pairs with example text)
const { chromium } = require("playwright"), path = require("path"), url = "file://" + path.resolve(__dirname, "../index.html");
const W = +process.argv[2] || 1440;
const PROBE = () => {
  const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const a = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: a[0], g: a[1], b: a[2], a: a[3] == null ? 1 : a[3] }; };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b) };
  const over = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const bgOf = el => { const stack = []; for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e), c = parse(cs.backgroundColor); if (c && c.a > 0) { stack.push(c); if (c.a >= .99) break } } let b = { r: 11, g: 15, b: 22, a: 1 }; for (let i = stack.length - 1; i >= 0; i--) b = over(stack[i], b); return b };
  const out = new Map();
  for (const el of document.querySelectorAll("#app *, .rail *, .top *, header *, .bar *, .tip *")) {
    if (!el.childNodes) continue; let own = ""; for (const n of el.childNodes) if (n.nodeType == 3) own += n.textContent; own = own.trim(); if (!own) continue;
    const cs = getComputedStyle(el); if (cs.visibility == "hidden" || cs.display == "none" || +cs.opacity == 0) continue; const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    let op = 1; for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
    const fg = parse(cs.color); if (!fg) continue; const bg = bgOf(el), f = over({ ...fg, a: fg.a * op }, bg), L1 = lum(f), L2 = lum(bg), ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
    const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700, large = size >= 24 || (size >= 18.6 && bold), need = large ? 3 : 4.5;
    if (ratio < need) { const k = cs.color + " on rgb(" + [bg.r, bg.g, bg.b].map(Math.round) + ")"; const o = out.get(k) || { n: 0, ratio: ratio.toFixed(2), sz: size, ex: [] }; o.n++; if (o.ex.length < 3) o.ex.push(el.className + ": " + own.slice(0, 40)); out.set(k, o); }
  }
  return [...out].map(([k, v]) => ({ k, ...v }));
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: 900 } }), all = new Map();
  await p.goto(url); await p.waitForTimeout(300);
  const add = async tag => { for (const x of await p.evaluate(PROBE)) { const o = all.get(x.k) || { n: 0, ratio: x.ratio, tabs: new Set(), ex: x.ex }; o.n += x.n; o.tabs.add(tag); all.set(x.k, o) } };
  await add("menu"); await p.click("text=New career"); await p.fill("#ng-nm", "Elena Park");
  for (let i = 0; i < 2; i++) { await p.click("#wnext"); await p.waitForTimeout(100); await add("wiz" + (i + 2)) }
  await p.click('[data-g="pa"][data-v="D"]'); await p.click("#wnext"); await add("wiz4"); await p.click('[data-g="bg"]').catch(() => { });
  for (let i = 0; i < 3; i++) { await p.click("#wnext").catch(() => { }); await p.waitForTimeout(100); await add("wiz" + (i + 5)) }
  await p.waitForTimeout(400); await p.click("text=Got it").catch(() => { }); await add("office");
  const tabs = (await p.$$eval(".nv", e => e.map(x => x.getAttribute("title") || x.innerText))).filter(Boolean);
  for (const t of tabs) { if (/menu|save|settings/i.test(t) && !/^Settings$/.test(t) && !/Save/.test(t)) continue; await p.click(`.nv[title="${t}"]`).catch(() => { }); await p.waitForTimeout(200); await add(t) }
  const rows = [...all].sort((a, b) => b[1].n - a[1].n);
  for (const [k, v] of rows.slice(0, 40)) console.log(`${String(v.n).padStart(4)} ${v.ratio}  ${k}  [${[...v.tabs].slice(0, 4).join(",")}]  e.g. ${v.ex[0]}`);
  console.log("distinct failing pairs:", rows.length, "elements:", rows.reduce((a, r) => a + r[1].n, 0)); await b.close();
})();
