"use strict";
(() => {
  const base = Preview.base, keys = Object.keys(base), enhanced = Object.fromEntries(keys.map(k => [k, window[k]]));
  const LG = { original: 0, M1: 1, M2: 2, A: 3, B: 4 };
  const LG_VALUE = ["original", "M1", "M2", "A", "B"];
  const dialog = document.createElement("dialog");
  dialog.id = "designs"; dialog.setAttribute("aria-labelledby", "designTitle");
  const labels = ["Opening", "Navigation", "Elections", "Press", "Legislature", "Executive", "Election night", "Chamber layer", "People", "Courts", "Stories", "Laws & Draft", "Refinement", "National screens"];
  const options = [
    [["A", "Civic"], ["B", "Gazette"], ["C", "Chamber"]],
    [["A", "A · Ledger (shared shell)"], ["B", "B · Dispatch (shared shell)"], ["proto-a", "Earlier A · Slate prototype"], ["proto-b", "Earlier B · Top navigation"]],
    [["A", "A"], ["B", "B"], ["C", "C"], ["D", "D · Chamber Console"], ["E", "E · Chamber Folio"]],
    [["A", "Print"], ["B", "Broadcast"], ["C", "C · Chamber Gallery"], ["D", "D · Chamber Folio"]],
    [["M1", "M1 · Division Floor"], ["M2", "M2 · Order Paper"], ["A", "A · Institutional Chamber"], ["B", "B · Floor Operations"]],
    [["a", "A · Briefing"], ["b", "B · Cabinet room"]],
    [["A", "A · Broadcast"], ["B", "B · Dossier"]],
    [["foundation", "Foundation · tokens and materials"], ["chamber-a", "Chamber 01 · A · Institutional"], ["chamber-b", "Chamber 01 · B · Command desk"]],
    [["A", "A · Portrait gallery"], ["B", "B · Influence roll"]],
    [["A", "A · The bench"], ["B", "B · Docket first"]],
    [["A", "A · Case file"], ["B", "B · Front page"]],
    [["A", "A · Statute book"], ["B", "B · Review desk"]],
    [["on", "On · Institutional refinement"], ["classic", "Classic A/B"]],
    [["A", "A · Atlas, ledger, pipeline, timeline"], ["B", "B · As A, with an equal-area tile map"]]
  ];
  dialog.innerHTML = `<form method="dialog">
<small>REPUBLIC &nbsp; / &nbsp; CHAMBER CONSOLIDATED V8</small><h2 id="designTitle">Compare designs</h2>
<p>Changes last until you reload. Your career stays in place. Preview saves use their own <code>republic.compare12</code> browser namespace.</p>
<div class="choices"><button type="button" value="dusk">Suggested dark</button><button type="button" value="original">All original</button></div>
${Preview.fields.map((f, i) => `<label>${labels[i]}<select name="${f}">${f === "refine" ? "" : '<option value="original">Original</option>'}${options[i].map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select></label>`).join("")}
<div class="prev-import"><button type="button" id="prev-import-btn">Import previous preview save…</button><div id="prev-import-list" hidden></div></div>
<div class="lanes"><small>SHARED CHAMBER LANES</small><p id="lanes-note"></p></div>
<p>Opening applies to the main menu and new careers. Navigation selects the shared interface shell (A Ledger, B Dispatch) or keeps an earlier prototype (Slate, Top navigation); its state stays in sync with the Settings Interface shell control. Executive choices stay in sync with Settings. Election night applies when an election is called. The Chamber layer applies the scoped foundation tokens and components. People, Courts, Stories and Laws apply their treatments in every chamber theme; Refinement switches the A/B Legislature and Executive screens between the institutional refinement and the released classic versions. National screens redraw State (Nation), Economy, Energy, Justice and History and stay in sync with the Settings National screens control. Alt+G reopens this panel.</p>
<footer><button value="cancel" type="button">Cancel</button><button value="apply">Apply designs</button></footer></form>`;
  document.body.append(dialog);
  const form = dialog.querySelector("form");
  function fill(values) { Preview.fields.forEach((k, i) => { form.elements[k].value = values[i]; if (form.elements[k].value !== values[i]) form.elements[k].value = k === "refine" ? "classic" : "original"; }); }
  function laneNote() {
    const note = dialog.querySelector("#lanes-note");
    const L = Preview.lanes || {};
    const n = document.createElement("span");
    const parts = [];
    const order = ["shell", "theme", "art", "peopleCourts", "storiesLaws", "institutional", "national"];
    const keys = order.filter(k => L[k]);
    for (const k of Object.keys(L)) if (!keys.includes(k) && L[k] && typeof L[k] === "object" && L[k].status) keys.push(k);
    for (const k of keys) {
      const lane = L[k];
      let state;
      if (lane.status === "pending_handoff") state = "pending handoff";
      else if (lane.status === "integrated_in_preview") {
        const ref = lane.prs && lane.prs.length ? "PRs #" + lane.prs.join(" + #") : lane.pr ? "PR #" + lane.pr : "commit " + String(lane.head || lane.commit || "").slice(0, 8);
        state = `integrated in this preview (${ref}); owner choice not inferred`;
      } else state = String(lane.status || "ready");
      const label = lane.label || (k === "theme" ? "Shared theme" : k === "art" ? "Scene art" : k);
      parts.push(`${label}: ${lane.owner || lane.id || "lane"} — ${state}.`);
    }
    n.textContent = parts.join(" ");
    note.replaceChildren(n);
  }
  Preview.open = () => { fill(Preview.fields.map(k => Preview[k])); dialog.querySelector("#prev-import-list").hidden = true; laneNote(); dialog.showModal(); };
  dialog.querySelectorAll(".choices button").forEach(b => b.onclick = () => fill(Preview.presets[b.value]));
  form.querySelector("[value=cancel]").onclick = () => dialog.close();
  form.onsubmit = e => {
    e.preventDefault();
    for (const k of Preview.fields) Preview[k] = form.elements[k].value;
    if (!["on", "classic"].includes(Preview.refine)) Preview.refine = "on";
    dialog.close(); render();
    if (!document.querySelector(".night[role=dialog]")) document.querySelector(".looks,.op-switch button:last-child,.baseline-look")?.focus({ preventScroll: true });
  };
  document.addEventListener("change", e => {
    if (e.target && e.target.id === "leg-layout") Preview.legislature = LG_VALUE[Number(e.target.value)] || "original";
  }, true);
  document.addEventListener("click", e => {
    if (e.target && e.target.closest && e.target.closest(".lgx-recovery button")) Preview.legislature = "original";
    // Dispatch shell (#297): a pointer click on a rail destination leaves focus inside the rail, and :focus-within
    // would keep the 218px overlay open over the page after the pointer leaves. Blur pointer-activated rail buttons
    // after their click handler runs; keyboard activation keeps focus so the rail still opens for keyboard users.
    const rb = e.detail > 0 && e.target && e.target.closest ? e.target.closest(".rail .nv") : null;
    if (rb) setTimeout(() => { try { const a = document.activeElement; if (a && a.closest && a.closest(".rail .nv")) a.blur(); } catch (err) {} }, 0);
  }, true);
  const prevBtn = dialog.querySelector("#prev-import-btn"), prevList = dialog.querySelector("#prev-import-list");
  prevBtn.onclick = () => {
    const slots = Preview.previousSlots();
    prevList.replaceChildren(); prevList.hidden = false;
    const note = document.createElement("p"); note.className = "prev-import-note"; note.setAttribute("role","status");
    if (!slots.length) {
      note.textContent = "No earlier preview saves were found in this browser. You can also use Load career → Import save file with a file exported from an earlier preview.";
      prevList.append(note); return;
    }
    note.textContent = "Stored in earlier preview namespaces (compare11, compare10, compare09, compare08, compare07, compare06 or compare05). Importing copies a career into an empty manual slot without replacing the autosave. Your current career and older save stay intact. Loading is a separate action.";
    prevList.append(note);
    for (const s of slots) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "prev-slot";
      b.textContent = `${s.label} · ${s.slot === "A" ? "Autosave" : "Slot " + s.slot} · ${s.nm}${s.off ? " · " + s.off : ""}${s.when ? " · " + s.when : ""}`;
      b.onclick = () => {
        const result = Preview.importPrevious(s.ns, s.slot);
        if (!result.ok) {
          note.textContent = result.reason === "full" ? "No empty manual save slot. Nothing was overwritten. Open the earlier preview to export that career to a file, then use Import save file in the career archive." : result.reason === "invalid" ? "That earlier save is damaged or unsupported. Nothing was changed." : "The earlier save could not be copied. Existing saves are untouched.";
          return;
        }
        note.textContent = (result.already ? "Already copied into Slot " : "Copied into Slot ") + result.slot + ". Your current career and all existing saves are unchanged. Open the archive to load it.";
        b.disabled = true;
        if (!prevList.querySelector(".prev-open-archive")) {
          const open = document.createElement("button"); open.type = "button"; open.className = "prev-open-archive"; open.textContent = "Open career archive";
          open.onclick = () => { dialog.close(); mnGo("load"); };
          prevList.append(open);
        }
      };
      prevList.append(b);
    }
  };
  document.addEventListener("keydown", e => {
    if (dialog.open) { e.stopImmediatePropagation(); return; }
    if (e.altKey && e.code === "KeyG") { e.preventDefault(); e.stopImmediatePropagation(); Preview.open(); }
  }, true);
  let lastExec = null;
  let lastShell = null;
  let lastNat = null;
  const execWant = () => Preview.executive === "a" || Preview.executive === "b" ? Preview.executive : "";
  const shellWant = () => Preview.shell === "A" ? 1 : Preview.shell === "B" ? 2 : 0;
  const shellValue = n => n === 2 ? "B" : n === 1 ? "A" : "original";
  const natWant = () => Preview.national === "A" ? 1 : Preview.national === "B" ? 2 : 0;
  const natValue = n => n === 2 ? "B" : n === 1 ? "A" : "original";
  const themeWant = () => ["foundation", "chamber-a", "chamber-b"].includes(Preview.theme) ? Preview.theme : "";
  const viewChoices = () => (typeof Preview.views === "object" && Preview.views) ? Preview.views : {};
  // V6 unified lane controls: body attributes apply the People/Courts/Stories/Laws treatments under every theme.
  // Original removes the attribute completely; nothing is written to game state, saves or the seeded stream.
  function applyLaneAttributes() {
    const b = document.body;
    if (!b) return;
    const set = (attr, value) => {
      if (value === "A" || value === "B") b.setAttribute(attr, value.toLowerCase());
      else b.removeAttribute(attr);
    };
    set("data-pp", Preview.people);
    set("data-pc", Preview.courts);
    set("data-ss", Preview.stories);
    set("data-sl", Preview.laws);
  }
  window.__CIR_REFINE__ = Preview.refine !== "classic";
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
      // Shared interface shell (#294/#297): Settings calls stSet("shell", ...). Adopt a Settings change into Designs
      // before drawing; a Designs change writes through stSet so the Settings row and shellAttrs() stay unified.
      const curShell = Number(ST.shell) === 2 ? 2 : Number(ST.shell) === 1 ? 1 : 0;
      const shellFromDesigns = shellWant();
      if (lastShell !== null && curShell !== lastShell && shellFromDesigns === lastShell) Preview.shell = shellValue(curShell);
      const wantedShell = shellWant();
      if (curShell !== wantedShell) { try { stSet("shell", wantedShell, 1); } catch (e) { ST.shell = wantedShell; } }
      lastShell = wantedShell;
      // CH19 National screens: Settings calls stSet("nat", ...). Adopt a Settings change into Designs before drawing;
      // a Designs change writes through stSet so Settings #nat-view and the national screens stay unified.
      const curNat = Number(ST.nat) === 2 ? 2 : Number(ST.nat) === 1 ? 1 : 0;
      const natFromDesigns = natWant();
      if (lastNat !== null && curNat !== lastNat && natFromDesigns === lastNat) Preview.national = natValue(curNat);
      const wantedNat = natWant();
      if (curNat !== wantedNat) { try { stSet("nat", wantedNat, 1); } catch (e) { ST.nat = wantedNat; } }
      lastNat = wantedNat;
    }
    window.__CIR_REFINE__ = Preview.refine !== "classic";
    applyLaneAttributes();
    window.__EL_FORCE_VARIANT__ = Preview.elections === "original" ? "base" : Preview.elections;
    window.__NIGHT_VARIANT__ = Preview.night === "original" ? "" : Preview.night;
    const theme = themeWant();
    // Chamber 01 (#287) is a complete shell treatment; suppress the older proto/proto-A/B shell classes while
    // chamber-a/chamber-b is active so proto.css !important card/surface rules do not override its byte-exact CSS.
    // Navigation A/B are the shared #294/#297 interface shells (body[data-shell] set by shellAttrs); proto-a/proto-b
    // preserve the earlier V5/V6 slate and top-navigation prototypes as explicit options.
    const legacyShell = ["proto-a", "proto-b"].includes(Preview.shell);
    const shell = G && !MN.on && legacyShell && !["chamber-a", "chamber-b"].includes(theme) ? (Preview.shell === "proto-a" ? "A" : "B") : "";
    for (const el of [document.documentElement, document.body]) {
      el.classList.toggle("proto", !!shell);
      for (const k of ["A", "B"]) el.classList.toggle("proto-" + k.toLowerCase(), shell === k);
    }
    // Chamber adapter boundary: restore any prior view mounts, apply the scoped theme before drawing, then mount
    // the registered views after the new screen DOM exists. Original removes every foundation attribute/class.
    Chamber.restoreViews(document);
    Chamber.applyTheme(theme);
    draw();
    // Accessibility (WCAG 2.5.3): under the People lane treatments the card's full visible text (name, role,
    // background, relationship) is its name; a shorter aria-label would override and mismatch the visible label.
    if (document.body.hasAttribute("data-pp")) {
      for (const card of document.querySelectorAll('main.view[data-screen="People"] .person-card[aria-label]')) card.removeAttribute("aria-label");
    }
    // Accessibility (WCAG 2.5.3): the Legislature A project-vote button's visible text is "Project vote";
    // include it in the accessible name instead of replacing it with the longer description.
    for (const btn of document.querySelectorAll('main.view[data-screen="Legislature"] button[aria-label^="Color the seating plan by likely vote on "]')) {
      const label = btn.getAttribute("aria-label");
      if (!label.startsWith("Project vote:")) btn.setAttribute("aria-label", "Project vote: " + label.charAt(0).toLowerCase() + label.slice(1));
    }
    Chamber.syncViews(viewChoices(), document);
    // Accessibility (WCAG 2.5.3) for the Dispatch shell pin: keep its visible label ("Keep menu open" /
    // "Collapse menu") inside the accessible name; the longer explanation stays on the tooltip.
    for (const pin of document.querySelectorAll(".rail-pin")) {
      const label = (pin.querySelector("span") ? pin.querySelector("span").textContent : pin.textContent || "").trim();
      if (label) { const old = pin.getAttribute("aria-label"); if (old && old !== label) pin.setAttribute("data-t", old); pin.setAttribute("aria-label", label); }
    }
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
