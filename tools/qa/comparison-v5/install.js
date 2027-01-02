"use strict";
(() => {
  const base = Preview.base, keys = Object.keys(base), enhanced = Object.fromEntries(keys.map(k => [k, window[k]]));
  const LG = { original: 0, M1: 1, M2: 2, A: 3, B: 4 };
  const LG_VALUE = ["original", "M1", "M2", "A", "B"];
  const dialog = document.createElement("dialog");
  dialog.id = "designs"; dialog.setAttribute("aria-labelledby", "designTitle");
  const labels = ["Opening", "Navigation", "Elections", "Press", "Legislature", "Executive", "Election night", "Chamber layer"];
  const options = [
    [["A", "Civic"], ["B", "Gazette"], ["C", "Chamber"]],
    [["A", "Ledger"], ["B", "Horizontal"]],
    [["A", "A"], ["B", "B"], ["C", "C"], ["D", "D · Chamber Console"], ["E", "E · Chamber Folio"]],
    [["A", "Print"], ["B", "Broadcast"], ["C", "C · Chamber Gallery"], ["D", "D · Chamber Folio"]],
    [["M1", "M1 · Division Floor"], ["M2", "M2 · Order Paper"], ["A", "A · Institutional Chamber"], ["B", "B · Floor Operations"]],
    [["a", "A · Briefing"], ["b", "B · Cabinet room"]],
    [["A", "A · Broadcast"], ["B", "B · Dossier"]],
    [["foundation", "Foundation · tokens and materials"], ["chamber-a", "Chamber 01 · A · Institutional"], ["chamber-b", "Chamber 01 · B · Command desk"]]
  ];
  dialog.innerHTML = `<form method="dialog">
<small>FEDERALIS &nbsp; / &nbsp; CHAMBER FOUNDATION V5</small><h2 id="designTitle">Compare designs</h2>
<p>Changes last until you reload. Your career stays in place. Preview saves use their own <code>federalis.compare09</code> browser namespace.</p>
<div class="choices"><button type="button" value="dusk">Suggested dark</button><button type="button" value="original">All original</button></div>
${Preview.fields.map((f, i) => `<label>${labels[i]}<select name="${f}"><option value="original">Original</option>${options[i].map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select></label>`).join("")}
<div class="prev-import"><button type="button" id="prev-import-btn">Import previous preview save…</button><div id="prev-import-list" hidden></div></div>
<div class="lanes"><small>SHARED CHAMBER LANES</small><p id="lanes-note"></p></div>
<p>Opening applies to the main menu and new careers. Executive choices stay in sync with Settings. Election night applies when an election is called. The Chamber layer applies the scoped foundation tokens and components. Alt+G reopens this panel.</p>
<footer><button value="cancel" type="button">Cancel</button><button value="apply">Apply designs</button></footer></form>`;
  document.body.append(dialog);
  const form = dialog.querySelector("form");
  function fill(values) { Preview.fields.forEach((k, i) => { form.elements[k].value = values[i]; if (form.elements[k].value !== values[i]) form.elements[k].value = "original"; }); }
  function laneNote() {
    const note = dialog.querySelector("#lanes-note");
    const L = Preview.lanes || {};
    const n = document.createElement("span");
    const parts = [];
    const add = (label, lane) => {
      if (!lane) return;
      const state = lane.status === "pending_handoff" ? "pending handoff"
        : lane.status === "integrated_in_preview" ? `integrated in this preview${lane.pr ? " (PR #" + lane.pr + ")" : ""}; owner choice not inferred`
        : String(lane.status || "ready");
      parts.push(`${label}: ${lane.owner || lane.id || "lane"} — ${state}.`);
    };
    add("Shared theme", L.theme); add("Scene art", L.art);
    n.textContent = parts.join(" ");
    note.replaceChildren(n);
  }
  Preview.open = () => { fill(Preview.fields.map(k => Preview[k])); dialog.querySelector("#prev-import-list").hidden = true; laneNote(); dialog.showModal(); };
  dialog.querySelectorAll(".choices button").forEach(b => b.onclick = () => fill(Preview.presets[b.value]));
  form.querySelector("[value=cancel]").onclick = () => dialog.close();
  form.onsubmit = e => {
    e.preventDefault();
    for (const k of Preview.fields) Preview[k] = form.elements[k].value;
    dialog.close(); render();
    if (!document.querySelector(".night[role=dialog]")) document.querySelector(".looks,.op-switch button:last-child,.baseline-look")?.focus({ preventScroll: true });
  };
  document.addEventListener("change", e => {
    if (e.target && e.target.id === "leg-layout") Preview.legislature = LG_VALUE[Number(e.target.value)] || "original";
  }, true);
  document.addEventListener("click", e => {
    if (e.target && e.target.closest && e.target.closest(".lgx-recovery button")) Preview.legislature = "original";
  }, true);
  const prevBtn = dialog.querySelector("#prev-import-btn"), prevList = dialog.querySelector("#prev-import-list");
  prevBtn.onclick = () => {
    const slots = Preview.previousSlots();
    prevList.replaceChildren(); prevList.hidden = false;
    const note = document.createElement("p"); note.className = "prev-import-note";
    if (!slots.length) {
      note.textContent = "No earlier preview saves were found in this browser. You can also use Load career → Import save file with a file exported from an earlier preview.";
      prevList.append(note); return;
    }
    note.textContent = "Stored in earlier preview namespaces (compare08, compare07, compare06 or compare05). Importing copies the save here and leaves the old copy intact.";
    prevList.append(note);
    for (const s of slots) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "prev-slot";
      b.textContent = `${s.label} · ${s.slot === "A" ? "Autosave" : "Slot " + s.slot} · ${s.nm}${s.off ? " · " + s.off : ""}${s.when ? " · " + s.when : ""}`;
      b.onclick = () => {
        if (!Preview.importPrevious(s.ns, s.slot)) { note.textContent = "That earlier preview save could not be read."; return; }
        dialog.close();
        if (typeof G !== "undefined" && G) { MN.on = 1; mnLoad(s.slot); } else mnLoad(s.slot, 1);
      };
      prevList.append(b);
    }
  };
  document.addEventListener("keydown", e => {
    if (dialog.open) { e.stopImmediatePropagation(); return; }
    if (e.altKey && e.code === "KeyG") { e.preventDefault(); e.stopImmediatePropagation(); Preview.open(); }
  }, true);
  let lastExec = null;
  const execWant = () => Preview.executive === "a" || Preview.executive === "b" ? Preview.executive : "";
  const themeWant = () => ["foundation", "chamber-a", "chamber-b"].includes(Preview.theme) ? Preview.theme : "";
  const viewChoices = () => (typeof Preview.views === "object" && Preview.views) ? Preview.views : {};
  const draw = render0;
  window.render0 = () => {
    Opening.select(Preview.opening);
    Object.assign(window, Opening.active() ? enhanced : base);
    if (typeof ST !== "undefined") {
      ST.lg = Preview.lgIndex(Preview.legislature);
      const cur = ST.exg === "a" || ST.exg === "b" ? ST.exg : "";
      // The footer switch and Settings call xgSet(), which changes ST.exg directly. Adopt that change before drawing.
      if (lastExec !== null && cur !== lastExec) Preview.executive = cur || "original";
      const want = execWant();
      ST.exg = want;
      if (want && ST.ex2) { ST.ex2 = 0; try { comparisonStorage.setItem("rpsSet", JSON.stringify(ST)); } catch (e) {} }
      lastExec = want;
    }
    window.__EL_FORCE_VARIANT__ = Preview.elections === "original" ? "base" : Preview.elections;
    window.__NIGHT_VARIANT__ = Preview.night === "original" ? "" : Preview.night;
    const theme = themeWant();
    // Chamber 01 (#287) is a complete shell treatment; suppress the older proto/proto-A/B shell classes while
    // chamber-a/chamber-b is active so proto.css !important card/surface rules do not override its byte-exact CSS.
    const shell = G && !MN.on && Preview.shell !== "original" && !["chamber-a", "chamber-b"].includes(theme) ? Preview.shell : "";
    for (const el of [document.documentElement, document.body]) {
      el.classList.toggle("proto", !!shell);
      for (const k of ["A", "B"]) el.classList.toggle("proto-" + k.toLowerCase(), shell === k);
    }
    // Chamber adapter boundary: restore any prior view mounts, apply the scoped theme before drawing, then mount
    // the registered views after the new screen DOM exists. Original removes every foundation attribute/class.
    Chamber.restoreViews(document);
    Chamber.applyTheme(theme);
    draw();
    Chamber.syncViews(viewChoices(), document);
    const legSelect = document.getElementById("leg-layout");
    if (legSelect && typeof ST !== "undefined") legSelect.value = String(ST.lg || 0);
    const title = document.querySelector(".mn-title .menu-section-title");
    if (title) title.insertAdjacentHTML("beforeend", '<button class="baseline-look" onclick="Preview.open()">Designs</button>');
  };
  // Keep keyboard focus visible after the shared modal focus path runs (restore calls dwFocus after render0):
  // on a tall Night result it focuses the first button with preventScroll, which can leave Continue off-screen.
  const baseRender = window.render;
  window.render = function () {
    baseRender();
    const nd = document.querySelector(".night[role=dialog]");
    if (nd && nd.contains(document.activeElement)) {
      const a = document.activeElement, r = a.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth)) {
        try { a.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch (e) {}
      }
    }
  };
})();
