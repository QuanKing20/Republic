"use strict";
// CH42 comparison-only creator overlay. Reads state, never writes G or NG, never calls rnd(), never creates people.
// ?ch42=A|B|off (default off = exact V8.1). Alt+Shift+C cycles off -> A -> B. Same data, same painted portraits, same steps and handlers.
// ?ch42i=R switches the refined Office/People/Stories candidate. It restyles the C Chamber creator (#stp form, #pv preview) and mirrors two read-only blocks: the candidate file (A) and the aging strip (A, B).
(() => {
  const V = ["off", "A", "B"], q = new URLSearchParams(location.search).get("ch42");
  const html = document.documentElement;
  let obs = null;
  function set(v) {
    if (!V.includes(v)) v = "off";
    if (v === "off") html.removeAttribute("data-ch42"); else html.dataset.ch42 = v;
    decorate();
  }
  const safe = s => typeof esc === "function" ? esc(String(s)) : String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function fileRows() {
    const bg = (BGS.find(b => b.id === NG.bg) || BGS[0]), st = STARTS.find(x => x[0] === NG.start);
    const has = typeof ngHasPortrait === "function" && ngHasPortrait();
    return [
      ["Portrait", has ? "Chosen" : "Not chosen yet", has],
      ["Name and age", NG.nm.trim() ? safe(NG.nm.trim()) + ", " + NG.age : "Not entered yet", !!NG.nm.trim()],
      ["Politics", safe(partyLab()) + " · " + safe(IXL(ixOf(NG.pos))), MN.step > 2],
      ["Before politics", safe(bg.job), MN.step > 3],
      ["Platform", NG.pri.length ? NG.pri.map(k => safe(CATS[k])).join(", ") : "No promises yet", MN.step > 3],
      ["Starting point", safe(sn(NG.st)) + " · " + safe(st ? st[1] : "Sitting legislator"), MN.step > 4]
    ];
  }
  function fold() {
    // R: wrap the Office press echo in a closed <details>; nothing is removed, only disclosed.
    const p = document.querySelector('.view[data-screen="Office"] .office-press');
    if (!p || p.querySelector(".ch42-fold")) return;
    const items = [...p.children].filter(c => c.tagName !== "HEADER");
    if (!items.length) return;
    const d = document.createElement("details"); d.className = "ch42-fold";
    const sum = document.createElement("summary"); sum.textContent = "Press echo · " + p.querySelectorAll("article").length + " headline" + (p.querySelectorAll("article").length === 1 ? "" : "s");
    d.append(sum, ...items); p.append(d);
  }
  function decorate() {
    const v = html.dataset.ch42 || "off", stage = document.querySelector(".op-stage");
    if (obs) obs.disconnect();
    try {
      if (html.dataset.ch42i === "R") fold();
      document.querySelectorAll(".ch42-years,.ch42-file").forEach(n => { if (v === "off" || !stage || !n.dataset.keep) n.remove(); });
      if (v !== "off" && stage) {
        const pv = stage.querySelector("#pv"), stp = stage.querySelector("#stp");
        // aging strip: the preview keeps it hidden, the Identity step shows it beside the form (read-only copy of the preview's own markup).
        const years = pv && pv.querySelector(".op-years");
        if (years && stp && stp.querySelector(".pfidentity")) {
          const box = document.createElement("section"); box.className = "ch42-years"; box.setAttribute("aria-label", "Your portrait through the years");
          box.innerHTML = '<h3>Through the years</h3><div class="ch42-yrs">' + years.innerHTML + '</div><p class="m">Your portrait ages with your career. Age changes the face, never the identity.</p>';
          stp.querySelector(".pfidentity").after(box);
        }
        // candidate file (A only): the preview checklist replaces the empty frame and the fact list without dropping any of its facts.
        if (v === "A" && pv) {
          const f = document.createElement("section"); f.className = "ch42-file"; f.setAttribute("aria-label", "Candidate file");
          f.innerHTML = '<h3>Candidate file</h3><ol>' + fileRows().map((r, i) => '<li class="' + (i === MN.step || (i === 5 && MN.step === 4) ? "cur " : "") + (r[2] ? "ok" : "") + '"><span>' + safe(r[0]) + '</span><b>' + r[1] + '</b></li>').join("") + '</ol>';
          pv.append(f);
        }
      }
      const pv2 = document.querySelector(".op-stage #pv");
        // a panel that can scroll at large zoom must be reachable by keyboard (axe scrollable-region-focusable)
        if (pv2 && html.dataset.ch42) { if (pv2.scrollHeight > pv2.clientHeight + 1) pv2.tabIndex = 0; else if (pv2.getAttribute("tabindex") === "0") pv2.removeAttribute("tabindex"); }
    } finally { if (obs && document.body) obs.observe(document.body, { childList: true, subtree: true }); }
  }
  let raf = 0;
  obs = new MutationObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; decorate(); }); });
  document.addEventListener("keydown", e => {
    if (e.altKey && e.shiftKey && e.code === "KeyC") { set(V[(V.indexOf(html.dataset.ch42 || "off") + 1) % 3]); e.preventDefault(); }
  });
  // refined Office/People/Stories candidate: ?ch42i=R (also switches CH40 A on, which it builds on)
  function setInfo(on) {
    if (on) { html.dataset.ch42i = "R"; if (window.CH40) CH40.set("A"); } else { html.removeAttribute("data-ch42i"); if (window.CH40) CH40.set("off"); }
    decorate();
  }
  window.addEventListener("resize", () => decorate());
  window.CH42 = { set, setInfo, decorate, variants: V };
  set(q || "off");
  setInfo(new URLSearchParams(location.search).get("ch42i") === "R");
})();
