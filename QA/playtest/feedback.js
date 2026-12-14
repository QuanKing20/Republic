// REPUBLIC internal playtest — feedback page.
// Reads model.js, builds every control, keeps a local draft, writes one JSON
// file. It makes no request and reads nothing from the browser.
(function () {
  "use strict";
  const M = window.REPUBLIC_PLAYTEST;
  const DRAFT_KEY = "republic.playtest.draft/1";
  const $ = (id) => document.getElementById(id);
  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  const state = { consent: false, includeNotes: false, session: {}, answers: {}, biggest: { area: "", severity: "", note: "" }, notes: {} };

  // ---- build ------------------------------------------------------------
  const facts = $("facts");
  M.SESSION.forEach((f) => {
    const label = make("label", null, f.label);
    const sel = make("select");
    sel.id = "fact-" + f.id;
    sel.dataset.fact = f.id;
    const first = make("option", null, "choose");
    first.value = "";
    sel.appendChild(first);
    f.options.forEach((o) => {
      const opt = make("option", null, o);
      opt.value = o;
      sel.appendChild(opt);
    });
    sel.addEventListener("change", () => {
      state.session[f.id] = sel.value;
      update();
    });
    label.appendChild(sel);
    facts.appendChild(label);
  });

  const areasRoot = $("areas");
  M.SECTIONS.forEach((s) => {
    const sec = make("section", "area");
    sec.id = "area-" + s.id;
    const h = make("h2", null, s.name);
    const lead = make("p", "lead", s.lead);
    sec.appendChild(h);
    sec.appendChild(lead);
    s.statements.forEach((st) => {
      const row = make("div", "q");
      const text = make("div", "text");
      text.appendChild(make("span", "id", st.id));
      const t = make("span", null, st.text);
      t.id = "q-" + st.id;
      text.appendChild(t);
      row.appendChild(text);

      const scale = make("div", "scale");
      scale.setAttribute("role", "group");
      scale.setAttribute("aria-labelledby", "q-" + st.id);
      M.SCALE.concat([M.NOT_SEEN]).forEach((opt) => {
        const b = make("button", opt.v === 0 ? "none" : null, opt.v === 0 ? "—" : String(opt.v));
        b.type = "button";
        b.dataset.q = st.id;
        b.dataset.v = String(opt.v);
        b.setAttribute("aria-pressed", "false");
        b.setAttribute("aria-label", st.id + ": " + opt.t);
        b.title = opt.t;
        b.addEventListener("click", () => {
          state.answers[st.id] = opt.v;
          scale.querySelectorAll("button").forEach((other) => other.setAttribute("aria-pressed", String(other === b)));
          update();
        });
        scale.appendChild(b);
      });
      row.appendChild(scale);
      sec.appendChild(row);
    });
    areasRoot.appendChild(sec);
  });

  const bigArea = $("bigArea");
  const bigSeverity = $("bigSeverity");
  M.SECTIONS.forEach((s) => {
    const o = make("option", null, s.name);
    o.value = s.id;
    bigArea.appendChild(o);
  });
  M.SEVERITY.forEach((s) => {
    const o = make("option", null, s.t);
    o.value = s.id;
    bigSeverity.appendChild(o);
  });
  bigArea.addEventListener("change", () => { state.biggest.area = bigArea.value; update(); });
  bigSeverity.addEventListener("change", () => { state.biggest.severity = bigSeverity.value; update(); });
  $("bigNote").addEventListener("input", (e) => { state.biggest.note = e.target.value.slice(0, 300); update(); });

  const notesRoot = $("notes");
  M.SECTIONS.forEach((s) => {
    const wrap = make("div");
    wrap.style.marginBottom = "10px";
    const label = make("label", "dim", s.name);
    label.style.display = "block";
    label.style.marginBottom = "4px";
    const ta = make("textarea");
    ta.id = "note-" + s.id;
    ta.maxLength = M.FEEDBACK_SCHEMA.noteMax;
    ta.placeholder = "What did you expect, and what happened?";
    ta.addEventListener("input", () => { state.notes[s.id] = ta.value; update(); });
    wrap.appendChild(label);
    wrap.appendChild(ta);
    notesRoot.appendChild(wrap);
  });

  $("consent").addEventListener("change", (e) => { state.consent = e.target.checked; update(); });
  $("includeNotes").addEventListener("change", (e) => { state.includeNotes = e.target.checked; update(); });

  $("markUnseen").addEventListener("click", () => {
    M.SECTIONS.forEach((s) => s.statements.forEach((st) => {
      if (state.answers[st.id] == null) {
        state.answers[st.id] = 0;
        document.querySelectorAll('button[data-q="' + st.id + '"][data-v="0"]').forEach((b) => b.setAttribute("aria-pressed", "true"));
      }
    }));
    update();
  });

  $("clear").addEventListener("click", () => {
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
    location.reload();
  });

  // ---- export -----------------------------------------------------------
  function buildExport() {
    const areas = {};
    M.SECTIONS.forEach((s) => {
      areas[s.id] = s.statements.map((st) => ({ id: st.id, v: state.answers[st.id] }));
    });
    const notes = {};
    let anyNote = false;
    M.SECTIONS.forEach((s) => {
      const n = (state.notes[s.id] || "").trim();
      notes[s.id] = n || null;
      if (n) anyNote = true;
    });
    const doc = {
      schema: M.FEEDBACK_SCHEMA.schema,
      at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
      consent: state.consent === true,
      session: {},
      areas: areas,
      biggest: {
        area: state.biggest.area || null,
        severity: state.biggest.severity || null,
        note: state.includeNotes && state.biggest.note.trim() ? state.biggest.note.trim() : null
      },
      notes: state.includeNotes && anyNote ? notes : null
    };
    M.SESSION.forEach((f) => { doc.session[f.id] = state.session[f.id] || null; });
    return doc;
  }

  function unanswered() {
    const out = [];
    M.SECTIONS.forEach((s) => s.statements.forEach((st) => { if (state.answers[st.id] == null) out.push(st.id); }));
    return out;
  }

  function stamp() {
    return new Date().toISOString().slice(0, 19).replace(/[:T]/g, "").replace(/-/g, "");
  }

  function download(name, text) {
    const blob = new Blob([text], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }

  $("preview").addEventListener("click", () => {
    const out = $("out");
    out.hidden = false;
    out.textContent = JSON.stringify(buildExport(), null, 1);
  });

  $("export").addEventListener("click", () => {
    download("republic-feedback-" + stamp() + ".json", JSON.stringify(buildExport(), null, 1) + "\n");
    const s = $("status");
    s.textContent = "The file was saved by your browser. Send it back the way the guide says. No data left this page.";
    s.className = "status ok";
  });

  $("saveDraft").addEventListener("click", () => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({
        state: state, at: new Date().toISOString()
      }));
      const s = $("status");
      s.textContent = "Draft saved in this browser only.";
      s.className = "status ok";
    } catch (e) {
      const s = $("status");
      s.textContent = "This browser will not keep a draft. Export the file when you are done.";
      s.className = "status warn";
    }
  });

  // ---- restore + gate ---------------------------------------------------
  function restore() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); } catch (e) { saved = null; }
    if (!saved || !saved.state) return;
    const s = saved.state;
    state.consent = s.consent === true;
    state.includeNotes = s.includeNotes === true;
    state.session = s.session || {};
    state.answers = s.answers || {};
    state.biggest = s.biggest || state.biggest;
    state.notes = s.notes || {};
    $("consent").checked = state.consent;
    $("includeNotes").checked = state.includeNotes;
    M.SESSION.forEach((f) => { const el = $("fact-" + f.id); if (el && state.session[f.id]) el.value = state.session[f.id]; });
    $("bigArea").value = state.biggest.area || "";
    $("bigSeverity").value = state.biggest.severity || "";
    $("bigNote").value = state.biggest.note || "";
    M.SECTIONS.forEach((s2) => {
      s2.statements.forEach((st) => {
        const v = state.answers[st.id];
        if (v == null) return;
        document.querySelectorAll('button[data-q="' + st.id + '"][data-v="' + v + '"]').forEach((b) => b.setAttribute("aria-pressed", "true"));
      });
      const ta = $("note-" + s2.id);
      if (ta) ta.value = state.notes[s2.id] || "";
    });
  }

  // Every change is kept in this browser, so the sentence in the guide holds:
  // the answers stay until the tester exports or clears them.
  function persistDraft() {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ state: state, at: new Date().toISOString() })); } catch (e) {}
  }

  function update() {
    persistDraft();
    const left = unanswered();
    const s = $("status");
    s.textContent = (18 - left.length) + " of 18 statements answered" + (left.length ? " — still open: " + left.join(", ") : ".");
    s.className = "status " + (left.length ? "warn" : "ok");
    const gated = !state.consent;
    $("export").disabled = gated || left.length > 0;
    $("gate").textContent = gated
      ? "Export is locked until you agree to the consent statement."
      : (left.length
        ? "Still open: " + left.length + " statements. Mark them, or press the button above."
        : "Ready. The file holds your scores" + (state.includeNotes ? " and your notes." : " only."));
  }

  restore();
  update();
})();
