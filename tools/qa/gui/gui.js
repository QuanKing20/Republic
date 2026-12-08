"use strict";
// Graphical QA with Playwright (Chromium). Free, offline (file:// URL), deterministic seeds.
// It inspects what a person would meet: console errors, broken images, clipped or overflowing text, controls without names, mouse-only controls,
// keyboard order and focus visibility, tooltips, dialogs (focus, Escape, stacking), responsive layouts, and numbers on screen that contradict the game state.
// Every finding keeps a screenshot with the offending element outlined, and steps to reproduce.
const fs = require("node:fs"), path = require("node:path");
const ROOT = path.resolve(__dirname, "../../..");
const URL = "file://" + path.join(ROOT, "index.html");
const VIEWS = { quick: [[1280, 800], [420, 860]], full: [[1440, 900], [1024, 768], [768, 1024], [420, 860]], long: [[1920, 1080], [1440, 900], [1024, 768], [768, 1024], [420, 860], [360, 640]] };
const CFG = { st: "OH", pt: "D", sd: 42, nm: "GUI Tester", ix: -40, start: "office", se: "comp", pri: ["edu", "hlt"] };
const BAD = /\bundefined\b|\bNaN\b|\[object|\bInfinity\b|\{\{|\bnull\b|\bYes\b vote|vote yes\b|vote no\b/;

// ---------------------------------------------------------------------------------------------- in-page audit (runs in the browser)
const PAGE_AUDIT = `(() => {
  const out = [], W = innerWidth, H = innerHeight, vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (!(r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.05)) return false; try { if (e.checkVisibility && !e.checkVisibility({ contentVisibilityAuto: true, opacityProperty: true, visibilityProperty: true })) return false } catch (x) { } return !e.closest("details:not([open]) > :not(summary)") };
  const sel = e => { if (e.id) return "#" + e.id; let s = e.tagName.toLowerCase(); const c = (typeof e.className === "string" ? e.className : "").trim().split(/\\s+/).filter(x => x && !/^(on|fx|sel|nw)$/.test(x)).slice(0, 2); if (c.length) s += "." + c.join("."); const p = e.parentElement; if (p && p !== document.body) { const pc = (typeof p.className === "string" ? p.className : "").trim().split(/\\s+/)[0]; s = (pc ? p.tagName.toLowerCase() + "." + pc : p.tagName.toLowerCase()) + " > " + s } return s };
  const txt = e => (e.innerText || e.textContent || "").replace(/\\s+/g, " ").trim().slice(0, 60);
  const detail = e => { try { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { html: e.outerHTML.replace(/\\s+/g, " ").slice(0, 170), box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], ariaHidden: !!e.closest("[aria-hidden=true]"), inert: !!e.closest("[inert]"), dataT: e.getAttribute("data-t") || "", title: e.getAttribute("title") || "", tab: e.tabIndex, outside: r.right <= 0 || r.bottom <= 0 || r.left >= W, display: cs.display, hasSvg: !!e.querySelector("svg"), inDrawer: !!e.closest(".drawer,.scrim,dialog") } } catch (x) { return null } };
  const add = (check, e, msg, sev) => out.push({ check, sel: sel(e), text: txt(e), msg, sev: sev || "medium", detail: detail(e) });
  // Playwright actionability: a control below the fold of a pane that scrolls is reached by scrolling the pane (scrollIntoViewIfNeeded), so it is not clipped. True when a scrollable
  // ancestor between the control and the clipping ancestor p holds the control inside its scrollable area and itself shows (mostly) inside p.
  const scrollReach = (e, r, p, pr, axis) => { for (let a = e.parentElement; a && a !== p; a = a.parentElement) { const st = getComputedStyle(a); if (!/(auto|scroll)/.test(axis === "y" ? st.overflowY : st.overflowX)) continue; const ar = a.getBoundingClientRect();
    if (axis === "y") { if (a.scrollHeight <= a.clientHeight + 1) continue; const top = r.top - ar.top + a.scrollTop; if (top >= -1 && top + r.height <= a.scrollHeight + 1 && (Math.min(ar.bottom, pr.bottom) - Math.max(ar.top, pr.top)) >= 0.9 * ar.height) return true }
    else { if (a.scrollWidth <= a.clientWidth + 1) continue; const left = r.left - ar.left + a.scrollLeft; if (left >= -1 && left + r.width <= a.scrollWidth + 1 && (Math.min(ar.right, pr.right) - Math.max(ar.left, pr.left)) >= 0.9 * ar.width) return true } } return false };
  const inScroller = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) return true } return false };
  // 1. broken images
  document.querySelectorAll("img").forEach(i => { if (vis(i) && i.complete && i.naturalWidth === 0) add("gui.image", i, "image failed to load: " + (i.getAttribute("src") || "").slice(0, 80), "high") });
  // 2. horizontal overflow of the page and elements beyond the right edge
  if (document.documentElement.scrollWidth > W + 3) { const bad = []; document.querySelectorAll("main *, #app *").forEach(e => { if (bad.length > 3 || e.closest("svg") || !vis(e)) return; const r = e.getBoundingClientRect(); if (r.right > W + 3 && !inScroller(e)) bad.push(e) }); { const l = (bad.length ? bad : [document.body]).slice(0, 3); add("gui.overflow-x", l[0], "page is wider than the window (" + document.documentElement.scrollWidth + " > " + W + ")" + (l.length > 1 ? "; also past the edge: " + l.slice(1).map(x => sel(x) + " (" + txt(x).slice(0, 20) + ")").join(", ") : ""), "high") } }
  // 2b. controls a person cannot actually reach: cut off by the window edge, cut off by a container that hides overflow, or covered by something else.
  // document.scrollWidth does not see a fixed bar that is wider than the window (fixed elements do not widen the page), so the real boxes are tested.
  {
    const CTL = "button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=menuitem],[tabindex]:not([tabindex='-1'])", seen = new Set(), fixedOf = e => { for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const ps = getComputedStyle(p).position; if (ps === "fixed" || ps === "sticky") return p } return null };
    // Scope interaction checks to the visible blocking dialog. A fixed toolbar is not a modal.
    const modal = [...document.querySelectorAll('.drawer[role="dialog"], .drawer[aria-modal="true"], dialog[open], .night, [aria-modal="true"]')].filter(vis).at(-1) || ([...document.querySelectorAll('.scrim')].some(vis) ? [...document.querySelectorAll('aside.drawer')].filter(vis).at(-1) : null) || [...document.querySelectorAll('[role="dialog"]')].filter(e=>{if(!vis(e))return false;const r=e.getBoundingClientRect(),s=getComputedStyle(e);return (s.position==="fixed"||s.position==="absolute")&&r.width*r.height>=0.45*W*H}).at(-1);
    const inScope = e => !modal || modal.contains(e);
    const related = (a, b) => a === b || a.contains(b) || b.contains(a), label = e => (e.getAttribute("aria-label") || txt(e) || e.getAttribute("title") || e.tagName.toLowerCase()).slice(0, 36);
    const cands0 = 0, check = (phase) => document.querySelectorAll(CTL).forEach(e => {
      if (seen.has(e) || !vis(e) || !inScope(e) || e.closest("svg") || e.closest("[aria-hidden=true]") || e.disabled) return; const r = e.getBoundingClientRect(), fx = fixedOf(e); if (r.width < 4 || r.height < 4) return;
      // (a) past the left or right edge of the window; a fixed or sticky bar cannot be scrolled into view, so this is a real loss of the control
      const inW = Math.min(r.right, W) - Math.max(r.left, 0), fracW = inW / r.width;
      if (fracW < 0.98 && (fx || !inScroller(e)) && !(r.left >= W || r.right <= 0 && !fx)) { seen.add(e); add("gui.unreachable", e, "\\"" + label(e) + "\\" is cut off by the window edge: " + Math.round(fracW * 100) + "% of its width is inside a " + W + " px window (box " + Math.round(r.left) + " to " + Math.round(r.right) + ")" + (fx ? " and it sits in a " + (getComputedStyle(fx).position) + " bar (" + sel(fx) + "), which cannot be scrolled sideways" : ""), fx ? "high" : "medium"); return }
      // (b) clipped by an ancestor that hides its overflow
      for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const ps = getComputedStyle(p); if (!/(hidden|clip)/.test(ps.overflowX + ps.overflowY)) continue; const pr = p.getBoundingClientRect(), ix = Math.min(r.right, pr.right) - Math.max(r.left, pr.left), iy = Math.min(r.bottom, pr.bottom) - Math.max(r.top, pr.top); const hx = /(hidden|clip)/.test(ps.overflowX), hy = /(hidden|clip)/.test(ps.overflowY); /* an axis that scrolls (auto or scroll) is reached by scrolling it */ if (pr.width > 1 && pr.height > 1 && ((hx && ix / r.width < 0.9 && !scrollReach(e, r, p, pr, "x")) || (hy && iy / r.height < 0.9 && !scrollReach(e, r, p, pr, "y"))) && ix > -1) { seen.add(e); add("gui.unreachable", e, "\\"" + label(e) + "\\" is clipped by " + sel(p) + " (" + Math.round(Math.max(0, ix) / r.width * 100) + "% across, " + Math.round(Math.max(0, iy) / r.height * 100) + "% down visible)", "medium"); return } }
      // (c) covered: the element on top at five points inside the control is something else (a fixed bar over content, an overlay left open)
      if (r.top < H && r.bottom > 0 && r.left < W && r.right > 0) { const px = [[.5, .5], [.15, .5], [.85, .5], [.5, .2], [.5, .8]].map(([a, b]) => [r.left + r.width * a, r.top + r.height * b]).filter(([x, y]) => x >= 0 && y >= 0 && x < W && y < H);
        // only the part of the control that a person can see right now is judged: inside every scrolling container it sits in (a menu that scrolls is reached by scrolling it)
        const box = { l: 0, t: 0, r: W, b: H }; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const ps = getComputedStyle(p); if (!/(auto|scroll|hidden|clip)/.test(ps.overflowX + ps.overflowY)) continue; const q = p.getBoundingClientRect(); box.l = Math.max(box.l, q.left); box.t = Math.max(box.t, q.top); box.r = Math.min(box.r, q.right); box.b = Math.min(box.b, q.bottom) }
        px.splice(0, px.length, ...px.filter(([x, y]) => x >= box.l && x < box.r && y >= box.t && y < box.b)); if (px.length < 3) return;
        const hit = px.map(([x, y]) => document.elementFromPoint(x, y)), blocked = hit.filter(h => h && !related(e, h)); if (blocked.length >= 3) cands.add(e) } 
    });
    const y0 = scrollY, cands = new Set(); check(0); const max = document.documentElement.scrollHeight - H; if (max > 40) { scrollTo(0, max); check(1); }
    // a control that is covered where it first stood may only be under a sticky or fixed bar that scrolling moves away from: bring it to the middle of the window and judge again
    for (const e of [...cands].slice(0, 40)) { e.scrollIntoView({ block: "center", inline: "center" }); const r = e.getBoundingClientRect(), px = [[.5, .5], [.15, .5], [.85, .5], [.5, .2], [.5, .8]].map(([a, b]) => [r.left + r.width * a, r.top + r.height * b]).filter(([x, y]) => x >= 0 && y >= 0 && x < W && y < H), hit = px.map(([x, y]) => document.elementFromPoint(x, y)), blocked = hit.filter(h => h && !related(e, h)); if (px.length >= 3 && blocked.length >= 3 && !seen.has(e)) { seen.add(e); const o = blocked[0]; add("gui.unreachable", e, "\\"" + label(e) + "\\" stays covered even when scrolled to the middle of the window (" + blocked.length + " of " + px.length + " points) by " + sel(o), "high") } }
    scrollTo(0, y0);
  }
  // 3. clipped text and content hidden by overflow
  document.querySelectorAll("#app *").forEach(e => { if (!vis(e) || e.closest("svg") || e.closest("[aria-hidden=true]")) return; const s = getComputedStyle(e); if (!e.childElementCount && !(e.innerText || "").trim()) return; const hid = /(hidden|clip)/.test(s.overflowX) || /(hidden|clip)/.test(s.overflowY);
    if (hid && e.scrollWidth > e.clientWidth + 3 && e.clientWidth > 20 && !/ellipsis/.test(s.textOverflow) && (e.innerText || "").trim().length > 3) add("gui.clipped", e, "text is cut off horizontally (" + e.scrollWidth + " > " + e.clientWidth + " px)", "medium");
    if (hid && e.scrollHeight > e.clientHeight + 4 && e.clientHeight > 12 && s.display !== "inline" && !/^(HTML|BODY|MAIN)$/.test(e.tagName) && (e.innerText || "").trim().length > 3 && !e.matches(".shell,.main,.view,#app,.rail,.drawer,.gb,.gl,.scroll")) add("gui.clipped", e, "content is cut off vertically (" + e.scrollHeight + " > " + e.clientHeight + " px)", "medium");
    if (/ellipsis/.test(s.textOverflow) && e.scrollWidth > e.clientWidth + 2 && !e.getAttribute("title") && !e.getAttribute("data-t") && !e.closest("[title],[data-t]")) add("gui.truncated", e, "text is shortened with an ellipsis and nothing reveals the full text", "low") });
  // 4. controls: accessible names, mouse-only controls, small targets
  const kids = (e, d) => { let o = ""; for (const n of e.childNodes) { if (n.nodeType === 3) o += n.textContent; else if (n.nodeType === 1) { if (n.getAttribute("aria-hidden") === "true") continue; const a = n.getAttribute("aria-label") || (n.tagName === "IMG" ? n.getAttribute("alt") : "") || (n.tagName === "svg" || n.tagName === "SVG" ? ((n.querySelector("title") || {}).textContent || n.getAttribute("title") || "") : ""); o += a ? " " + a + " " : (d < 4 ? kids(n, d + 1) : ""); } } return o };
  const name = e => (e.getAttribute("aria-label") || e.getAttribute("title") || (e.getAttribute("aria-labelledby") && (document.getElementById(e.getAttribute("aria-labelledby")) || {}).textContent) || e.innerText || kids(e, 0) || e.value || (e.querySelector("img[alt]") || {}).alt || (e.id && (document.querySelector('label[for="' + e.id + '"]') || {}).textContent) || (e.closest("label") || {}).textContent || e.getAttribute("placeholder") || "").trim();
  document.querySelectorAll("button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=radio], [role=checkbox]").forEach(e => { if (vis(e) && !name(e) && !e.closest("svg")) add("gui.no-name", e, "control has no accessible name (screen readers read nothing)", "medium") });
  document.querySelectorAll("[onclick]").forEach(e => { if (!vis(e) || /^(BUTTON|A|INPUT|SELECT|SUMMARY|TEXTAREA|LABEL)$/.test(e.tagName) || e.hasAttribute("tabindex") || /button|link|tab|radio|checkbox|menuitem/.test(e.getAttribute("role") || "") || e.closest("button,a,[tabindex]") || e.classList.contains("scrim")) return; add("gui.mouse-only", e, "clickable element cannot be reached or used with the keyboard (no tabindex or role)", "medium") });
  if (W <= 500) { let n = 0; document.querySelectorAll("button, a[href], select, input:not([type=hidden])").forEach(e => { if (!vis(e) || n > 2) return; const r = e.getBoundingClientRect(); if ((r.height < 28 || r.width < 28) && txt(e).length < 2 && !e.closest("svg")) { n++; add("gui.small-target", e, "touch target is " + Math.round(r.width) + "x" + Math.round(r.height) + " px (aim for 32 or more)", "low") } }) }
  // 5. duplicate ids, document basics
  const ids = {}; document.querySelectorAll("[id]").forEach(e => { (ids[e.id] = ids[e.id] || []).push(e) }); let svgDup = 0, svgEx = null, svgDiff = 0, svgDiffEx = null; Object.keys(ids).forEach(k => { const l = ids[k]; if (l.length < 2) return; if (l.every(e => e.closest("svg"))) { svgDup++; svgEx = svgEx || l[0]; /* the same definition drawn twice is harmless; two different definitions under one id make the later drawing borrow the first one's gradient or clip */ if (new Set(l.map(e => e.outerHTML)).size > 1) { svgDiff++; svgDiffEx = svgDiffEx || { id: k, el: l[1] } } return } add("gui.duplicate-id", l[0], "id \\"" + k + "\\" is used " + l.length + " times (breaks labels and scripts)", "medium") });
  if (svgDiff) add("gui.duplicate-id", svgDiffEx.el.closest("svg") || svgDiffEx.el, svgDiff + " SVG id(s) are shared by DIFFERENT definitions (e.g. \\"" + svgDiffEx.id + "\\"): the later drawing uses the first one's gradient or clip", "medium");
  if (svgDup) add("gui.duplicate-id", svgEx.closest("svg") || svgEx, svgDup + " gradient/clip ids inside portrait or chart SVGs appear more than once on this screen (the same person drawn twice shares ids)", "low");
  if (!document.documentElement.lang) add("gui.document", document.documentElement, "<html> has no lang attribute", "low"); if (!document.title) add("gui.document", document.documentElement, "page has no title", "low");
  // 6. placeholder text and misleading numbers
  const main = document.getElementById("app"); if (main) { const lines = (main.innerText || "").split("\\n"); for (const l of lines) { const m = l.match(BAD_RE); if (m) { add("gui.placeholder-text", main, "visible text contains a placeholder: \\"" + l.trim().slice(0, 100) + "\\"", "high"); break } } }
  // 7. tiny text
  let tiny = 0; document.querySelectorAll("#app p, #app li, #app td, #app span, #app small, #app button").forEach(e => { if (tiny > 1 || !vis(e) || !(e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 6))) return; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 10.5) { tiny++; add("gui.tiny-text", e, "font size is " + fs + " px", "low") } });
  return out })()`.replace("BAD_RE", BAD.toString());

const STATE_AUDIT = `(() => { const o = []; if (typeof G === "undefined" || !G || !document.querySelector(".chips")) return o; try { const T = (document.querySelector(".chips") || {}).innerText || ""; const num = re => { const m = T.replace(/\\s+/g, " ").match(re); return m ? +m[1] : null };
  const funds = num(/Campaign Funds \\$(-?\\d+)k/), bud = num(/Office Budget \\$(-?\\d+)k/), stf = num(/Staff (\\d+)/), slots = num(/(\\d+) of \\d+ open/);
  if (funds !== null && Math.abs(funds - Math.round(G.cash)) > 1) o.push("top bar says funds $" + funds + "k but the game has " + G.cash.toFixed(1)); if (bud !== null && Math.abs(bud - Math.round(G.bud || 0)) > 1) o.push("top bar says budget $" + bud + "k but the game has " + (G.bud || 0).toFixed(1)); if (stf !== null && stf !== (G.stf || 0)) o.push("top bar says " + stf + " staff but the game has " + G.stf); if (slots !== null && slots !== G.cap) o.push("top bar says " + slots + " open slots but the game has " + G.cap);
  if(document.querySelector(".dossier-ribbon")){const expected={ [pwJob()?"appr":"nid"]:(pwJob()?appr():Math.round(pwNid()))+"%",slots:G.cap+" / "+slotMax(),bud:"$"+Math.round(G.bud||0)+"k",staff:String(G.stf||0),funds:"$"+Math.round(G.cash)+"k"};for(const [k,v] of Object.entries(expected)){const e=document.querySelector("[data-metric="+k+"] .dossier-value");if(!e||e.textContent!==v)o.push("dossier metric "+k+" mismatch");}}
  const bar = (document.getElementById("bar") || {}).innerText || "", d = bar.match(/Q([1-4]) (20\\d\\d)/), want = "Q" + (G.n.q % 4 + 1) + " " + (2027 + Math.floor(G.n.q / 4)); if (d && d[0] !== want) o.push("bottom bar says " + d[0] + " but the game is in " + want);
  const sub = (document.querySelector(".who .sub") || {}).innerText || ""; const offName = (typeof OFF === "function" ? OFF() : ""); if (offName && sub && !sub.includes(offName)) o.push("header says '" + sub.split("·")[0].trim() + "' but the player's office is " + offName);
  const nb = (document.querySelector(".nv .nb") || {}).textContent; if (nb && +nb !== openI().length) o.push("Office badge says " + nb + " open items but the inbox has " + openI().length) } catch (e) { o.push("state audit threw: " + e.message) } return o })()`;

// ---------------------------------------------------------------------------------------------- runner
/** The audit must be able to fail: before the real screens are judged, a fixture page with known faults proves it still sees them (and still stays quiet about reachable controls). */
const FIXTURE = `<!doctype html><html lang="en"><head><title>fixture</title><style>body{margin:0;font:14px sans-serif}
#bar{position:fixed;left:0;right:0;bottom:0;height:44px;background:#222;display:flex;gap:8px;padding:4px;box-sizing:border-box;width:100%}#bar button{flex:none;min-width:110px;height:36px}
.under{height:1200px}#ok{margin:20px}#over{position:fixed;left:10px;top:60px;width:200px;height:60px;background:#c00;z-index:5}#hidden{position:absolute;left:10px;top:70px}
#clip{width:80px;height:30px;overflow:hidden}#clip button{margin-left:60px;width:90px}
#pane{width:300px;height:80px;overflow:hidden}#pane2{height:80px;overflow:auto}#pane2 i{display:block;height:200px}</style></head><body><main id="app"><button id="ok">Reachable control</button><div id="clip"><button>Clipped control</button></div><div id="pane"><div id="pane2"><i></i><button>Scrolled pane control</button></div></div><button id="hidden">Covered control</button><div id="over"></div><div class="under">
<button id="deep" style="margin-top:700px">Reachable after scrolling</button></div></main><div id="bar"><button>One</button><button>Two</button><button>Three</button><button id="adv">Advance a year</button></div></body></html>`;
// Force layout-visible lazy images to load in the test browser; preserve a failure even if onerror replaces the image.
// Bound the wait once per batch, not once per image. Restore loading on surviving nodes.
async function auditImages(page) {
  return page.evaluate(async () => {
    const imgs = [...document.images].filter(i => {
      const r=i.getBoundingClientRect(), s=getComputedStyle(i);
      return r.width>1&&r.height>1&&s.display!=="none"&&s.visibility!=="hidden";
    });
    const pending = imgs.filter(i=>!i.complete||!i.naturalWidth);
    return (await Promise.all(pending.map(async i=>{
      const src=i.getAttribute("src")||"", label=i.alt||"", loading=i.getAttribute("loading");
      let timer;
      try {
        i.loading="eager";
        await Promise.race([i.decode(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("decode timeout")),5000)})]);
        if(!i.naturalWidth)throw Error("no decoded pixels");
        return null;
      } catch(e) { return {check:"gui.image",sev:"high",sel:"img",text:label,msg:"image could not decode: "+src+" ("+String(e.message||e)+")"}; }
      finally {clearTimeout(timer);if(i.isConnected){if(loading===null)i.removeAttribute("loading");else i.setAttribute("loading",loading)}}
    }))).filter(Boolean);
  });
}

