"use strict";
// Pure audits shared by the browser capture and the rubric tests. The expected rows come from the workspace model,
// never from the buttons that happen to be rendered, so a wholly omitted decision cannot become N/A.
const norm = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const CONTROL_SELECTOR = "button, a[href], [role='button'], summary";

// A hit on the element or a descendant is a click on the control. A hit on an ancestor is not: an overlay, wrapper or
// page container can contain the control and still cover its centre. This was the ancestor false pass.
function isHitClear(hit, el) {
  return !!hit && !!el && (hit === el || el.contains(hit));
}

function auditDecisions({ applicable, expected, buttons, text, scopes, requireScopes = false } = {}) {
  const exp = Array.isArray(expected) ? expected : [];
  const bs = Array.isArray(buttons) ? buttons : [];
  if (applicable !== true) return { applicable: false, expected: 0, rows: [], missingRows: [], staleRows: [], ok: true };
  const pageText = norm(text);
  const mapping = scopes && typeof scopes === "object" ? scopes : null;
  const expectedIds = new Set(exp.map(it => it.id));
  const rows = exp.map(it => {
    const mine = bs.filter(b => b.id === it.id);
    const opts = Array.isArray(it.opts) ? it.opts : [];
    const renderedIds = [...new Set(mine.map(b => b.opt).filter(x => x != null))];
    const missing = opts.filter(o => !renderedIds.includes(o.id));
    const stale = renderedIds.filter(id => !opts.some(o => o.id === id));
    const labels = mine.filter(b => {
      const o = opts.find(x => x.id === b.opt);
      return o && norm(b.label) !== norm(o.l);
    }).map(b => ({ option: b.opt, expected: (opts.find(o => o.id === b.opt) || {}).l, found: b.label }));
    const scoped = mapping && Object.prototype.hasOwnProperty.call(mapping, it.id);
    const scopeMissing = requireScopes && !scoped;
    // A capture that can scope a row must not fall back to the whole page. That fallback let duplicated text
    // elsewhere hide a row that never rendered its own context. Keep opt-in for pure callers and tests.
    const source = scoped ? norm(mapping[it.id]) : (requireScopes ? "" : pageText);
    const title = norm(it.title), body = norm(it.body), why = norm(it.why);
    return {
      id: it.id, title: it.title || "", options: opts.length, rendered: renderedIds.length,
      missingOptions: missing.length > 0, missing: missing.map(o => o.l),
      staleOptions: stale.length > 0, stale,
      labelMismatch: labels.length > 0, labels,
      titleOnly: mine.length === 0,
      scoped: !!scoped,
      scopeMissing,
      scopeChars: source.length,
      // Any non-empty field is required. A short title, body or why must not bypass the check.
      titleHidden: title.length > 0 && !source.includes(title),
      bodyHidden: body.length > 0 && !source.includes(body),
      whyHidden: why.length > 0 && !source.includes(why),
    };
  });
  const missingRows = exp.filter(it => !bs.some(b => b.id === it.id)).map(it => ({ id: it.id, title: it.title || "" }));
  const staleRows = bs.filter(b => b.id != null && !expectedIds.has(b.id)).map(b => ({ id: b.id, label: b.label }));
  const failed = r => r.titleOnly || r.scopeMissing || r.missingOptions || r.staleOptions || r.labelMismatch ||
    r.titleHidden || r.bodyHidden || r.whyHidden;
  return {
    applicable: true, expected: exp.length, rows, missingRows, staleRows,
    ok: !missingRows.length && !staleRows.length && !rows.some(failed),
  };
}

function auditReach(probes) {
  const list = Array.isArray(probes) ? probes : [];
  const blocked = list.filter(p => p.clearAtCenter !== true && p.clearAtMax !== true);
  return { controls: list.length, obscured: blocked.length, blocked };
}

module.exports = { auditDecisions, auditReach, isHitClear, norm, CONTROL_SELECTOR };
