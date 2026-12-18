const fs = require("fs");
const path = require("path");
const file = path.join(__dirname, "../../../docs/ch64", process.env.EV_FILE || "journey-evidence.json");
const ev = JSON.parse(fs.readFileSync(file, "utf8"));
const which = (process.argv[2] || "J1,J2,J3").split(",");
const r1 = n => n == null ? n : Math.round(n * 10) / 10;
const r2 = n => n == null ? n : Math.round(n * 100) / 100;

function briefCamp(c) {
  if (!c) return null;
  const cs = c.cs ? { nid: r2(c.cs.nid), fav: r2(c.cs.fav), ad: r2(c.cs.ad), gnd: r2(c.cs.gnd), pr: c.cs.pr, end: r2(c.cs.end), deb: c.cs.deb, prep: r2(c.cs.prep), cash: c.cs.cash, sp: c.cs.sp, st: c.cs.st } : null;
  return { k: c.k, yr: c.yr, ph: c.ph, cash: c.cash, fl: c.fl, fee: c.fee, cs, primary: c.primary && { out: c.primary.out, w: c.primary.w, wp: c.primary.wp, sh: c.primary.shares, cons: c.primary.cons }, nom: c.nom, out: c.out };
}

for (const key of which) {
  const j = ev.journeys[key];
  if (!j) continue;
  console.log("\n========== " + key + " ==========");
  console.log("role:", j.role, "| errors:", (j.errors || []).length, "| actions:", (j.actions || []).length, "| shots:", (j.screenshots || []).length);
  if (j.fixture) console.log("fixture:", j.fixture);
  console.log("config:", JSON.stringify(j.config));
  if (j.start) {
    const s = j.start;
    console.log("start:", JSON.stringify({ q: s.q, date: s.date, off: s.off, nid: s.nid && r2(s.nid), fav: s.fav, appr: s.approval, plat: s.plat, seat: s.seat, ex: s.ex && { office: s.ex.office, orders: (s.ex.orders || []).length, active: s.ex.activeOrders, cabinet: s.ex.cabinet && s.ex.cabinet.map(c => ({ role: c.role || c.r, nm: c.nm || c.name, acting: c.acting, conf: c.conf })), nom: s.ex.nom }, ct: s.ct && (s.ct.cases || []).length, camp: briefCamp(s.camp) }));
  }
  if (j.lawsText) console.log("LAWSTEXT:", j.lawsText.slice(0, 500));
  console.log("\nACTIONS:");
  (j.actions || []).forEach((a, i) => {
    const parts = [i + 1 + ".", "q" + a.q, a.action || a.kind || ""];
    for (const f of ["label", "title", "chosen", "toast", "order", "candidate", "response", "text"]) {
      if (a[f] != null) parts.push(f + "=" + (typeof a[f] === "string" ? a[f].slice(0, 130) : JSON.stringify(a[f]).slice(0, 160)));
    }
    if (a.before && a.after) {
      if (a.before.camp || a.after.camp) parts.push("camp " + JSON.stringify({ b: briefCamp(a.before.camp), a: briefCamp(a.after.camp) }));
      if (a.before.cash != null && a.after.cash != null) parts.push("cash " + a.before.cash + "->" + a.after.cash);
    }
    console.log(parts.join(" | "));
  });
  if (j.nights && j.nights.length) {
    console.log("\nNIGHTS:");
    for (const n of j.nights) console.log("q" + n.q, n.stage, "|", n.text.replace(/\s+/g, " ").slice(0, 1200));
  }
  if (j.quarters && j.quarters.length) {
    console.log("\nQUARTERS:");
    for (const q of j.quarters) {
      if (q.before) {
        const b = q.before, a = q.after;
        console.log("step", q.step, JSON.stringify({ before: { q: b.q, state: b.state, orders: b.orders, active: b.active, acting: b.cabinetActing, nom: b.nom, closed: b.ctClosed, appr: b.approval }, after: { q: a.q, state: a.state, orders: a.orders, active: a.active, acting: a.cabinetActing, cabinet: a.cabinet && a.cabinet.map(c => ({ role: c.role || c.r, nm: c.nm || c.name || c.n, acting: c.acting, conf: c.conf })), nom: a.nom, bud: a.bud && { st: a.bud.st, rev: a.bud.rev, sign: a.bud.sign, items: a.bud.items && a.bud.items.length }, ct: a.ct && (a.ct.cases || []).map(c => ({ id: c.id, t: (c.t || "").slice(0, 60), st: c.st, out: c.out || c.holding || c.res })), appr: a.approval, laws: (a.laws || []).map(l => ({ id: l.id, q: l.q, t: l.title, items: (l.items || []).map(it => ({ st: it.st, t: it.p && it.p.t })) })), digest: a.digest } }));
      } else {
        const s = q;
        console.log("q" + q.q, q.date, JSON.stringify({ cap: s.cap, camp: briefCamp(s.camp), en: s.en && { k: s.en.k, yr: s.en.yr, mine: s.en.mine, w: s.en.w, wp: s.en.wp, out: s.en.out, shares: s.en.shares && Object.fromEntries(Object.entries(s.en.shares).map(([k, v]) => [k, r2(v)])), cons: s.en.cons }, fav: s.fav, nid: s.nid && r2(s.nid), cash: s.cash, plat: s.plat }));
      }
    }
    const last = j.quarters[j.quarters.length - 1];
    if (j.quarters[0].camp) console.log("LAST CAMP KEYS:", Object.keys(last).join(","));
  }
  if (j.end) {
    const s = j.end;
    const billsMine = (s.billsMine || []).map(b => ({ id: b.id, q: b.q, t: b.title, st: b.st, hn: b.hn, why: b.why, text: (b.text || b.tx || "").slice(0, 180), items: (b.items || b.ps || []).map(p => ({ st: p.st, t: p.p && p.p.t, d: p.p && p.p.d, k: p.p && p.p.k })), sup: b.sup }));
    const laws = (s.laws || []).slice(-6).map(l => ({ id: l.id, q: l.q, t: l.title, items: (l.items || []).map(it => ({ st: it.st, t: it.p && it.p.t })) }));
    const ex = s.ex ? { office: s.ex.office, orders: (s.ex.orders || []).length, active: s.ex.activeOrders, ordersList: s.ex.orders, cabinet: (s.ex.cabinet || []).map(c => ({ role: c.role || c.r, nm: c.nm || c.name || c.n, acting: c.acting, conf: c.conf })), nom: s.ex.nom, bud: s.ex.bud } : null;
    const ct = s.ct ? (s.ct.cases || []).map(c => ({ id: c.id, t: (c.t || "").slice(0, 70), st: c.st, out: c.out || c.holding || c.res, q: c.q })) : null;
    console.log("\nEND:", JSON.stringify({ q: s.q, date: s.date, off: s.off, nid: r2(s.nid), fav: s.fav, appr: s.approval, cash: s.cash, plat: s.plat, billsMine, agenda: s.agenda, laws, camp: briefCamp(s.camp), en: s.en, ex, ct }, null, 1).slice(0, 7000));
  }
  if (j.endConstituency) console.log("END CONSTITUENCY:", JSON.stringify(j.endConstituency).slice(0, 1500));
  if (j.endAgenda) console.log("END AGENDA:", JSON.stringify(j.endAgenda).slice(0, 1500));
  if (j.executiveFinalText) console.log("EXEC FINAL TEXT:", j.executiveFinalText.replace(/\s+/g, " ").slice(0, 1800));
  if (j.courtsFinalText) console.log("COURTS FINAL TEXT:", j.courtsFinalText.replace(/\s+/g, " ").slice(0, 1800));
}