async function auditSelfTest(browser) {
  const page = await browser.newPage({ viewport: { width: 420, height: 700 } });
  try {
    await page.setContent(FIXTURE); const got = await page.evaluate(PAGE_AUDIT), un = got.filter(d => d.check === "gui.unreachable").map(d => d.text + " :: " + d.msg);
    const need = [["Advance a year", /cut off by the window edge/], ["Covered control", /covered/], ["Clipped control", /clipped by/]], miss = need.filter(([t, re]) => !un.some(u => u.startsWith(t) && re.test(u)));
    // the actionability probe agrees with the audit: it must flag the control only a script could scroll to, and pass the one a person can scroll to
    const seenAct = []; await actionable(page, "fixture", 420, async (pg, check, d) => { seenAct.push(d.text); });
    if (!seenAct.includes("Clipped control") || seenAct.includes("Scrolled pane control") || seenAct.includes("Reachable after scrolling")) throw new Error("the graphical audit self-test failed: the actionability probe reported [" + (seenAct.join(", ") || "nothing") + "] (expected the clipped control, not the scrollable ones)");
    const noisy = un.filter(u => /^(Reachable control|Reachable after scrolling|Scrolled pane control)/.test(u));
    if (miss.length || noisy.length) throw new Error("the graphical audit self-test failed: " + (miss.length ? "missed " + miss.map(m => m[0]).join(", ") : "") + (noisy.length ? " flagged reachable controls: " + noisy.join(" | ") : "") + " (found: " + (un.join(" | ") || "nothing") + ")");
    // controls inside a closed disclosure are not probed: Playwright waits for them to become visible, and so does a person
    await page.setContent('<!doctype html><html lang="en"><body style="margin:0"><main id="app"><details><summary>Closed section</summary><button>Inside closed section</button></details><details open><summary>Open section</summary><button>Inside open section</button></details></main></body></html>');
    const dseen = [], probed = await actionable(page, "fixture", 420, async (pg, check, d) => { dseen.push(d.text); });
    if (dseen.length) throw new Error("the graphical audit self-test failed: the actionability probe reported reachable controls in disclosures: " + dseen.join(", "));
    if (probed !== 1) throw new Error("the graphical audit self-test failed: the probe should cover the open section's button only and skip the closed section's button (probed " + probed + ")");
    // the pointer helper reaches a sticky chip on a scrolled page without scrolling it (a scroll would hide a tooltip, which is correct)
    await page.setContent('<!doctype html><html lang="en"><body style="margin:0;height:3000px"><header style="position:sticky;top:0;background:#eee;height:60px"><div id="chip" style="display:inline-block;margin:10px;padding:8px" data-t="x">Chip</div></header><script>window.__over=0;document.getElementById("chip").addEventListener("mouseover",()=>window.__over++);scrollTo(0,800)</script></body></html>');
    const y0 = await page.evaluate(() => scrollY); await pointOn(page, await page.$("#chip")); await page.waitForTimeout(120);
    const over = await page.evaluate(() => ({ over: window.__over, y: scrollY }));
    if (!over.over || over.y !== y0 || y0 < 700) throw new Error("the graphical audit self-test failed: pointOn must reach a sticky chip on a scrolled page without scrolling (mouseover " + over.over + ", scrollY " + y0 + " -> " + over.y + ")");
    // a control beneath an open modal is inert by design; one covered inside the modal itself is still a fault
    await page.setContent(`<!doctype html><html lang="en"><body style="margin:0"><main id="app"><button>Under the modal</button></main><div role="dialog" style="position:fixed;left:0;top:0;width:100%;height:100%;background:#fff;z-index:9"><button style="position:absolute;left:0;top:0">Inside and reachable</button><button style="position:absolute;left:0;top:60px;width:120px;height:40px">Inside and covered</button><div style="position:absolute;left:0;top:60px;width:120px;height:40px;background:#ccc"></div></div></body></html>`);
    const m = (await page.evaluate(PAGE_AUDIT)).filter(d => d.check === "gui.unreachable").map(d => d.text);
    if (m.some(t => t.startsWith("Under the modal"))) throw new Error("the graphical audit self-test failed: a control under an open modal was reported as unreachable");
    if (!m.some(t => t.startsWith("Inside and covered"))) throw new Error("the graphical audit self-test failed: a control covered inside a modal was not reported (found: " + (m.join(" | ") || "nothing") + ")");
    // two portraits that share an SVG id: identical definitions are harmless (low), different ones are a collision (medium)
    const svg = (c, t) => `<svg width="20" height="20"><defs><linearGradient id="g1"><stop offset="0" stop-color="${c}"/></linearGradient></defs><rect width="20" height="20" fill="url(#g1)"/></svg><title>${t}</title>`;
    await page.setContent(`<!doctype html><html lang="en"><head><title>t</title></head><body><main id="app">${svg("red", "a")}${svg("red", "b")}</main></body></html>`); const same = (await page.evaluate(PAGE_AUDIT)).filter(d => d.check === "gui.duplicate-id");
    await page.setContent(`<!doctype html><html lang="en"><head><title>t</title></head><body><main id="app">${svg("red", "a")}${svg("blue", "b")}</main></body></html>`); const diff = (await page.evaluate(PAGE_AUDIT)).filter(d => d.check === "gui.duplicate-id");
    if (same.some(d => d.sev === "medium" || d.severity === "medium") || !same.length) throw new Error("the graphical audit self-test failed: identical shared SVG ids should be reported as low only (found " + JSON.stringify(same.map(d => d.sev || d.severity)) + ")");
    if (!diff.some(d => /DIFFERENT definitions/.test(d.msg || d.text || JSON.stringify(d)))) throw new Error("the graphical audit self-test failed: different definitions under one SVG id were not reported");
    await page.setContent('<img alt="Valid lazy image" loading="lazy" style="width:20px;height:20px;margin-top:3000px" src="data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2220%22%20height=%2220%22/%3E"><img alt="Broken image" style="width:20px;height:20px" src="data:image/png;base64,AAAA">');
    const images=await auditImages(page);
    if(images.length!==1||images[0].text!=="Broken image")throw Error("image audit must decode lazy images and reject corrupt images: "+JSON.stringify(images));
  } finally { await page.close(); }
}

