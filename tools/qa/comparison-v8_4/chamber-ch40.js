"use strict";
// CH40 comparison-only overlay. Reads state, never writes G, never calls rnd(), never creates people.
// ?ch40=A|B|off (default off = exact V8.1). Alt+Shift+K cycles off -> A -> B. It reuses only approved painted scenes
// already shipped in assets/scenes (campaign-hq, news-room, archives); it adds no art and no assets.
(() => {
  const V = ["off", "A", "B"], q = new URLSearchParams(location.search).get("ch40");
  const ART = { People: "campaign-hq", Stories: "news-room" };
  function set(v) {
    if (!V.includes(v)) v = "off";
    if (v === "off") document.documentElement.removeAttribute("data-ch40"); else document.documentElement.dataset.ch40 = v;
    decorate();
  }
  function decorate() {
    const v = document.documentElement.dataset.ch40 || "off", main = document.querySelector("main.view"); if (!main) return;
    const screen = main.dataset.screen;
    // 1. one approved painting per screen: People and Stories stop reusing the Archives plate.
    const img = main.querySelector("header.scene > img.scene-paint, .report-hero > img.scene-paint");
    if (img) {
      if (!img.dataset.ch40Orig) img.dataset.ch40Orig = img.dataset.scene;
      const want = v !== "off" && ART[screen] ? ART[screen] : img.dataset.ch40Orig;
      if (img.dataset.scene !== want) { img.dataset.scene = want; img.style.setProperty("--scene-w", ((typeof SCENE_PAINT !== "undefined" && SCENE_PAINT[want] && SCENE_PAINT[want].width) || 1200) + "px"); img.src = "assets/scenes/" + want + ".webp"; }
    }
    // 2. mark empty states by their own text so CSS can fold them (reads text only).
    if (screen === "History") main.querySelectorAll(".c").forEach(c => {
      const t = c.textContent.trim();
      c.classList.toggle("ch40-empty", t.length < 230 && /No roll calls yet|No bill of yours|None yet|No one holds|just beginning|Nothing/i.test(t) && !c.querySelector(".vrtiles"));
    });
    if (screen === "Stories") {
      const papers = [...main.querySelectorAll(".front > *")];
      papers.forEach(a => a.classList.toggle("ch40-none", /Nothing in this paper yet/i.test(a.textContent)));
      const front = main.querySelector(".front");
      if (front) front.classList.toggle("ch40-allnone", papers.length > 0 && papers.every(a => a.classList.contains("ch40-none")));
    }
    if (screen === "People") {
      const s = main.querySelector(".people-summary");
      if (s) s.classList.toggle("ch40-flat", /Friendly 0\b/.test(s.textContent) && /Wary 0\b/.test(s.textContent));
    }
  }
  let raf = 0;
  new MutationObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; decorate(); }); }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("keydown", e => {
    if (e.altKey && e.shiftKey && e.code === "KeyK") { const c = document.documentElement.dataset.ch40 || "off"; set(V[(V.indexOf(c) + 1) % 3]); e.preventDefault(); }
  });
  window.CH40 = { set, decorate, variants: V };
  set(q || "off");
})();
