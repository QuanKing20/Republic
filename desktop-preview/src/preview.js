"use strict";
// CHAMBER 18 — comparison V8 consolidated preview adapter.
// Each comparison build keeps its own save namespace (federalis.compare12.*) so normal careers and all earlier
// preview namespaces (compare11 V7, compare10 V6, compare09 V5, compare08 V4, compare07 V3, compare06 V2, compare05) are never overwritten.
// Earlier preview saves can be copied into this namespace only by an explicit user action (Designs -> Import previous preview save).
// TECH-SAVE: separate lab namespace even if requested on an unsupported origin.
const TECH_SAVE_REQUESTED = new URLSearchParams(location.search).get("techsave")==="1";
const TECH_SAVE_ALLOWED = TECH_SAVE_REQUESTED && location.protocol==="http:" && location.hostname==="127.0.0.1";
const TECH_SAVE_DB = "federalis-techruntime-ch106-v1";
// Keep an existing comparison profile in place without shadowing any of its slots.
function previewStoragePrefix(current){
  const prior = current.replace(/^federalis\./,"republic.");
  try {
    const has = prefix => ["A","1","2","3"].some(slot=>window.localStorage.getItem(prefix+"rps"+slot)!=null);
    return !has(current) && has(prior) ? prior : current;
  } catch { return current; }
}
const COMPARE_PREFIX = previewStoragePrefix(TECH_SAVE_REQUESTED ? "federalis.techruntime.ch106." : "federalis.compare12.");
const COMPARE_PREV_PREFIXES = ["federalis.compare11.", "federalis.compare10.", "federalis.compare09.", "federalis.compare08.", "federalis.compare07.", "federalis.compare06.", "federalis.compare05."].map(previewStoragePrefix);
const comparisonStorage = Object.freeze({
  getItem: k => window.localStorage.getItem(COMPARE_PREFIX + k),
  setItem: (k, v) => window.localStorage.setItem(COMPARE_PREFIX + k, v),
  removeItem: k => window.localStorage.removeItem(COMPARE_PREFIX + k)
});
const Preview = (() => {
  // Presets map onto the same fourteen fields, in Preview.fields order:
  // opening, shell, elections, press, legislature, executive, night, theme, people, courts, stories, laws, refine, national.
  // Previous V7 designs are preserved unchanged: national defaults to original in every preset.
  const presets = {
    dusk: ["C", "A", "C", "A", "A", "a", "A", "foundation", "A", "A", "A", "A", "on", "original"],
    ink: ["A", "A", "A", "A", "A", "a", "A", "foundation", "A", "A", "A", "A", "on", "original"],
    studio: ["B", "B", "B", "B", "B", "b", "B", "foundation", "B", "B", "B", "B", "on", "original"],
    original: ["original", "original", "original", "original", "original", "original", "original", "original", "original", "original", "original", "original", "on", "original"]
  };
  const fields = ["opening", "shell", "elections", "press", "legislature", "executive", "night", "theme", "people", "courts", "stories", "laws", "refine", "national"];
  const valid = {
    opening: ["original", "A", "B", "C"], shell: ["original", "A", "B", "proto-a", "proto-b"], elections: ["original", "A", "B", "C", "D", "E"],
    press: ["original", "A", "B", "C", "D"], legislature: ["original", "M1", "M2", "A", "B"], executive: ["original", "a", "b"],
    night: ["original", "A", "B"], theme: ["original", "foundation", "chamber-a", "chamber-b"],
    people: ["original", "A", "B"], courts: ["original", "A", "B"], stories: ["original", "A", "B"], laws: ["original", "A", "B"],
    refine: ["on", "classic"], national: ["original", "A", "B"]
  };
  const lgIndex = v => ({ original: 0, M1: 1, M2: 2, A: 3, B: 4 })[v] ?? 0;
  const execValue = v => {
    if (v == null) return null;
    const s = String(v).toLowerCase();
    return s === "original" ? "original" : (s === "a" || s === "b" ? s : null);
  };
  const nightValue = v => {
    if (v == null) return null;
    const s = String(v).trim();
    if (!s) return null;
    const low = s.toLowerCase();
    if (low === "original" || low === "base" || low === "default") return "original";
    const up = low.toUpperCase();
    return up === "A" || up === "B" ? up : null;
  };
  const themeValue = v => {
    if (v == null) return null;
    const s = String(v).trim().toLowerCase();
    if (!s) return null;
    if (s === "original" || s === "base" || s === "off" || s === "default") return "original";
    if (s === "foundation" || s === "chamber" || s === "ch") return "foundation";
    if (s === "chamber-a" || s === "chamber-01-a" || s === "chamber01-a" || s === "a") return "chamber-a";
    if (s === "chamber-b" || s === "chamber-01-b" || s === "chamber01-b" || s === "b") return "chamber-b";
    return null;
  };
  const laneValue = v => {
    if (v == null) return null;
    const s = String(v).trim();
    if (!s) return null;
    const low = s.toLowerCase();
    if (low === "original" || low === "base" || low === "off" || low === "default" || low === "none") return "original";
    const up = low.toUpperCase();
    return up === "A" || up === "B" ? up : null;
  };
  const refineValue = v => {
    if (v == null) return null;
    const s = String(v).trim().toLowerCase();
    if (!s) return null;
    if (s === "classic" || s === "off" || s === "0" || s === "false" || s === "original") return "classic";
    if (s === "on" || s === "1" || s === "true" || s === "refined") return "on";
    return null;
  };
  const query = (() => { try { return typeof location !== "undefined" && location.search ? new URLSearchParams(location.search) : new URLSearchParams(""); } catch (e) { return new URLSearchParams(""); } })();
  const look = presets[query.get("look")] ? query.get("look") : "dusk";
  const values = presets[look].slice();
  const overrides = {
    opening: query.get("opening"), shell: query.get("shell"), elections: query.get("elections") || query.get("el"),
    press: query.get("press"), legislature: query.get("leg") || query.get("legislature"),
    executive: execValue(query.get("executive") || query.get("ex") || query.get("exg")),
    night: nightValue(query.get("night") || query.get("ng")),
    theme: themeValue(query.get("theme") || query.get("chamber")),
    people: laneValue(query.get("people")), courts: laneValue(query.get("courts")),
    stories: laneValue(query.get("stories")), laws: laneValue(query.get("laws")),
    refine: refineValue(query.get("refine")),
    national: laneValue((({0:"original",1:"A",2:"B"})[query.get("nat")]) || query.get("national") || query.get("nat"))
  };
  fields.forEach((f, i) => { if (overrides[f] && valid[f].includes(overrides[f])) values[i] = overrides[f]; });
  const previousNamespaces = [
    [COMPARE_PREV_PREFIXES[0], "V7 preview (compare11)"],
    [COMPARE_PREV_PREFIXES[1], "V6 preview (compare10)"],
    [COMPARE_PREV_PREFIXES[2], "V5 preview (compare09)"],
    [COMPARE_PREV_PREFIXES[3], "V4 preview (compare08)"],
    [COMPARE_PREV_PREFIXES[4], "V3 preview (compare07)"],
    [COMPARE_PREV_PREFIXES[5], "V2 preview (compare06)"],
    [COMPARE_PREV_PREFIXES[6], "Earlier preview (compare05)"]
  ];
  function previousSlots() {
    if(TECH_SAVE_REQUESTED)return []; // Explicit export/import only.
    const slots = [];
    for (const [prefix, label] of previousNamespaces) {
      for (const k of ["A", "1", "2", "3"]) {
        let raw = null;
        try { raw = window.localStorage.getItem(prefix + "rps" + k); } catch (e) { raw = null; }
        if (raw == null) continue;
        let meta = null;
        try { meta = JSON.parse(window.localStorage.getItem(prefix + "rpm" + k) || "null"); } catch (e) { meta = null; }
        slots.push({
          ns: prefix, label, slot: k, nm: meta && meta.nm ? String(meta.nm) : "Saved career",
          off: meta && meta.off ? String(meta.off) : "", when: meta && meta.when ? String(meta.when) : "",
          ts: meta && Number(meta.ts) || 0
        });
      }
    }
    return slots;
  }
  function importPrevious(ns, k) {
    if(TECH_SAVE_REQUESTED)return {ok:false,reason:"invalid"};
    if (!COMPARE_PREV_PREFIXES.includes(ns) || !["A","1","2","3"].includes(String(k))) return {ok:false,reason:"invalid"};
    try {
      const raw = window.localStorage.getItem(ns + "rps" + k);
      if (raw == null) return {ok:false,reason:"missing"};
      const text = unpackText(raw);
      let x = null;
      try { x = text == null ? null : parseSave(text); } catch(e) { return {ok:false,reason:"invalid"}; }
      if (!x || !Number.isSafeInteger(x.v) || x.v < 1 || x.v > SAVE_VER || !x.G || !x.G.S || !x.G.S[x.G.home] || !Array.isArray(x.G.leg) || !x.G.n || (x.v === SAVE_VER && (!saveOk(x.G) || !Number.isFinite(x.R)))) return {ok:false,reason:"invalid"};
      // Never write autosave, overwrite the current archive or automatically load.
      // Copy a single payload; slotMeta derives metadata from it without a second write.
      const slots = ["1","2","3"];
      for (const dest of slots) if (comparisonStorage.getItem("rps"+dest) === raw) return {ok:true,slot:dest,already:true};
      const dest = [String(k),...slots].find(s=>slots.includes(s) && comparisonStorage.getItem("rps"+s) === null && comparisonStorage.getItem("rpm"+s) === null);
      if (!dest) return {ok:false,reason:"full"};
      comparisonStorage.setItem("rps"+dest,raw);
      return {ok:true,slot:dest,already:false};
    } catch(e) { return {ok:false,reason:"failed"}; }
  }
  const lanes = (() => {
    try {
      if (typeof CHAMBER_LANES !== "undefined" && CHAMBER_LANES) return CHAMBER_LANES;
      if (typeof window !== "undefined" && window.CHAMBER_LANES) return window.CHAMBER_LANES;
    } catch (e) {}
    return {
      schema: "federalis.chamber-lanes/2",
      shell: { id: "shared-shell", label: "Interface shell", owner: "Claude (Chamber 08/11)", prs: [294, 297], status: "integrated_in_preview" },
      theme: { id: "shared-theme", label: "Shared theme", owner: "Claude (Chamber 01)", pr: 287, status: "integrated_in_preview" },
      art: { id: "scene-art", label: "Scene art", owner: "Freebuff 2 (Chamber 02)", pr: 289, status: "integrated_in_preview" },
      peopleCourts: { id: "people-courts", label: "People and Courts", owner: "Claude (Chamber 04)", pr: 288, status: "integrated_in_preview" },
      storiesLaws: { id: "stories-laws", label: "Stories, laws and drafting", owner: "Claude (Chamber 05)", head: "b488f1a9bb71e36896d1a9832631f3ab3c63ddbf", status: "integrated_in_preview" },
      institutional: { id: "institutional-refinement", label: "Institutional refinement", owner: "Freebuff 2 (Chamber 06)", pr: 291, status: "integrated_in_preview" },
      national: { id: "national-screens", label: "National screens", owner: "Claude (Chamber 16/19)", pr: 306, head: "b0e8203a6519f23cc7668857ae49bd101a2be53a", status: "integrated_in_preview" }
    };
  })();
  return {
    fields, presets, lgIndex, previousSlots, importPrevious, lanes, namespace: COMPARE_PREFIX,
    ...Object.fromEntries(fields.map((k, i) => [k, values[i]]))
  };
})();