// Verify the actual rendered command bar at phone widths, not a mock of its CSS.
async function commandBarSelfTest(browser) {
  const page=await browser.newPage({viewport:{width:360,height:640}});
  try{
    await page.goto(URL);
    await page.evaluate(c=>{newGame(c);G.intro=0;tab="Office";render()},CFG);
    for(const width of [360,420,600,768,1440]){
      await page.setViewportSize({width,height:800});
      const buttons=page.locator("#bar button");
      if(await buttons.count()!==2)throw Error("command bar lost an advance action");
      for(const btn of await buttons.all()){
        const r=await btn.boundingBox();
        if(!r||r.x<0||r.x+r.width>width+0.5||r.y<0||r.y+r.height>800.5)throw Error("command bar clipped at "+width+"px: "+JSON.stringify(r));
        await btn.click({trial:true,timeout:3000});
      }
    }
    console.log("Command bar: both actions reachable at 360, 420, 600, 768 and 1440px");
  }finally{await page.close()}
}

async function run({ mode = "quick", outDir, quiet, only, width, sd, headed } = {}) {
  const { chromium } = require("playwright");
  const shots = path.join(outDir, "screens"); fs.mkdirSync(shots, { recursive: true });
  const F = new Map(), cov = [], limits = [], log = (...a) => { if (!quiet) console.log("  gui:", ...a); };
  const began=Date.now();const phase=(s)=>log(`[${Math.round((Date.now()-began)/1000)}s] ${s}`);
  let shotN = 0;
  const views = width ? [[width, 900]] : VIEWS[mode] || VIEWS.quick;
  const browser = await chromium.launch({ headless: !headed, args: ["--no-sandbox"] }); phase("Checking diagnostic fixtures"); await auditSelfTest(browser); await commandBarSelfTest(browser); phase("Starting screen audit");
  const cfg = { ...CFG, sd: sd || CFG.sd };
  const repro = (tab, w, extra) => `Open index.html at ${w}px wide. Start a career (State: Ohio, party: Democrat, seed ${cfg.sd}; console shortcut: newGame(${JSON.stringify({ st: cfg.st, pt: cfg.pt, sd: cfg.sd, nm: cfg.nm, ix: cfg.ix, start: cfg.start, se: cfg.se })})). ${tab ? `Open the "${tab}" tab. ` : ""}${extra || ""}Or run: node tools/qa/qa.js gui --tab="${tab || ""}" --width=${w} --sd=${cfg.sd} --headed`;
  async function record(page, check, d, ctx) {
    const GLOBAL = /^gui\.(no-name|mouse-only|tiny-text|small-target|duplicate-id|document|focus-ring|image|truncated)$/, key = check + "|" + (d.sel || "") + "|" + (check === "gui.focus-ring" || check === "gui.tiny-text" || check === "gui.no-name" ? "" : GLOBAL.test(check) ? (d.text || "").slice(0, 30) : ctx.tab); let f = F.get(key);
    if (f) { f.views.add(ctx.w); f.count++; if (d.text && f.samples.length < 5 && !f.samples.includes(d.text.slice(0, 36))) f.samples.push(d.text.slice(0, 36)); return; }
    let shot = ""; if (shotN < 60) { try { shot = `screens/${String(++shotN).padStart(2, "0")}-${check.replace(/\W+/g, "-")}-${ctx.w}-${(ctx.tab || "x").replace(/\W+/g, "")}.png`; if (d.sel) await page.evaluate(([s]) => { try { const e = document.querySelector(s.includes(" > ") ? s.split(" > ").pop() : s); if (e) { e.scrollIntoView({ block: "center" }); e.style.outline = "3px solid #ff2d55"; e.style.outlineOffset = "2px" } } catch (x) { } }, [d.sel]).catch(() => { }); await page.screenshot({ path: path.join(outDir, shot) }); } catch (e) { shot = ""; } }
    F.set(key, { check, key: check + ":" + (d.sel || d.text || "").slice(0, 70) + ":" + (ctx.tab || ""), system: "interface", sev: d.sev || "medium", title: TITLES[check] || check, expect: EXPECT[check] || "", actual: `[${ctx.tab || "screen"} @ ${ctx.w}px] ${d.msg}${d.text ? ` — "${d.text.slice(0, 50)}"` : ""}${d.sel ? ` (${d.sel})` : ""}`, src: [], fix: FIX[check] || "", cfg: null, q: null, label: "gui", screenshot: shot, repro: repro(ctx.tab, ctx.w, ctx.extra), views: new Set([ctx.w]), count: 1, samples: [], extra: null, detail: d.detail || null });
  }
  const addSimple = (check, sev, msg, ctx, sel) => ({ check, d: { sev, msg, sel }, ctx });

  for (const [w, h] of views) {
    phase(`${w}x${h}: main menu and character creation`);
    const ctx = await browser.newContext({ viewport: { width: w, height: h } }), page = await ctx.newPage(); page.setDefaultTimeout(4000);
    const errs = [];
    page.on("pageerror", e => errs.push("page error: " + e.message + " @ " + String(e.stack || "").split("\n")[1]));
    page.on("console", m => { if (m.type() === "error") errs.push("console error: " + m.text().slice(0, 200)); });
    page.on("requestfailed", r => { const u = r.url(); if (!/^data:/.test(u)) errs.push("request failed: " + u.slice(-80)); });
    page.on("response", r => { if (r.status() >= 400) errs.push("HTTP " + r.status() + " " + r.url().slice(-80)); });
    const flush = async (tab, extra) => { while (errs.length) { const m = errs.shift(); await record(page, "gui.console", { sev: /page error/.test(m) ? "high" : "medium", msg: m, text: "" }, { w, tab, extra }); } };
    const audit = async (tab, extra) => { for (const d of await auditImages(page)) await record(page,d.check,d,{w,tab,extra}); for (const d of await page.evaluate(PAGE_AUDIT).catch(e => [{ check: "gui.runner", sev: "info", msg: "audit failed: " + e.message, sel: "" }])) await record(page, d.check, d, { w, tab, extra }); for (const m of await page.evaluate(STATE_AUDIT).catch(() => [])) await record(page, "gui.misleading", { sev: "high", msg: m, sel: ".chips" }, { w, tab, extra }); await flush(tab, extra); };
    try {
      await page.goto(URL); await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation:none!important}" }); await page.waitForTimeout(350); await flush("menu"); await audit("Main menu");
      // the real new-career wizard once per size (what a first-time player does)
      if (w === views[0][0] || w <= 500) await wizard(page, w, record, flush, cov, async t => { await audit(t); await actionable(page, t, w, record); });
      await page.evaluate(c => { newGame(c); tick(3); tab = "Office"; render(); }, cfg); await page.waitForTimeout(300); await page.click("text=Got it").catch(() => { }); await flush("start");
      const tabs = await page.evaluate(() => TABS.map(t => [t[0], t[2]]));
      for (const [id, label] of tabs) {
        if (only && only !== id && only !== label) continue;
        phase(`${w}px: ${label} — controls, images, layout and tooltips`);
        await page.evaluate(i => { tab = i; PRO = null; HLP = 0; MNU = 0; render(); }, id).catch(() => { }); await page.waitForTimeout(120); await audit(label);
        // tooltips: hover the first few elements that carry one
        const tips = await page.$$("[data-t]"); let tn = 0;
        for (const el of tips) { if (tn >= 3) break; if (!(await el.isVisible().catch(() => false))) continue; tn++; try { await el.scrollIntoViewIfNeeded(); await page.waitForTimeout(120); await page.mouse.move(2, 2); await page.waitForTimeout(250); await pointOn(page, el); await page.waitForTimeout(160); const readTip = () => page.evaluate(() => { const e = document.getElementById("tip"); if (!e) return null; const r = e.getBoundingClientRect(); return { on: e.classList.contains("on"), text: e.textContent, l: r.left, t: r.top, r: r.right, b: r.bottom, vw: innerWidth, vh: innerHeight } }); let t = await readTip(); if (!t || !t.on || !t.text) { /* the page may have redrawn under a still pointer: leave and re-enter once before calling it a defect */ await page.mouse.move(2, 2); await page.waitForTimeout(80); await pointOn(page, el).catch(() => { }); await page.waitForTimeout(160); t = await readTip(); }
          if (!t || !t.on || !t.text) { const why = await el.evaluate(e => { const r = e.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), s = e.tagName.toLowerCase() + (typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\s+/)[0] : ""); return { sel: s, text: (e.innerText || e.getAttribute("aria-label") || "").trim().slice(0, 40), covered: top && !e.contains(top) && !top.contains(e) ? top.tagName.toLowerCase() + (typeof top.className === "string" && top.className ? "." + top.className.trim().split(/\s+/)[0] : "") : "", y: Math.round(r.top) } }).catch(() => ({ sel: "[data-t]", text: "", covered: "" })); await record(page, "gui.tooltip", { sev: "medium", msg: why.covered ? "the element with a tooltip is covered by " + why.covered + ", so hover shows nothing" : "hovering an element with a tooltip showed nothing", sel: why.sel, text: why.text }, { w, tab: label }); } else if (t.l < -1 || t.t < -1 || t.r > t.vw + 1 || t.b > t.vh + 1) await record(page, "gui.tooltip", { sev: "medium", msg: `tooltip leaves the window (${Math.round(t.l)},${Math.round(t.t)} to ${Math.round(t.r)},${Math.round(t.b)})`, sel: "#tip", text: t.text }, { w, tab: label }); } catch (e) { } }
        if (w === views[0][0] || w <= 500) await keyboard(page, label, w, record);
      }
      cov.push(`${tabs.length} tabs audited at ${w}px (images, overflow, clipping, names, keyboard reach, duplicate ids, placeholders, top-bar-versus-state, tooltips)`);
      phase(`${w}px: nested dialogs`); await dialogs(page, w, record, flush, cov);
      if (w === views[0][0] || w <= 500) {phase(`${w}px: real-player interaction flows`); await flows(page, w, record, flush, cov, cfg);}
      await page.evaluate(() => { tab = "Office"; render(); });
      await flush("end");
    } catch (e) { await record(page, "gui.runner", { sev: "high", msg: "graphical run aborted: " + String(e.message).split("\n")[0], sel: "" }, { w, tab: "run" }); }
    await ctx.close(); log(`${w}x${h} done`);
  }
  // Enlarged text: the Settings screen offers Text size up to 140% and Interface scale up to 150%. A player who needs them must still reach every control, so the same
  // page audit runs again at the largest text size (and at a larger interface scale on the wide screen). Findings carry the setting in their tab label.
  if (!only && !width && mode !== "quick") for (const [w, h, sc] of [[1440, 900, 125], [420, 860, 100]]) {
    const tag = `text 140%${sc > 100 ? `, interface ${sc}%` : ""}`; phase(`${w}x${h}: enlarged text (${tag})`);
    const ctx = await browser.newContext({ viewport: { width: w, height: h } }), page = await ctx.newPage(); page.setDefaultTimeout(4000); const errs = [];
    page.on("pageerror", e => errs.push("page error: " + e.message + " @ " + String(e.stack || "").split("\n")[1]));
    try {
      await page.goto(URL); await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation:none!important}" });
      await page.evaluate(([ts, sc]) => { stSet("ts", ts, 1); stSet("sc", sc, 1); }, [140, sc]); await page.waitForTimeout(250);
      const applied = await page.evaluate(() => ({ ts: getComputedStyle(document.documentElement).getPropertyValue("--ts").trim(), z: document.body.style.zoom }));
      if (applied.ts !== "1.4") await record(page, "gui.runner", { sev: "high", msg: `the enlarged-text setting did not apply (--ts is "${applied.ts}")`, sel: "" }, { w, tab: "enlarged text" });
      const audit = async tab => { for (const d of await auditImages(page)) await record(page, d.check, d, { w, tab }); for (const d of await page.evaluate(PAGE_AUDIT).catch(e => [{ check: "gui.runner", sev: "info", msg: "audit failed: " + e.message, sel: "" }])) await record(page, d.check, d, { w, tab }); };
      await audit(`Main menu (${tag})`);
      await page.evaluate(c => { newGame(c); tick(3); tab = "Office"; render(); }, cfg); await page.waitForTimeout(300); await page.click("text=Got it").catch(() => { });
      const tabs = await page.evaluate(() => TABS.map(t => [t[0], t[2]]));
      for (const [id, label] of tabs) { await page.evaluate(i => { tab = i; PRO = null; HLP = 0; MNU = 0; render(); }, id).catch(() => { }); await page.waitForTimeout(120); await audit(`${label} (${tag})`); await actionable(page, `${label} (${tag})`, w, record); }
      while (errs.length) await record(page, "gui.console", { sev: "high", msg: errs.shift(), text: "" }, { w, tab: `enlarged text (${tag})` });
      cov.push(`${tabs.length} tabs and the main menu audited at ${w}px with ${tag} (overflow, clipping, names, small targets, controls reachable by scrolling)`);
    } catch (e) { await record(page, "gui.runner", { sev: "high", msg: "enlarged-text run aborted: " + String(e.message).split("\n")[0], sel: "" }, { w, tab: "enlarged text" }); }
    await ctx.close();
  }
  await browser.close();
  const findings = [...F.values()].map(f => { const v = [...f.views].sort((a, b) => a - b); return { ...f, actual: f.actual + (f.count > 1 && f.samples.length ? `  [${f.count} like this, also: ${f.samples.join(" | ")}]` : "") + (v.length > 1 ? `  [also at ${v.filter(x => x !== f.views.values().next().value).join(", ")}px]` : ""), count: f.count, samples: undefined, views: undefined }; });
  limits.push("Contrast is not measured here (use tools/contrast.js); screenshots are not judged for beauty, only for mechanical faults.", "Only the first 3 tooltips per tab are hovered; keyboard checks run at the first and the narrowest size.", "The reachability probe checks the first 200 controls of each screen and reports at most six per screen.", "The explorer never clicks a control whose label or handler matches new career, delete, erase, reset, load, import, export, download, save, quit, exit, retire, resign or menu: those are not judged for doing nothing.");
  return { findings, coverage: cov, limits };
}

