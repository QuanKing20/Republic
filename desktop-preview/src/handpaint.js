"use strict";
// Gives a scene drawn in flat planes the hand of the portraits: inside every plane the light changes in angular facets, colors pick up the light around them, and edges are cut by hand, not by ruler.
// Used twice: when a room is drawn (tools/scenes/wide.js) and, while the setup pages are open, for the small pictures in the colors of the party. No photograph, no generated art; the same input always gives the same picture.
// a: pixels (RGBA) of the drawing, changed in place. o.cell: facet size in px; o.facet: how far a facet may go lighter or darker; o.bounce: how much of the light nearby a plane takes on.
function handPaint(a, W, H, o) {
  const { cell = 58, facet = .075, bounce = .34, wobble = 1 } = o || {}, n = W * H, src = new Uint8ClampedArray(a);
  const h = (x, y, s) => { let t = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); t = Math.imul(t ^ t >>> 13, 1274126177); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, k = t => t * t * (3 - 2 * t), m = (p, q, t) => p + (q - p) * k(t); return m(m(h(X, Y, s), h(X + 1, Y, s), u), m(h(X, Y + 1, s), h(X + 1, Y + 1, s), u), v) - .5; };
  // 0. the planes of the drawing: neighbors whose color runs on without a step belong to one plane, a soft gradient too
  const id = new Int32Array(n), root = i => { while (id[i] !== i) i = id[i] = id[id[i]]; return i; }, near = (i, j) => Math.abs(src[i * 4] - src[j * 4]) + Math.abs(src[i * 4 + 1] - src[j * 4 + 1]) + Math.abs(src[i * 4 + 2] - src[j * 4 + 2]) < 9;
  for (let i = 0; i < n; i++) { id[i] = i; if (i % W && near(i, i - 1)) id[i] = root(i - 1); if (i >= W && near(i, i - W)) { const p = root(i), q = root(i - W); if (p !== q) id[Math.max(p, q)] = Math.min(p, q); } }
  // 1. the light around each place: the drawing, very soft
  const S = 8, w = Math.ceil(W / S), g = Math.ceil(H / S), L = [0, 1, 2].map(() => new Float32Array(w * g));
  for (let y = 0; y < g; y++) for (let x = 0; x < w; x++) { const i = (Math.min(H - 1, y * S + 4) * W + Math.min(W - 1, x * S + 4)) * 4; for (let c = 0; c < 3; c++) L[c][y * w + x] = src[i + c]; }
  const box = (A, r) => { const B = new Float32Array(A.length); for (let y = 0; y < g; y++) { let s = 0; for (let x = -r; x < w; x++) { if (x + r < w) s += A[y * w + x + r]; if (x - r - 1 >= 0) s -= A[y * w + x - r - 1]; if (x >= 0) B[y * w + x] = s / (Math.min(w - 1, x + r) - Math.max(0, x - r) + 1); } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < g; y++) { if (y + r < g) s += B[(y + r) * w + x]; if (y - r - 1 >= 0) s -= B[(y - r - 1) * w + x]; if (y >= 0) A[y * w + x] = s / (Math.min(g - 1, y + r) - Math.max(0, y - r) + 1); } } };
  for (const A of L) { box(A, 7); box(A, 7); box(A, 5); }
  const at = (A, x, y) => { const fx = Math.min(w - 1.001, Math.max(0, x / S - .5)), fy = Math.min(g - 1.001, Math.max(0, y / S - .5)), X = fx | 0, Y = fy | 0, u = fx - X, v = fy - Y, i = Y * w + X; return (A[i] * (1 - u) + A[i + 1] * u) * (1 - v) + (A[i + w] * (1 - u) + A[i + w + 1] * u) * v; };
  const co = Math.cos(-.42), si = Math.sin(-.42), cw = cell * 1.5, ch = cell * .72;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // 2. an edge that a hand has cut
    const sx = Math.max(0, Math.min(W - 1, Math.round(x + (noise(x / 23, y / 23, 1) * 2 + noise(x / 7, y / 7, 3) * .7) * wobble))), sy = Math.max(0, Math.min(H - 1, Math.round(y + (noise(x / 23, y / 23, 2) * 2 + noise(x / 7, y / 7, 4) * .7) * wobble))), i = (y * W + x) * 4, j = (sy * W + sx) * 4, r = src[j], G = src[j + 1], b = src[j + 2];
    // 3. facets: the nearest two cells of a slanted net; each plane (its color) gets its own light in each cell
    const px = (x * co - y * si) / cw, py = (x * si + y * co) / ch, X = Math.floor(px), Y = Math.floor(py); let d1 = 9, d2 = 9, cx = 0, cy = 0, ex = 0, ey = 0;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const ux = X + p + .1 + .8 * h(X + p, Y + q, 7) - px, uy = Y + q + .1 + .8 * h(X + p, Y + q, 8) - py, d = ux * ux + uy * uy; if (d < d1) { d2 = d1; ex = cx; ey = cy; d1 = d; cx = X + p; cy = Y + q; } else if (d < d2) { d2 = d; ex = X + p; ey = Y + q; } }
    const key = root(sy * W + sx) % 100003, lum = (r * .3 + G * .59 + b * .11) / 255, amp = facet * (.45 + 1.1 * Math.sqrt(lum)), e = .5 + .5 * Math.min(1, (Math.sqrt(d2) - Math.sqrt(d1)) * 11), v = h(cx + key, cy, 9) * e + h(ex + key, ey, 9) * (1 - e);
    let f = 1 + (v - .5) * 2 * amp + noise(x / 190, y / 120, 5) * facet * 1.1 + noise(x / 2.2, y / 2.2, 6) * .022;
    // 4. bounce: lighter and warmer near a light, cooler away from it
    const lr = at(L[0], x, y), lg = at(L[1], x, y), lb = at(L[2], x, y), ll = (lr * .3 + lg * .59 + lb * .11) / 255; f *= 1 + bounce * (ll - .34);
    const t = bounce * .22, warm = (ll - .3) * bounce * 26; a[i] = (r * (1 - t) + lr * t) * f + warm; a[i + 1] = (G * (1 - t) + lg * t) * f + warm * .35; a[i + 2] = (b * (1 - t) + lb * t) * f - warm * .3; a[i + 3] = src[j + 3];
  }
}
if (typeof module !== "undefined" && module.exports) module.exports = handPaint;
// The small drawn pictures (printart.js, the yard signs): the drawing is painted once for its colors and size and laid behind its own lettering. Without a canvas the plain drawing stays.
const HP_DONE = new Map();
function hpKey(svg) { const c = getComputedStyle(svg), d = Math.min(svg.classList.contains("st-fore") ? 1.25 : 2, Math.max(1, devicePixelRatio || 1)), w = Math.round(svg.clientWidth * d), h = Math.round(svg.clientHeight * d); if (w < 40 || h < 30) return null; const T = [0, 1, 2, 3, 4].map(i => c.getPropertyValue("--t" + i).trim()); return { w, h, d, T, k: w + "x" + h + T.join("") + svg.innerHTML.length + svg.innerHTML.slice(0, 900) + svg.getAttribute("viewBox") }; }
function hpShow(svg, url) { svg.style.backgroundImage = `url(${url})`; svg.style.backgroundSize = "100% 100%"; svg.classList.add("handp"); }
function hpPaint(svg, o) { return new Promise(done => { const s = svg.cloneNode(true); s.querySelectorAll("text").forEach(t => t.remove()); s.setAttribute("xmlns", "http://www.w3.org/2000/svg"); s.setAttribute("width", o.w); s.setAttribute("height", o.h); s.removeAttribute("class"); s.removeAttribute("style");
  const i = new Image(); i.onerror = () => done(null); i.onload = () => { try { const c = document.createElement("canvas"); c.width = o.w; c.height = o.h; const x = c.getContext("2d", { willReadFrequently: true }); const see = svg.classList.contains("st-fore"); let al = null; if (see) { x.drawImage(i, 0, 0); al = x.getImageData(0, 0, o.w, o.h).data; x.clearRect(0, 0, o.w, o.h); }
    x.fillStyle = see ? "#2b2430" : o.T[4] || "#c8d6d6"; x.fillRect(0, 0, o.w, o.h); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, o.w, o.h); if (see) for (let q = 3; q < al.length; q += 4) d.data[q] = al[q]; /* what stands before a room keeps its own outline */
    handPaint(d.data, o.w, o.h, see ? { cell: 60 * o.d, facet: .05, bounce: .2, wobble: .32 * o.d } : { cell: 46 * o.d, facet: .026, bounce: .17, wobble: .14 * o.d }); x.putImageData(d, 0, 0); done(see ? c.toDataURL("image/webp", .9) : c.toDataURL("image/jpeg", .9)); } catch (e) { done(null); } };
  i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s.outerHTML.replace(/var\(--t(\d)\)/g, (m, n) => o.T[n] || "#888")); }); }
