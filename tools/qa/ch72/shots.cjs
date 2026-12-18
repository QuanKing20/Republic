"use strict";
// CH72 screenshots: before (default) / after (?pid=1), four desktop sizes, People, Chamber, Elections and an opened dossier, each portrait annotated with its stable person id.
// Usage: node tools/qa/ch72/shots.cjs <outDir>  -> also writes <outDir>/shots.json (page errors, horizontal overflow, broken images).
const fs = require("fs"), path = require("path"), { chromium } = require(process.env.PW || "playwright");
const out = process.argv[2] || "docs/ch72/screens", SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const BOOT = `newGame({st:"OH",pt:"D",sd:7,ix:-40,se:"safe",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<8;i++){tick(1);G.inbox=[]}G.en=null;MN.on=0;PRO=null;`;
const LABEL = `(function(){document.querySelectorAll(".pidtag").forEach(e=>e.remove());document.querySelectorAll("#main-content img.pt, #main-content svg.pt").forEach(e=>{const h=e.closest("[data-person]")||e.closest("[onclick*=openPro]");const id=h?(h.dataset.person||(h.getAttribute("onclick").match(/openPro\\((\\d+)\\)/)||[])[1]):null;const r=e.getBoundingClientRect();if(!r.width)return;const t=document.createElement("div");t.className="pidtag";t.textContent="#"+(id||"-")+(e.tagName.toLowerCase()=="svg"?" drawn":"");t.style.cssText="position:fixed;z-index:99999;background:#000c;color:#ffd76a;font:700 11px monospace;padding:1px 4px;left:"+r.left+"px;top:"+(r.bottom-14)+"px";document.body.appendChild(t)})})()`;
(async () => {
  const b = await chromium.launch(), R = { rows: [], errors: [] }; fs.mkdirSync(out, { recursive: true });
  for (const mode of ["default", "pilot"]) for (const [w, h] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } }), p = await ctx.newPage(); p.on("pageerror", e => R.errors.push([mode, w, e.message])); p.on("console", m => m.type() == "error" && R.errors.push([mode, w, m.text()]));
    await p.goto("file://" + path.resolve("index.html") + "?look=dusk" + (mode == "pilot" ? "&pid=1" : "")); await p.waitForTimeout(250); await p.evaluate(s => (0, eval)(s), BOOT);
    for (const t of ["People", "Legislature", "Elections", "dossier"]) {
      await p.evaluate(t => { if (t == "dossier") { tab = "People"; render(); const id = +document.querySelector("[data-person]").dataset.person; openPro(id) } else { tab = t; render() } }, t);
      await p.waitForTimeout(350); await p.evaluate(LABEL);
      const m = await p.evaluate(() => ({ hOverflow: Math.max(0, document.documentElement.scrollWidth - innerWidth), imgsBroken: [...document.images].filter(i => i.complete && !i.naturalWidth).length, imgs: document.querySelectorAll("#main-content img.pt").length }));
      R.rows.push({ mode, w, h, t, ...m }); await p.screenshot({ path: path.join(out, `${t}-${mode}-${w}.jpg`), type: "jpeg", quality: 80 });
    }
    await ctx.close();
  }
  await b.close(); fs.writeFileSync(path.join(out, "shots.json"), JSON.stringify(R, null, 1)); console.log(JSON.stringify({ rows: R.rows.length, errors: R.errors, overflow: R.rows.filter(r => r.hOverflow).length, broken: R.rows.filter(r => r.imgsBroken).length }));
})();