async function keyboard(page, tab, w, record) {
  // Tab through the page: every stop should be visible, show a focus indicator, and the interactive controls should all be reachable.
  const res = await page.evaluate(async () => {
    const sig = e => { const s = getComputedStyle(e); return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderColor, s.backgroundColor, s.color, s.textDecorationLine, s.transform].join("|") };
    const want = [...document.querySelectorAll("#app button:not([disabled]), #app a[href], #app input:not([type=hidden]):not([disabled]), #app select, #app textarea, #app [tabindex]:not([tabindex='-1'])")].filter(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 2 && r.height > 2 && s.visibility !== "hidden" && s.display !== "none" && !e.closest("svg") && !e.closest("[aria-hidden=true]") });
    document.activeElement && document.activeElement.blur(); const seen = new Set(), noRing = [], order = []; let prev = null, loops = 0;
    for (let i = 0; i < 260; i++) { const ev = new KeyboardEvent("keydown", { key: "Tab", bubbles: true }); document.dispatchEvent(ev); /* real focus movement is done by Playwright below */ break }
    return { want: want.length, selectors: want.slice(0, 600).map(e => (e.id ? "#" + e.id : e.tagName.toLowerCase() + (typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\s+/)[0] : ""))), sigHelp: sig(document.body) };
  }).catch(() => ({ want: 0 }));
  if (!res.want) return;
  await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
  const reached = new Set(), noRing = []; let last = null, stuck = 0;
  for (let i = 0; i < Math.min(res.want + 20, 220); i++) {
    await page.keyboard.press("Tab");
    const r = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s0 = el => { const s = getComputedStyle(el); return [s.outlineStyle, s.outlineWidth, s.boxShadow, s.borderColor, s.backgroundColor, s.color, s.textDecorationLine, s.transform, s.filter].join("|") }; const f = s0(e); e.blur(); const b = s0(e); e.focus({ preventScroll: true }); const rc = e.getBoundingClientRect(); const id = e.id ? "#" + e.id : e.tagName.toLowerCase() + (typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\s+/)[0] : ""); const inApp = !!e.closest("#app"); return { id, ring: f !== b, shown: rc.width > 0 && rc.height > 0 && rc.bottom > 0 && rc.top < innerHeight && rc.right > 0 && rc.left < innerWidth, text: (e.getAttribute("aria-label") || e.innerText || e.title || "").trim().slice(0, 40), inApp, key: id + "|" + Math.round(rc.top + scrollY) + "|" + Math.round(rc.left) } }).catch(() => null);
    if (!r) { stuck++; if (stuck > 6) break; continue; } if (r.key === last) { stuck++; if (stuck > 3) break; } else stuck = 0; last = r.key;
    if (reached.has(r.key) && reached.size > 5) break; reached.add(r.key);
    if (r.inApp && !r.ring && noRing.length < 3) noRing.push(r);
  }
  for (const r of noRing) await record(page, "gui.focus-ring", { sev: "medium", msg: "keyboard focus lands here but nothing changes visually (no focus indicator)", sel: r.id, text: r.text }, { w, tab });
  if (reached.size < Math.min(res.want, 6)) await record(page, "gui.keyboard", { sev: "high", msg: `only ${reached.size} of ${res.want} controls can be reached with the Tab key`, sel: "#app" }, { w, tab });
}

