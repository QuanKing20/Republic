// REPUBLIC — owner artwork review.
// Seven rows from model.js: the before capture, the after capture, the after
// capture at high density, the measured numbers and one verdict per picture.
// No request, no measurement, no upload.
(function () {
  "use strict";
  const M = window.REPUBLIC_PLAYTEST;
  const DRAFT_KEY = "republic.playtest.art-review/1";
  const $ = (id) => document.getElementById(id);
  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  const state = { consent: false, verdicts: {} };

  function figure(src, caption) {
    const f = make("figure");
    if (!src) {
      const m = make("div", "missing", "no capture at this size");
      f.appendChild(m);
    } else {
      const img = make("img");
      img.src = src;
      img.alt = caption;
      // Eager: a reviewer must not see an empty frame because the picture was
      // below the fold. Seven rows of small pictures, about 3 MB in total.
      img.decoding = "async";
      img.addEventListener("error", () => {
        const m = make("div", "missing", "missing: " + src);
        img.replaceWith(m);
      });
      f.appendChild(img);
    }
    f.appendChild(make("figcaption", null, caption));
    return f;
  }

  function num(v) { return v == null ? "—" : String(v); }

  const rows = $("rows");
  M.CAPTURES.forEach((c) => {
    const panel = make("div", "panel");
    const head = make("div", "bar");
    const h = make("h2", null, c.name);
    h.style.margin = "0";
    head.appendChild(h);
    head.appendChild(make("span", "dim", c.focus + " · " + (c.scene || "") + (c.asset ? " · " + c.asset.replace("assets/", "") : "")));
    panel.appendChild(head);

    const shot = make("div", "shot");
    shot.appendChild(figure(c.before, "Before"));
    shot.appendChild(figure(c.after, "Now"));
    shot.appendChild(figure(c.after2x, "Now at 2× density"));
    panel.appendChild(shot);

    if (c.numbers) {
      const n = c.numbers;
      const table = make("table");
      const thead = make("thead");
      const hr = make("tr");
      ["", "Before", "Now"].forEach((t) => hr.appendChild(make("th", null, t)));
      thead.appendChild(hr);
      table.appendChild(thead);
      const body = make("tbody");
      [
        ["Scale of the picture", n.beforeScale.toFixed(3), n.afterScale.toFixed(3)],
        ["Share of the picture shown", n.beforeShown.toFixed(3), n.afterShown.toFixed(3)],
        ["Heading contrast", "—", n.contrast.toFixed(2) + ":1"],
        ["Rendered sharpness", "—", n.sharpness.toFixed(2)]
      ].forEach((r) => {
        const tr = make("tr");
        tr.appendChild(make("td", null, r[0]));
        tr.appendChild(make("td", null, r[1]));
        tr.appendChild(make("td", null, r[2]));
        body.appendChild(tr);
      });
      table.appendChild(body);
      panel.appendChild(table);
    }

    const actions = make("div", "row-actions");
    M.VERDICTS.forEach((v) => {
      const b = make("button", null, v.t);
      b.type = "button";
      b.dataset.screen = c.screen;
      b.dataset.verdict = v.id;
      b.setAttribute("aria-pressed", "false");
      b.setAttribute("aria-label", c.name + ": " + v.t);
      b.addEventListener("click", () => {
        state.verdicts[c.screen] = { verdict: v.id, note: (state.verdicts[c.screen] || {}).note || "" };
        actions.querySelectorAll("button").forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
        update();
      });
      actions.appendChild(b);
    });
    panel.appendChild(actions);

    const note = make("textarea");
    note.placeholder = "Optional. What would you change?";
    note.maxLength = M.ART_SCHEMA.noteMax;
    note.style.marginTop = "8px";
    note.addEventListener("input", () => {
      const cur = state.verdicts[c.screen] || { verdict: null, note: "" };
      cur.note = note.value;
      state.verdicts[c.screen] = cur;
    });
    panel.appendChild(note);

    rows.appendChild(panel);
  });

  $("consent").addEventListener("change", (e) => { state.consent = e.target.checked; update(); });
  $("preview").addEventListener("click", () => {
    const out = $("out");
    out.hidden = false;
    out.textContent = JSON.stringify(buildExport(), null, 1);
  });
  $("clear").addEventListener("click", () => {
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
    location.reload();
  });
  $("export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(buildExport(), null, 1) + "\n"], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "republic-art-review-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  });

  function buildExport() {
    const list = [];
    M.CAPTURES.forEach((c) => {
      const v = state.verdicts[c.screen];
      if (!v || !v.verdict) return;
      list.push({
        screen: c.screen,
        scene: c.scene || null,
        asset: c.asset || null,
        verdict: v.verdict,
        note: (v.note || "").trim() ? v.note.trim() : null
      });
    });
    return {
      schema: M.ART_SCHEMA.schema,
      at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
      consent: state.consent === true,
      verdicts: list
    };
  }

  function update() {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ state: state })); } catch (e) {}
    const done = Object.keys(state.verdicts).filter((k) => state.verdicts[k].verdict).length;
    const s = $("status");
    s.textContent = done + " of " + M.CAPTURES.length + " reviewed.";
    s.className = "status " + (done ? "ok" : "warn");
    $("export").disabled = !state.consent || done === 0;
  }

  // Restore a local draft. Nothing else is read.
  try {
    const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
    if (saved && saved.state) {
      state.consent = saved.state.consent === true;
      state.verdicts = saved.state.verdicts || {};
      $("consent").checked = state.consent;
      M.CAPTURES.forEach((c) => {
        const v = state.verdicts[c.screen];
        if (!v) return;
        document.querySelectorAll('button[data-screen="' + c.screen + '"][data-verdict="' + v.verdict + '"]').forEach((b) => b.setAttribute("aria-pressed", "true"));
      });
      const areas = document.querySelectorAll("#rows .panel textarea");
      areas.forEach((ta, i) => { const v = state.verdicts[M.CAPTURES[i].screen]; if (v && v.note) ta.value = v.note; });
    }
  } catch (e) {}

  // Keep the draft, so a long review survives a reload.
  window.addEventListener("beforeunload", () => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ state: state })); } catch (e) {}
  });

  update();
})();
