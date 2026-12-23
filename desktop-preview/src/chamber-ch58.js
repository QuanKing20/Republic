"use strict";
// CH58 comparison-only overlay. ?ch58=on|off (default off = exact V8.4.1). Alt+Shift+F toggles.
// Post-render DOM work only: reads G, never writes G or NG, never calls rnd() or Math.random, never creates people.
// Its one DOM job: the Executive standing record prints up to two names joined without a separator; this
// splits them back into separate list items using the real order/case/bill names (textContent only).
(() => {
  const html = document.documentElement, q = new URLSearchParams(location.search).get("ch58");
  let obs = null, raf = 0;
  const names = () => {
    const out = [];
    try { for (const c of (G.ct && G.ct.cs) || []) if (c && c.nm) out.push(String(c.nm)); } catch (e) {}
    try { for (const o of (G.ex && G.ex.ord) || []) if (o && o.nm) out.push(String(o.nm)); } catch (e) {}
    try { for (const b of G.bills || []) { const t = b && (b.t || b.nm); if (t) out.push(String(t)); } } catch (e) {}
    return [...new Set(out)].sort((a, b) => b.length - a.length);
  };
  function split(text, pool) {
    const parts = []; let rest = text;
    while (rest.length) { const hit = pool.find(n => rest.startsWith(n)); if (!hit) return null; parts.push(hit); rest = rest.slice(hit.length); }
    return parts;
  }
  function execLists() {
    const pool = names();
    for (const sec of document.querySelectorAll(".cir-exec-record > section")) {
      const p = sec.querySelector(":scope > p"), count = sec.querySelector(":scope > b");
      if (!p || sec.dataset.ch58) continue;
      const parts = split(p.textContent, pool);
      if (!parts || parts.length < 2) continue;
      const ul = document.createElement("ul"); ul.className = "ch58-list";
      for (const t of parts) { const li = document.createElement("li"); li.textContent = t; ul.append(li); }
      const more = count ? Number(count.textContent) - parts.length : 0;
      p.replaceWith(ul);
      if (more > 0) { const m = document.createElement("span"); m.className = "ch58-more"; m.textContent = "+" + more + " more"; ul.after(m); }
      sec.dataset.ch58 = "1";
    }
  }
  function decorate() {
    if (obs) obs.disconnect();
    try { if (html.dataset.ch58 === "on") execLists(); }
    finally { if (obs && document.body) obs.observe(document.body, { childList: true, subtree: true }); }
  }
  function set(on) {
    if (on) html.dataset.ch58 = "on"; else html.removeAttribute("data-ch58");
    decorate();
  }
  obs = new MutationObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; decorate(); }); });
  document.addEventListener("keydown", e => { if (e.altKey && e.shiftKey && e.code === "KeyF") { set(html.dataset.ch58 !== "on"); e.preventDefault(); } });
  window.CH58 = { set, decorate };
  set(q === "on");
})();
