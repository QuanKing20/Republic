"use strict";
// CHAMBER 06 — institutional refinement for the V3 Legislature A/B and Executive A/B.
//
// The refinement is a presentation layer over the already-rendered V3 markup. It moves real sections into a
// clearer order, replaces the oversized mastheads with compact Chamber headers, and adds a standing record built
// only from real state. It never writes G, never calls the seeded random stream, never creates a person and never replaces a handler.
// Classic A/B stays available with Preview.refine = false (Designs -> Chamber refinement, or ?refine=classic).
(function () {
  if (typeof window === "undefined" || window.CIR) return;
  const E = s => (typeof esc === "function" ? esc(String(s == null ? "" : s)) : String(s == null ? "" : s));
  const enabled = () => window.__CIR_REFINE__ !== false && !(typeof Preview !== "undefined" && Preview.refine === false);
  const parse = html => { const t = document.createElement("template"); t.innerHTML = html; return t; };
  const make = (tag, cls, html) => { const el = document.createElement(tag); if (cls) el.className = cls; if (html != null) el.innerHTML = html; return el; };
  const text = (root, sel) => { const n = root && root.querySelector(sel); return n ? n.textContent.trim() : ""; };
  const level = () => (typeof exLv === "function" ? exLv() : null);
  const show = () => (typeof xgShow === "function" ? xgShow() : (level() || "S"));
  const qlabSafe = q => (typeof qlab === "function" ? qlab(q) : String(q || ""));
  const dtSafe = () => (typeof dt === "function" ? dt() : "");

  function compactMast(root, variant) {
    const old = root.querySelector(variant === "A" ? ".lgx-a-mast" : ".lgx-b-mast");
    if (!old) return;
    const nav = old.querySelector(".lgx-chambers");
    const visitor = old.querySelector(".lgx-visitor");
    const h1 = old.querySelector("h1");
    const desc = variant === "A" ? old.querySelector(".lgx-a-desc") : null;
    const top = old.querySelector(".lgx-a-top") || old.querySelector(".lgx-b-top");
    const kicker = top ? [...top.children].map(n => n.textContent.trim()).filter(Boolean).join(" · ") || top.textContent.trim() : "Legislature";
    const balance = variant === "A" ? root.querySelector(".lgx-figures-panel .lgx-balance") : null;
    const header = make("header", "cir-mast cir-mast-" + variant.toLowerCase());
    const plate = variant === "A" && typeof scenePaintH === "function" ? scenePaintH("legislative-chamber", "cir-plate") : "";
    header.innerHTML = `${plate}<div class="cir-mast-copy">
      <small class="cir-kicker">${E(kicker)}</small>
      <div class="cir-mast-row"><h1>${h1 ? h1.innerHTML : "Legislature"}</h1>${desc ? `<p>${E(desc.textContent.trim())}</p>` : ""}</div>
      <div class="cir-mast-foot">${balance ? balance.outerHTML : ""}<div class="cir-mast-tabs"></div></div>
      ${visitor ? visitor.outerHTML : ""}
    </div>`;
    const tabs = header.querySelector(".cir-mast-tabs");
    if (nav && tabs) tabs.append(nav);
    old.replaceWith(header);
  }

  function refineA(root) {
    root.classList.add("cir-refined");
    compactMast(root, "A");
    const hero = root.querySelector(".lgx-a-hero");
    const division = root.querySelector(".lgx-division");
    const business = root.querySelector(".lgx-biz");
    if (hero && division && business) {
      const floor = make("div", "cir-floor");
      const main = make("div", "cir-floor-main");
      const side = make("div", "cir-floor-side");
      main.append(division);
      const figures = root.querySelector(".lgx-figures-panel");
      if (figures) main.append(figures);
      side.append(business);
      floor.append(main, side);
      hero.before(floor);
      for (const p of root.querySelectorAll(".lgx-biz-proj")) if (/^in committee$/i.test(p.textContent.trim())) p.remove();
    }
    for (const grid of [...root.querySelectorAll(".lgx-a-grid")]) if (!grid.children.length) grid.remove();
    const own = root.querySelector(".lgx-own");
    const committees = root.querySelector(".lgx-committees");
    if (own && committees) committees.before(own);
  }

  function refineB(root) {
    root.classList.add("cir-refined");
    compactMast(root, "B");
    const kpis = root.querySelector(".lgx-b-kpis");
    const division = root.querySelector(".lgx-division");
    if (kpis) {
      const keep = [...kpis.querySelectorAll(".lgx-b-kpi")].slice(0, 3);
      const votes = division ? [...division.querySelectorAll(".lgx-vote-total b")].map(n => n.textContent.trim()) : [];
      const title = division ? text(division, ".lgx-div-title") : "";
      const when = division ? (text(division, ".lgx-sub").split("·")[0] || "").trim() : "";
      const strip = make("section", "cir-strip");
      strip.setAttribute("aria-label", "Chamber at a glance");
      strip.innerHTML = keep.map(el => `<div>${el.innerHTML}</div>`).join("") +
        `<div><small>Latest division</small><b>${votes.length >= 2 ? E(votes[0] + "–" + votes[1]) : "—"}</b><span>${E(title || "No division recorded")}${when ? " · " + E(when) : ""}</span></div>`;
      kpis.replaceWith(strip);
    }
    const cols = root.querySelector(".lgx-b-cols");
    const pipeline = root.querySelector(".lgx-b-pipeline");
    if (cols && pipeline) pipeline.before(cols);
    const side = root.querySelector(".lgx-b-side");
    if (division && side) side.prepend(division);
    const low2 = root.querySelector(".lgx-b-low2");
    if (low2 && low2.children.length === 1) low2.replaceWith(low2.firstElementChild);
  }

  function standingRecord() {
    const l = level();
    const orders = (G.ex && G.ex.ord ? G.ex.ord : []).filter(o => o.l === l && o.st === "active");
    const cases = (G.ct && G.ct.cs ? G.ct.cs : []).filter(c => c.lv === l && c.st !== "closed");
    const bills = (G.bills || []).filter(b => b.st === "exec" && b.lvl === l);
    const lines = (arr, fn) => arr.slice(0, 2).map(fn).join("; ");
    return `<section class="cir-exec-record" aria-label="Standing record">
      <section><h4>Orders in force</h4><b>${orders.length}</b><p>${orders.length ? lines(orders, o => E(o.nm)) : "No order in force."}</p></section>
      <section><h4>Before the court</h4><b>${cases.length}</b><p>${cases.length ? lines(cases, c => E(c.nm)) : "No case pending."}</p></section>
      <section><h4>Awaiting signature</h4><b>${bills.length}</b><p>${bills.length ? lines(bills, b => E(b.t || b.nm || "Bill")) : "Nothing from the chamber."}</p></section>
    </section>`;
  }

  function standingAside() {
    const l = level(), s = show();
    const orders = (G.ex && G.ex.ord ? G.ex.ord : []).filter(o => o.l === l && o.st === "active");
    const cases = (G.ct && G.ct.cs ? G.ct.cs : []).filter(c => c.lv === l && c.st !== "closed");
    const bills = (G.bills || []).filter(b => b.st === "exec" && b.lvl === l);
    const rows = (typeof ags === "function" ? ags(s) : []).map(a => {
      const h = typeof headOf === "function" ? headOf(a) : null;
      const dept = (typeof agNm === "function" ? agNm(s, a.id) : a.id).replace(/^Department of /, "");
      const flags = [];
      if (h && h.int < 0.4) flags.push("Ethics questions");
      if (a.perf < 50) flags.push("Low performance");
      if (a.stf < 50) flags.push("Thin staffing");
      if (a.mor < 35) flags.push("Low morale");
      if (a.bk > 0.5) flags.push("Backlog");
      return `<div class="cir-cab-row"><div class="cir-cab-head"><b>${E(dept)}</b><span>${h ? E(h.nm) : "Acting head"}</span><em>${Math.round(a.perf)}</em></div><span class="cir-cab-bar" role="img" aria-label="Performance ${Math.round(a.perf)} of 100"><i style="width:${Math.max(0, Math.min(100, a.perf))}%"></i></span>${flags.length ? `<small>${E(flags.slice(0, 2).join(" · "))}</small>` : ""}</div>`;
    }).join("");
    const reqs = (G.bills || []).filter(b => b.req && b.lvl === l && b.st !== "dead" && b.st !== "law");
    const B = G.bud || {};
    const budgetOpen = !!(l && B.st && B.l === l && B.fy);
    const budgetText = !budgetOpen ? "No budget is open this quarter." : B.st === "done" ? `FY${B.fy} budget settled.` : `FY${B.fy} · ${B.st === "talks" ? "negotiating with the legislature" : "being drafted"}.`;
    const laws = (G.laws || []).filter(x => (l === "F" ? x.fed : !x.fed)).slice(0, 4);
    return `<aside class="cir-exec-standing" aria-label="Standing record">
      <h3>Standing record</h3>
      <section><h4>Orders in force</h4><b>${orders.length}</b>${orders.slice(0, 3).map(o => `<p>${E(o.nm)}</p>`).join("") || "<p>No order in force.</p>"}</section>
      <section><h4>Before the court</h4><b>${cases.length}</b>${cases.slice(0, 3).map(c => `<p>${E(c.nm)}</p>`).join("") || "<p>No case pending.</p>"}</section>
      <section><h4>Awaiting signature</h4><b>${bills.length}</b>${bills.slice(0, 3).map(b => `<p>${E(b.t || b.nm || "Bill")}</p>`).join("") || "<p>Nothing from the chamber.</p>"}</section>
      <section><h4>The program</h4><b>${reqs.length}</b>${reqs.slice(0, 3).map(b => `<p>${E(b.t || b.nm || "Request")}</p>`).join("") || "<p>No request is pending.</p>"}</section>
      <section><h4>Budget</h4><p>${E(budgetText)}</p></section>
      <section><h4>Recent laws</h4>${laws.length ? laws.map(x => `<p>${E(x.t)} <small>${E(x.q || "")}</small></p>`).join("") : "<p>No law has been signed yet.</p>"}</section>
      <section><h4>The cabinet</h4>${rows || "<p>No department is staffed yet.</p>"}</section>
    </aside>`;
  }

  function refineExecA(root) {
    root.classList.add("cir-exec", "cir-exec-a");
    const main = root.querySelector(".xg-main");
    const cabinet = main && main.querySelectorAll(".xg-sec")[1];
    if (cabinet) cabinet.insertAdjacentHTML("beforebegin", standingRecord());
  }

  function refineExecB(root) {
    root.classList.add("cir-exec", "cir-exec-b");
    const panel = root.querySelector("#xg-panel");
    if (!panel) return;
    const body = make("div", "cir-exec-b-body");
    panel.before(body);
    body.append(panel);
    body.insertAdjacentHTML("beforeend", standingAside());
  }

  function wrapLegislature() {
    if (typeof LGX === "undefined" || !LGX || typeof LGX.render !== "function") return;
    const original = LGX.render;
    LGX.render = function (variant) {
      const html = original.apply(this, arguments);
      if (!enabled() || (variant !== "A" && variant !== "B")) return html;
      try {
        const t = parse(html), root = t.content.firstElementChild;
        if (!root) return html;
        if (variant === "A") refineA(root); else refineB(root);
        return t.innerHTML;
      } catch (e) {
        if (typeof console !== "undefined" && console.warn) console.warn("Chamber refinement failed; classic Legislature shown.", e);
        return html;
      }
    };
  }

  function wrapExecutive() {
    if (typeof window.vX !== "function") return;
    const original = window.vX;
    window.vX = function () {
      const html = original.apply(this, arguments);
      if (!enabled()) return html;
      try {
        const t = parse(html), root = t.content.firstElementChild;
        if (!root || !root.classList.contains("xg")) return html;
        if (root.classList.contains("xg-a")) refineExecA(root);
        else if (root.classList.contains("xg-b")) refineExecB(root);
        else return html;
        return t.innerHTML;
      } catch (e) {
        if (typeof console !== "undefined" && console.warn) console.warn("Chamber refinement failed; classic Executive shown.", e);
        return html;
      }
    };
  }

  wrapLegislature();
  wrapExecutive();
  window.CIR = { version: "chamber-06", enabled, refineA, refineB, refineExecA, refineExecB };
})();