/** Actionability of every control of the current screen, the way Playwright decides it (https://playwright.dev/docs/actionability): scroll the control into view
 *  (scrollIntoViewIfNeeded, then centred if something still covers it) and require that its centre is inside the window and receives the event (hit test).
 *  A control below the fold of a pane that scrolls passes; one that no scrolling can bring into view, or that stays covered, is a genuine defect. Reads, never clicks. */
/** Put the pointer on the middle of an element the way a hand does. Playwright's locator.hover() first scrolls the element into its own idea of view, and a scroll
 *  hides a tooltip by design (and by the player's own scrolling), so a hover() on a sticky top-bar chip of a scrolled page reported "no tooltip" on five tabs while the
 *  same chip showed its tooltip to a real pointer. Moving the pointer cannot scroll; the hit test keeps an obstructed element a finding. */
async function pointOn(page, el) {
  const b = await el.boundingBox(); if (!b) return false;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 3 }); return true;
}

async function actionable(page, tab, w, record) {
  const items = await page.evaluate(() => [...document.querySelectorAll("#app button,#app input,#app select,#app textarea,#app [onclick]")].filter(e => e.offsetParent && !e.disabled && !e.closest("svg") && !(() => { for (let d = e.closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) { const sm = e.closest("summary"); if (!d.open && !(sm && sm.parentElement === d)) return true; } return false; })()).slice(0, 200) /* inside a closed disclosure a control has a box but no person (and no Playwright click) can reach it until the summary is opened (a summary that carries its own onclick is still probed) */.map((e, i) => { e.setAttribute("data-act", String(i)); return { i, t: (e.getAttribute("aria-label") || e.textContent || e.value || e.id || e.tagName).trim().replace(/\s+/g, " ").slice(0, 40) }; })).catch(() => []);
  const hit = i => page.evaluate(i => { const e = document.querySelector(`[data-act="${i}"]`); if (!e) return false; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return false; const h = document.elementFromPoint(x, y); return !!h && (h === e || e.contains(h) || h.contains(e)); }, i);
  // scripts can scroll a container whose overflow is hidden; a person cannot. Moving one to reach a control does not make the control reachable.
  const hiddenOffsets = i => page.evaluate(i => { const o = []; for (let p = document.querySelector(`[data-act="${i}"]`).parentElement; p && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (/(hidden|clip)/.test(s.overflowX + s.overflowY)) o.push([p.scrollLeft, p.scrollTop]); } return o; }, i);
  const restoreHidden = (i, o) => page.evaluate(([i, o]) => { let k = 0; for (let p = document.querySelector(`[data-act="${i}"]`).parentElement; p && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (/(hidden|clip)/.test(s.overflowX + s.overflowY)) { p.scrollLeft = o[k][0]; p.scrollTop = o[k][1]; k++; } } }, [i, o]);
  let bad = 0;
  for (const c of items) {
    const loc = page.locator(`[data-act="${c.i}"]`); let ok = false; const h0 = await hiddenOffsets(c.i).catch(() => []);
    try { await loc.scrollIntoViewIfNeeded({ timeout: 1500 }); ok = await hit(c.i); if (!ok) { await page.evaluate(i => document.querySelector(`[data-act="${i}"]`).scrollIntoView({ block: "center", inline: "center" }), c.i); ok = await hit(c.i); } } catch (e) { ok = false; }
    const h1 = await hiddenOffsets(c.i).catch(() => []); if (JSON.stringify(h0) !== JSON.stringify(h1)) { ok = false; await restoreHidden(c.i, h0).catch(() => { }); }
    if (!ok && bad++ < 6) await record(page, "gui.unreachable", { sev: "high", sel: `[data-act="${c.i}"]`, text: c.t, msg: `no scrolling brings "${c.t}" into a place where it receives clicks (Playwright actionability: scrollIntoViewIfNeeded, then centred, then a hit test at its centre)` }, { w, tab });
  }
  await page.evaluate(() => document.querySelectorAll("[data-act]").forEach(e => e.removeAttribute("data-act"))).catch(() => { });
  await page.evaluate(() => scrollTo(0, 0)).catch(() => { });
  return items.length;
}