let hpBusy = 0;
async function hpAll() { const todo = []; for (const svg of document.querySelectorAll("svg.pa:not(.handp),svg.pz-yard:not(.handp),svg.st-fore:not(.handp)")) { const o = hpKey(svg); if (!o) continue; const u = HP_DONE.get(o.k); if (u) hpShow(svg, u); else if (u === undefined) todo.push([svg, o]); }
  if (hpBusy || !todo.length) return; hpBusy = 1; try { for (const [svg, o] of todo) { if (!svg.isConnected) continue; const u = await hpPaint(svg, o); if (HP_DONE.size > 160) HP_DONE.clear(); HP_DONE.set(o.k, u); if (u && svg.isConnected) hpShow(svg, u); await new Promise(r => setTimeout(r, 0)); } } finally { hpBusy = 0; } if (document.querySelector("svg.pa:not(.handp),svg.pz-yard:not(.handp),svg.st-fore:not(.handp)")) { const again = [...document.querySelectorAll("svg.pa:not(.handp),svg.pz-yard:not(.handp),svg.st-fore:not(.handp)")].some(s => { const o = hpKey(s); return o && !HP_DONE.has(o.k); }); if (again) hpAll(); } }
if (typeof MutationObserver === "function" && typeof document !== "undefined" && document.documentElement) new MutationObserver(() => { if (document.querySelector("svg.pa:not(.handp),svg.pz-yard:not(.handp),svg.st-fore:not(.handp)")) hpAll(); }).observe(document.documentElement, { childList: true, subtree: true });
