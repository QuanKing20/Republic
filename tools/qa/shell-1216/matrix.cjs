// Chamber 08 matrix: variants x sizes x roles x zoom. Writes screenshots + measurements to qa/shell-1216/.
const L = require("./lib.cjs"), fs = require("fs"), path = require("path");
const OUT = path.join(L.ROOT, "qa", "shell-1216"), arg = k => (process.argv.find(a => a.startsWith("--" + k + "=")) || "").split("=")[1];
const roles = (arg("roles") || "citizen,legislator,governor,president,former").split(","), tabs = (arg("tabs") || "Office").split(",");
const sizes = (arg("sizes") || Object.keys(L.SIZES).join(",")).split(","), variants = (arg("variants") || "0,1,2").split(",").map(Number), zoom = +(arg("zoom") || 100);
const shots = !process.argv.includes("--noshots");
(async () => {
  const b = await L.chromium.launch({ args: ["--allow-file-access-from-files"] }), rows = [];
  for (const role of roles) for (const sz of sizes) for (const v of variants) {
    const { p } = await L.open(b, role, v, L.SIZES[sz], zoom);
    for (const tab of tabs) {
      await p.evaluate(t => { tab = t; PRO = null; render(); }, tab); await p.mouse.move(700, 300); await p.waitForTimeout(900);
      const m = await p.evaluate(() => {
        const q = s => document.querySelector(s), R = e => e ? e.getBoundingClientRect() : null, vh = innerHeight, vw = innerWidth;
        const clip = [...document.querySelectorAll(".rail *, .dossier-ribbon *, #bar *")].filter(e => e.children.length === 0 && e.textContent.trim() && (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible" && getComputedStyle(e).textOverflow === "ellipsis")).map(e => e.textContent.trim().slice(0, 30));
        const small = [...document.querySelectorAll(".rail *, .dossier-ribbon *, #bar *")].filter(e => e.children.length === 0 && e.textContent.trim() && R(e).width > 0 && parseFloat(getComputedStyle(e).fontSize) * (+getComputedStyle(document.body).zoom || 1) < 11.9).map(e => e.textContent.trim().slice(0, 20) + ":" + getComputedStyle(e).fontSize);
        const rb = R(q("#bar")), rt = R(q(".dossier-ribbon")), mv = R(q(".main"));
        // overlap between status metrics and command cluster
        const ov = (() => { const a = R(q(".dossier-resources")), c = rb; return a && c && c.top < (rt ? rt.bottom : 0) ? Math.max(0, a.right - c.left) : 0 })();
        const adv = [...document.querySelectorAll("#bar button")].map(x => { const r = R(x); return { t: x.textContent.trim().slice(0, 20), w: Math.round(r.width), h: Math.round(r.height), vis: r.right <= vw + 1 && r.left >= 0 } });
        return { vw, vh, ribbonH: Math.round(rt.height), barH: Math.round(rb.height), barTop: Math.round(rb.top), mainTop: Math.round(mv.top), railW: Math.round(R(q(".rail")).width), contentH: Math.round(vh - (rt.height + (rb.top > vh / 2 ? rb.height : 0))), overflowX: document.documentElement.scrollWidth > vw + 1, clip, small: [...new Set(small)], ov: Math.round(ov), adv, navVisible: [...document.querySelectorAll(".rail .nv")].every(e => R(e).bottom <= vh + 1) };
      });
      const rec = { role, size: sz, variant: v, zoom, tab, errors: p.errors.length, ...m }; rows.push(rec);
      if (shots) await p.screenshot({ path: path.join(OUT, `s-${role}-${tab}-v${v}-${sz}${zoom != 100 ? "-z" + zoom : ""}.png`) });
    }
    await p.close();
  }
  fs.writeFileSync(path.join(OUT, `matrix-${arg("name") || "run"}.json`), JSON.stringify(rows, null, 1));
  for (const r of rows) console.log([r.role, r.tab, r.size, "v" + r.variant, "rib" + r.ribbonH, "bar" + (r.barTop > r.vh / 2 ? r.barH : "top"), "content" + r.contentH, r.overflowX ? "OVERFLOW" : "", r.clip.length ? "CLIP:" + r.clip : "", r.small.length ? "SMALL:" + r.small : "", r.ov ? "OVERLAP" + r.ov : "", r.navVisible ? "" : "NAVCLIP", r.errors ? "ERR" : ""].filter(Boolean).join(" "));
  await b.close();
})();