/** Real-player flows: the new-career wizard step by step, typing in the drafting desk, a negotiation conversation, and an executive screen, followed by a generic
 *  explorer that clicks every distinct control once and reports the ones that do nothing at all (no state change, no screen change, no message). */
async function wizard(page, w, record, flush, cov, audit) {
  const step = () => page.evaluate(() => ({ h: (document.querySelector("#app h2, h2") || {}).textContent || "", next: !!document.querySelector("#wnext"), last: /begin/i.test((document.querySelector("#wnext")||{}).textContent||""), dis: !!(document.querySelector("#wnext") || {}).disabled, nm: (document.querySelector("#ng-nm") || {}).value }));
  const back = async () => { const b = await page.$("button:text-is('← Back')"); if (!b) return false; await b.click(); await page.waitForTimeout(100); return true; };
  try {
    await page.click("text=New career"); await page.waitForTimeout(150);
    let s = await step(), steps = [s.h];
    if (s.next && !s.dis) await record(page, "gui.wizard", { sev: "medium", msg: "the first wizard step allows proceeding without the required selection or name", sel: "#wnext" }, { w, tab: "Wizard step 1" });
    const painted = await page.locator("#pfg .pfo").count() > 0;
    if (painted) {
      const first=page.locator("#pfg .pfo").first(), id=await first.getAttribute("data-v");
      await first.click();
      if(await page.evaluate(()=>NG.app.pid)!==id)throw Error("portrait click did not select identity");
      await audit("Wizard portrait gallery");
      await page.click("#wnext");
      const t=await step();steps.push(t.h);
      if(!t.dis)throw Error("identity step permits empty name");
    }
    await page.fill("#ng-nm", "GUI Tester"); await page.waitForTimeout(80);
    s = await step(); if (s.dis) await record(page, "gui.wizard", { sev: "high", msg: "Continue stays disabled after a name is typed", sel: "#wnext" }, { w, tab: "Wizard step 1" });
    await audit("Wizard step 1");
    // forward through each step; on each step go Back once and Forward again, the name must survive
    for (let i = painted ? 2 : 1; i < 9; i++) {
      s = await step(); if (!s.next || s.last) break;
      await page.click("#wnext"); await page.waitForTimeout(120); const t = await step(); steps.push(t.h);
      if (!t.next) break;
      await audit("Wizard step " + (i + 1) + ": " + t.h.slice(0, 24));
      if (i === 1 || i === 3) { if (await back()) { const b = await step(); if (b.h !== steps[steps.length - 2]) await record(page, "gui.wizard", { sev: "medium", msg: `Back from "${t.h}" does not return to the previous step (shows "${b.h}")`, sel: "button" }, { w, tab: "Wizard" }); await page.click("#wnext"); await page.waitForTimeout(100); } }
    }
    // go back to the start: the typed name must still be there
    for (let i = 0; i < 8 && await back(); i++) { }
    if(painted)await page.click("#wnext");
    const nm = await page.evaluate(() => (document.querySelector("#ng-nm") || {}).value);
    if (nm !== "GUI Tester") await record(page, "gui.wizard", { sev: "medium", msg: `the typed name is lost when the player goes back through the wizard (field shows "${nm || ""}")`, sel: "#ng-nm" }, { w, tab: "Wizard" });
    // Sample ordinary choice groups at each viewport; exhaustive painted-wizard option coverage runs in portrait-preview.
    for (let i = 0; i < 9; i++) {
      const groups = await page.evaluate(() => { const o = {}; for (const e of document.querySelectorAll("[data-g]")) if (e.offsetParent) (o[e.dataset.g] = o[e.dataset.g] || []).push(e.dataset.v); return o });
      for (const [g, vals] of Object.entries(groups)) { if (vals.length > 12) continue; const v = vals[vals.length - 1]; const el = await page.$(`[data-g="${g}"][data-v="${v}"]`); if (!el) continue; await el.click().catch(() => { }); await page.waitForTimeout(40); const on = await page.evaluate(([g, v]) => { const e = document.querySelector(`[data-g="${g}"][data-v="${v}"]`); return !!e && (/\bon\b|\bsel\b|\bact/.test(e.className) || e.getAttribute("aria-pressed") === "true" || e.getAttribute("aria-checked") === "true" || e.classList.contains("on")) }, [g, v]); if (!on) await record(page, "gui.wizard", { sev: "low", msg: `choosing "${g}=${v}" gives no visible or announced selected state`, sel: `[data-g=${g}]` }, { w, tab: "Wizard" }); }
      const s2 = await step(); if (!s2.next || s2.last) break; await page.click("#wnext"); await page.waitForTimeout(100);
    }
    if (await page.$("#wnext")) { await page.click("#wnext"); await page.waitForTimeout(250); }
    await page.waitForTimeout(300); await page.click("text=Got it").catch(() => { }); await flush("Wizard");
    const made = await page.evaluate(() => typeof G !== "undefined" && G && G.me && G.me.nm);
    if (made !== "GUI Tester") await record(page, "gui.wizard", { sev: "high", msg: `finishing the wizard did not create the career with the typed name (got ${JSON.stringify(made)})`, sel: "#wnext" }, { w, tab: "Wizard" });
    cov.push(`new-career wizard: ${steps.length} steps walked at ${w}px with Back/Continue, name persistence and sampled option groups (exhaustive painted-wizard options tested separately)`);
  } catch (e) { await record(page, "gui.wizard", { sev: "high", msg: "the new-career wizard could not be completed by clicking: " + String(e.message).split("\n")[0], sel: "#wnext" }, { w, tab: "Wizard" }); }
}

async function flows(page, w, record, flush, cov, cfg) {
  await page.evaluate(c => { try { closeDw() } catch (e) { } newGame(c); tick(3); tab = "Office"; render(); }, cfg); await page.waitForTimeout(250); await page.click("text=Got it").catch(() => { });
  // 1. drafting desk: typing must keep focus and the text typed
  try {
    await page.evaluate(() => { tab = "Draft"; PRO = null; HLP = 0; MNU = 0; render(); }); await page.waitForTimeout(150);
    const ta = await page.$("#tx");
    if (!ta) await record(page, "gui.flow", { sev: "high", msg: "the Drafting tab has no text area to type a bill into", sel: "#tx" }, { w, tab: "Drafting" });
    else {
      await ta.click(); await page.evaluate(() => { window.__tx = document.getElementById("tx") }); await page.keyboard.type("Title: GUI test act\nSection 1. Increase the state minimum wage to $9.50 an hour.", { delay: 4 }); await page.waitForTimeout(120);
      const r = await page.evaluate(() => { const t = document.getElementById("tx"); return { same: t === window.__tx, focus: document.activeElement === t, val: t && t.value } });
      if (!r.same || !r.focus) await record(page, "gui.flow", { sev: "high", msg: "typing in the drafting desk re-renders the page and drops keyboard focus (the player loses their place after a few characters)", sel: "#tx" }, { w, tab: "Drafting" });
      if (!/minimum wage/.test(r.val || "")) await record(page, "gui.flow", { sev: "high", msg: "text typed into the drafting desk is lost", sel: "#tx" }, { w, tab: "Drafting" });
      cov.push(`drafting desk typing keeps focus and text at ${w}px`);
    }
  } catch (e) { await record(page, "gui.flow", { sev: "medium", msg: "drafting typing flow failed: " + String(e.message).split("\n")[0], sel: "#tx" }, { w, tab: "Drafting" }); }
  await flush("Drafting");
  // 2. negotiation conversation: file a bill the way the desk does, open a conversation with a member and answer it by clicking
  try {
    const filed = await page.evaluate(() => { try { if (typeof dfReset == "function") dfReset(); TXT = "Title: GUI negotiation act\nSpend $120 million on schools."; if (typeof dfSplit == "function") dfSplit(); G.cap = Math.max(G.cap, 3); tab = "Draft"; const n = G.bills.length + G.done.length; an(); intro(); return G.bills.length + G.done.length > n } catch (e) { return false } });
    const tgt = await page.evaluate(() => { const b = G.bills.find(b => b.sp && b.sp.id == 0 && b.st != "dead" && b.st != "law"); if (!b) return null; const m = members(b.ch).find(m => !m.P && m.p != G.me.p) || members(b.ch).find(m => !m.P); return m ? { bid: b.id, mid: m.id } : null });
    if (!filed || !tgt) cov.push(`negotiation flow skipped at ${w}px (no bill could be filed: ${filed ? "no target" : "filing refused"})`);
    else {
      await page.evaluate(([m, b]) => { G.cap = Math.max(G.cap, 3); if (G.met) delete G.met[m]; tab = "Legislature"; talk(m, b) }, [tgt.mid, tgt.bid]); await page.waitForTimeout(150);
      const cv = await page.evaluate(() => { const c = document.querySelector(".cvx,.conv,[class*=cv]"); return { has: !!c, opts: [...document.querySelectorAll("[onclick^='cvAct']")].filter(e => e.offsetParent).map(e => e.textContent.trim().slice(0, 40)), model: !!G.cv } });
      if (!cv.model) await record(page, "gui.flow", { sev: "medium", msg: "talk() opened no conversation", sel: "" }, { w, tab: "Negotiation" });
      else if (!cv.opts.length) await record(page, "gui.flow", { sev: "high", msg: "a conversation is open but the screen offers no reply buttons (the player cannot answer or leave)", sel: "" }, { w, tab: "Negotiation" });
      else {
        const before = await page.evaluate(() => JSON.stringify({ l: G.cv.lines.length, o: G.cv.opts.map(o => o.id) }));
        await page.click("[onclick^='cvAct']:visible >> nth=0").catch(() => { }); await page.waitForTimeout(150);
        const after = await page.evaluate(() => JSON.stringify({ l: G.cv ? G.cv.lines.length : -1, o: G.cv ? G.cv.opts.map(o => o.id) : [] }));
        if (before === after) await record(page, "gui.inert-control", { sev: "high", msg: "clicking a reply in a negotiation conversation changes nothing", sel: "[onclick^=cvAct]" }, { w, tab: "Negotiation" });
        await page.evaluate(() => { try { cvAct("leave") } catch (e) { } }); await flush("Negotiation"); cov.push(`negotiation conversation opened and answered by clicking at ${w}px`);
      }
    }
  } catch (e) { await record(page, "gui.flow", { sev: "medium", msg: "negotiation flow failed: " + String(e.message).split("\n")[0], sel: "" }, { w, tab: "Negotiation" }); }
  let dlgs = 0; const onDlg = d => { dlgs++; d.accept().catch(() => { }) }; page.on("dialog", onDlg);
  const explore = async (scn) => {
  const SKIP = /mnGo\(|new career|delete|erase|reset|load|import|export|download|save|quit|exit|retire|resign|menu/i;
  let clicked = 0, inert = 0, failed = 0, miss = 0, listed = 0, unreadable = 0, why = {};
  const tabs = await page.evaluate(() => TABS.map(t => [t[0], t[2]]));
  for (const [id, label] of tabs) {
    await page.evaluate(i => { tab = i; PRO = null; HLP = 0; MNU = 0; try { closeDw() } catch (e) { } render() }, id).catch(() => { }); await page.waitForTimeout(80);
    const list = await page.evaluate(() => { document.querySelectorAll("#app details").forEach(d => { d.open = true }); const seen = new Set(), o = []; for (const e of document.querySelectorAll("#app [onclick]:not([disabled]):not(a)")) { if (!e.offsetParent) continue; const k = e.getAttribute("onclick"); if (seen.has(k) || /^tab=/.test(k) || /nq\(|tick\(/.test(k)) continue; seen.add(k); if (/(^|\s)(on|sel|selected|act|active|cur|current)(\s|$)/.test(e.className) || e.getAttribute("aria-pressed") === "true" || e.getAttribute("aria-selected") === "true" || e.getAttribute("aria-current")) continue; o.push({ k, t: (e.innerText || e.getAttribute("aria-label") || "").trim().slice(0, 40) }) } return o.slice(0, 30) });
    listed += list.length;
    for (const c of list) {
      if (SKIP.test(c.t) || SKIP.test(c.k)) continue;
      const st = () => page.evaluate(() => { let g = "", bad = false; try { g = JSON.stringify(G) } catch (e) { bad = true } let h = 0; for (let i = 0; i < g.length; i += 7) h = (h * 31 + g.charCodeAt(i)) | 0; return { bad, h, len: g.length, dom: (document.getElementById("app") || document.body).innerHTML.length + "|" + document.querySelectorAll("aside.drawer").length, msg: String(typeof msg !== "undefined" ? msg : ""), tab, y: Math.round(window.scrollY) }; });
      await page.evaluate(() => document.querySelectorAll("#app details").forEach(d => { d.open = true })).catch(() => { }); const sel = `#app [onclick="${c.k.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"]`; let el = await page.$(sel + ":visible"); if (!el) { await page.evaluate(i => { try { closeDw() } catch (e) { } tab = i; PRO = null; HLP = 0; MNU = 0; render(); document.querySelectorAll("#app details").forEach(d => { d.open = true }) }, id).catch(() => { }); el = await page.$(sel + ":visible"); } if (!el || !(await el.isVisible().catch(() => false))) { miss++; if (miss <= 3) why["miss:" + c.k.slice(0, 40)] = 1; continue; }
      const a = await st(); try { await el.click({ timeout: 1500 }); } catch (e) { failed++; const m = String(e.message).split("\n")[0].slice(0, 60); why[m] = (why[m] || 0) + 1; await page.evaluate(() => { try { closeDw() } catch (x) { } }).catch(() => { }); continue; } await page.waitForTimeout(90); clicked++;
      const b = await st();
      const same = sameView(a, b); if (same === null) unreadable++; // a state that cannot be read is never "unchanged": it is counted and said in the coverage line
      else if (same) { inert++; await record(page, "gui.inert-control", { sev: "medium", msg: `clicking this button changes nothing: no game state, no screen change, no message`, sel: c.k.slice(0, 50), text: c.t || c.k.slice(0, 30) }, { w, tab: label }); }
      await page.evaluate(() => { try { closeDw() } catch (e) { } }).catch(() => { }); await flush(label);
    }
  }
  cov.push(`generic explorer (${scn}) clicked ${clicked} distinct controls across ${tabs.length} tabs at ${w}px (${inert} did nothing, ${failed} could not be clicked, ${miss} not found again, ${unreadable} could not be compared because the game state was unreadable, ${listed} listed${Object.keys(why).length ? ": " + JSON.stringify(why) : ""})`);
  };
  await explore("state representative");
  // 4. executive scenario (controlled: the player is promoted to governor, then every executive control is clicked)
  try { await page.evaluate(c => { newGame(c); tick(2); G.off = 1; setExec("gov", G.me); G.me.P = 1; syncSeat(); refreshDist(); CHALL.forEach(organize); G.cap = slotMax(); tab = "Executive"; render() }, cfg); await page.waitForTimeout(250); await page.click("text=Got it").catch(() => { }); await explore("controlled: governor"); } catch (e) { await record(page, "gui.flow", { sev: "medium", msg: "executive scenario failed: " + String(e.message).split("\n")[0], sel: "" }, { w, tab: "Executive" }); }
  page.off("dialog", onDlg); if (dlgs) cov.push(`${dlgs} native confirm/alert dialogs were accepted during exploration at ${w}px`);
}

async function dialogs(page, w, record, flush, cov) {
  const open = async (name, code, closer) => {
    await page.evaluate(code).catch(e => null); await page.waitForTimeout(150);
    const d = await page.evaluate(() => { const a = document.querySelector("aside.drawer"), s = document.querySelector(".scrim"); if (!a) return null; const r = a.getBoundingClientRect(); const ae = document.activeElement; return { role: a.getAttribute("role"), label: a.getAttribute("aria-label") || a.querySelector("h2,h3") && a.querySelector("h2,h3").textContent, scrim: !!s, scrims: document.querySelectorAll(".scrim").length, inside: !!(ae && a.contains(ae)), w: r.width, vw: innerWidth, l: r.left, r: r.right, close: !!a.querySelector(".x,[aria-label=Close]") } });
    if (!d) { await record(page, "gui.dialog", { sev: "high", msg: `"${name}" did not open`, sel: "aside.drawer" }, { w, tab: name }); return; }
    if (!d.role) await record(page, "gui.dialog", { sev: "medium", msg: "dialog has no role=dialog (assistive technology does not announce it)", sel: "aside.drawer" }, { w, tab: name });
    if (!d.label || !String(d.label).trim()) await record(page, "gui.dialog", { sev: "low", msg: "dialog has no accessible name", sel: "aside.drawer" }, { w, tab: name });
    if (d.scrims > 1) await record(page, "gui.dialog", { sev: "medium", msg: d.scrims + " overlays are stacked at once (nested dialogs fight for the screen)", sel: ".scrim" }, { w, tab: name });
    if (d.r > d.vw + 2 || d.l < -2) await record(page, "gui.dialog", { sev: "high", msg: "dialog extends outside the window", sel: "aside.drawer" }, { w, tab: name });
    if (!d.close) await record(page, "gui.dialog", { sev: "medium", msg: "dialog has no visible close button", sel: "aside.drawer" }, { w, tab: name });
    if (!d.inside) await record(page, "gui.dialog-focus", { sev: "medium", msg: "keyboard focus stays behind the dialog when it opens (keyboard and screen-reader users are left on the page underneath)", sel: "aside.drawer" }, { w, tab: name });
    // is focus trapped? press Tab 40 times; focus must not land on the page behind the scrim
    let escaped = 0; for (let i = 0; i < 40; i++) { await page.keyboard.press("Tab"); const out = await page.evaluate(() => { const a = document.querySelector("aside.drawer"), e = document.activeElement; return !!(a && e && e !== document.body && !a.contains(e)) }); if (out) escaped++; }
    if (escaped > 3) await record(page, "gui.dialog-focus", { sev: "medium", msg: `Tab moves focus out of the open dialog to the page behind it (${escaped} of 40 presses)`, sel: "aside.drawer" }, { w, tab: name });
    await audit(page, name, w, record);
    await page.keyboard.press("Escape"); await page.waitForTimeout(120);
    const still = await page.evaluate(() => !!document.querySelector("aside.drawer"));
    if (still) { await record(page, "gui.dialog", { sev: "high", msg: "Escape does not close the dialog", sel: "aside.drawer" }, { w, tab: name }); await page.evaluate(() => closeDw()).catch(() => { }); }
    await flush(name);
  };
  const audit = async (page, tab, w, record) => { for (const d of await auditImages(page)) await record(page,d.check,d,{w,tab}); for (const d of await page.evaluate(PAGE_AUDIT).catch(() => [])) if (!["gui.clipped", "gui.truncated"].includes(d.check)) await record(page, d.check, d, { w, tab }); };
  await page.evaluate(() => { tab = "Office"; PRO = null; HLP = 0; MNU = 0; render(); }); 
  await open("Guide dialog", "openGuide()");
  await open("Save and load dialog", "MNU=1;PRO=null;HLP=0;render()");
  await open("Person dossier dialog", "(()=>{const m=members(pch()||'SH').find(x=>!x.P);PRO=m?m.id:null;HLP=0;MNU=0;render()})()");
  // nested: open a dossier, then the guide on top of it; exactly one should be on screen and one Escape should leave a clean page
  await page.evaluate(() => { const m = members(pch() || "SH").find(x => !x.P); PRO = m.id; render(); openGuide(); }).catch(() => { }); await page.waitForTimeout(150);
  const n = await page.evaluate(() => ({ drawers: document.querySelectorAll("aside.drawer").length, scrims: document.querySelectorAll(".scrim").length }));
  if (n.drawers > 1 || n.scrims > 1) await record(page, "gui.dialog", { sev: "medium", msg: `opening a dialog from another dialog leaves ${n.drawers} drawers and ${n.scrims} overlays on screen`, sel: "aside.drawer" }, { w, tab: "Nested dialogs" });
  await page.keyboard.press("Escape"); await page.waitForTimeout(100); const left = await page.evaluate(() => !!document.querySelector("aside.drawer"));
  if (left) { await record(page, "gui.dialog", { sev: "medium", msg: "after opening a dossier and then the guide, one Escape does not return to the page (a hidden dialog remains)", sel: "aside.drawer" }, { w, tab: "Nested dialogs" }); await page.evaluate(() => closeDw()).catch(() => { }); }
  // keyboard help shortcut
  await page.evaluate(() => { document.activeElement && document.activeElement.blur(); closeDw(); }).catch(() => { }); await page.keyboard.press("h"); await page.waitForTimeout(150);
  if (!(await page.evaluate(() => !!document.querySelector("aside.drawer")))) await record(page, "gui.shortcut", { sev: "low", msg: "the H key does not open the help drawer although the interface says it does", sel: "" }, { w, tab: "Office" }); else await page.evaluate(() => closeDw()).catch(() => { });
  // election night overlay and achievement overlay
  const ev = await page.evaluate(() => { for (let i = 0; i < 12 && !(G.en && !G.en.seen); i++) { try { tick(1) } catch (e) { return "tick failed: " + e.message } } if (G.en && !G.en.seen) { tab = "Elections"; render(); return "night"; } return "none" }).catch(() => "none");
  if (ev === "night") { await page.waitForTimeout(150); const ov = await page.evaluate(() => { const n = document.querySelector(".night,.nightv,[class*=night]"); if (!n) return null; const r = n.getBoundingClientRect(); return { w: r.width, vw: innerWidth, r: r.right, btn: !!document.querySelector("button[onclick='enSkip()'],button[onclick='enClose()']") } }); if (ov) { if (ov.r > ov.vw + 3) await record(page, "gui.dialog", { sev: "high", msg: "election night overlay is wider than the window", sel: ".night" }, { w, tab: "Election night" }); if (!ov.btn) await record(page, "gui.dialog", { sev: "high", msg: "election night has no Skip or Close button: the player could be trapped", sel: ".night" }, { w, tab: "Election night" }); await audit(page, "Election night", w, record); } await page.evaluate(() => { try { enSkip(); enClose() } catch (e) { } }).catch(() => { }); cov.push(`election night overlay inspected at ${w}px`); }
  else if (String(ev).startsWith("tick failed")) await record(page, "gui.console", { sev: "high", msg: ev, sel: "" }, { w, tab: "Advance time" });
  cov.push(`dialogs at ${w}px: guide, save/load, person dossier, nested dialogs, Escape, focus entry and trap, H shortcut`);
}

const TITLES = { "gui.console": "Browser console error or uncaught exception", "gui.image": "Broken image", "gui.overflow-x": "Page scrolls sideways", "gui.unreachable": "Control cut off, clipped or covered", "gui.clipped": "Text or content is cut off", "gui.truncated": "Text shortened with no way to read it", "gui.no-name": "Control without an accessible name", "gui.mouse-only": "Control that works only with a mouse", "gui.small-target": "Touch target too small", "gui.duplicate-id": "Duplicate element id", "gui.document": "Document basics missing", "gui.placeholder-text": "Placeholder text visible to the player", "gui.tiny-text": "Text too small to read", "gui.misleading": "Interface contradicts the game state", "gui.tooltip": "Tooltip fault", "gui.focus-ring": "Keyboard focus is invisible", "gui.keyboard": "Controls unreachable by keyboard", "gui.dialog": "Dialog fault", "gui.dialog-focus": "Dialog does not manage keyboard focus", "gui.shortcut": "Keyboard shortcut missing", "gui.wizard": "New-career wizard fault", "gui.flow": "A real player flow fails", "gui.inert-control": "Control that does nothing", "gui.runner": "Graphical run problem" };
const EXPECT = { "gui.inert-control": "Every visible button changes the game, the screen or tells the player why it cannot.", "gui.wizard": "The wizard can be walked forward and back, keeps what was typed, and creates the career.", "gui.flow": "Typing, negotiating and similar everyday actions work by mouse and keyboard.", "gui.console": "No console errors or uncaught exceptions while using the game.", "gui.image": "Every visible image loads.", "gui.overflow-x": "No horizontal scrolling at any supported window width.", "gui.unreachable": "Every visible control lies inside the window, is not clipped by a container and is not covered by another element, at every supported width.", "gui.clipped": "Visible text is fully readable.", "gui.no-name": "Every button, link and field has a name a screen reader can speak.", "gui.mouse-only": "Everything clickable is also reachable and operable by keyboard.", "gui.misleading": "Numbers on screen equal the game state.", "gui.tooltip": "Tooltips appear on hover and focus and stay inside the window.", "gui.focus-ring": "Keyboard focus is always visible.", "gui.dialog": "Dialogs have a role and a name, fit the window, close with Escape, and do not stack.", "gui.dialog-focus": "Focus moves into a dialog when it opens and stays there until it closes.", "gui.placeholder-text": "No undefined, NaN, [object Object] or similar on screen." };
const FIX = { "gui.unreachable": "Let the bar wrap or shrink its buttons (flex-wrap, min-width:0, smaller padding) at narrow widths; check the box of each control, not just document.scrollWidth.", "gui.console": "Open the browser developer console at the stated step; fix the failing call and add a regression test.", "gui.clipped": "Allow wrapping (min-width:0; overflow-wrap:anywhere) or give the container room; check the narrow layout in src/ui3.css.", "gui.no-name": "Add aria-label to icon-only controls.", "gui.mouse-only": "Use <button> or add tabindex=0, role=button and a keydown handler for Enter and Space.", "gui.focus-ring": "Add a :focus-visible outline in src/ui3.css (the player cannot see where the keyboard is).", "gui.dialog-focus": "On open: focus the dialog's close button or heading; trap Tab inside; on close: return focus to the opener.", "gui.dialog": "Give the drawer role=dialog and aria-modal=true, an aria-label, and close the previous overlay before opening a new one." };
/** Did a click change nothing at all? null when either reading of the game state failed (then nothing can be said). Exported so a test can pin it. */
function sameView(a, b) { if (a.bad || b.bad) return null; return a.h === b.h && a.len === b.len && a.dom === b.dom && a.msg === b.msg && a.tab === b.tab && a.y === b.y; }
module.exports = { run, VIEWS, PAGE_AUDIT, auditSelfTest, sameView };
