#!/usr/bin/env node
"use strict";
// Rendered-interface lock for the accepted Executive tab (hero + "Administration priorities" brief).
// Opens the real index.html in Chromium at three desktop sizes as governor and president and checks what a player sees:
// the hero is visible and painted, the brief sits directly under it with four cards, every card button reveals a section that
// exists and brings it into view, controls are at least 24 px, nothing overflows horizontally, and the page logs no errors.
// A negative control then deletes the hero from the DOM and the checker must fail, so a lock that stopped working is detected.
// Usage: node tools/qa/executive-design/browser-lock.js [--shots=dir]      Needs the `playwright` package (see CI workflow).
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "../../..");
const shotsArg = process.argv.find((a) => a.startsWith("--shots="));
const shots = shotsArg ? path.resolve(shotsArg.slice(8)) : null;
// the page scrolls inside the main view, not the window
const TOP = () => { scrollTo(0, 0); document.querySelectorAll("*").forEach((e) => { if (e.scrollTop) e.scrollTop = 0; }); };
const SIZES = [[1280, 720], [1440, 900], [1920, 1080]];
const SETUP_LEG = `(()=>{newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;tab='Executive';render()})()`;
const SETUP = (office) => `(()=>{newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
  G.intro=0;G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;G.off=${office === "pres" ? 2 : 1};syncSeat();setExec('${office}',G.me);tab='Executive';render()})()`;

// One room, one picture. Painted plates on the Executive screen, by where they sit. A governor or president has exactly one
// (in the hero, the officeholder's own room) and a text masthead above it; a legislator has two distinct plates (their
// chamber's banner, the executive's hero). The same file twice is the duplicate this lock exists to catch.
const PLATE_CHECK = (kind) => {
  const bad = [], v = document.querySelector("main.view") || document.body;
  const src = (i) => (i.getAttribute("src") || i.currentSrc || "").split("/").pop();
  const all = [...v.querySelectorAll("img.scene-paint")];
  const P = { all: all.map(src), banner: all.filter((i) => i.closest("header.scene")).map(src), hero: all.filter((i) => i.closest(".xhero")).map(src) };
  if (kind === "leg") {
    if (P.banner.length !== 1) bad.push("legislator banner has " + P.banner.length + " plates, expected 1");
    if (P.hero.length !== 1) bad.push("legislator hero has " + P.hero.length + " plates, expected 1");
    if (P.all.length !== 2) bad.push("legislator Executive screen has " + P.all.length + " painted plates, expected exactly 2");
    if (P.banner[0] && P.banner[0] === P.hero[0]) bad.push("legislator banner and hero paint the same file " + P.hero[0]);
  } else {
    if (P.all.length !== 1) bad.push("Executive screen has " + P.all.length + " painted plates (" + P.all.join(", ") + "), expected exactly 1");
    if (P.hero.length !== 1) bad.push("the one plate is not inside the hero");
    if (P.banner.length) bad.push("banner repeats a painted plate: " + P.banner.join(", "));
  }
  return bad;
};

// Negative controls. A control proves the checker can fail only if the defect was really injected, so each injection reports
// whether it changed the page, and the control demands (1) the injection was applied, (2) the checker rejected it, (3) with a
// message specific to that defect. A failed or no-op injection is itself a failure, never a pass.
const INJECT = {
  dupBanner: () => { const h = document.querySelector(".xhero img.scene-paint"), b = document.querySelector("header.scene"); if (!h || !b) return false; const n = b.querySelectorAll("img.scene-paint").length; b.insertBefore(h.cloneNode(true), b.firstChild); return b.querySelectorAll("img.scene-paint").length === n + 1; },
  removeHero: () => { const e = document.querySelector(".xhero"); if (!e) return false; e.remove(); return !document.querySelector(".xhero"); },
  sameLegPlate: () => { const h = document.querySelector(".xhero img.scene-paint"), b = document.querySelector("header.scene img.scene-paint"); if (!h || !b) return false; const was = b.getAttribute("src"); b.setAttribute("src", h.getAttribute("src")); return was !== h.getAttribute("src") && b.getAttribute("src") === h.getAttribute("src"); },
  none: () => false,
};
async function control(p, name, inject, checker, kind, re) {
  const done = await p.evaluate(INJECT[inject]);
  if (!done) return ["negative control " + name + ": the injection did not change the page, so nothing was tested"];
  const found = await p.evaluate(checker, kind);
  return found.some((m) => re.test(m)) ? [] : ["negative control " + name + ": defect injected but not rejected (" + (found.join("; ") || "no problems reported") + ")"];
}

// Everything measured inside the page; returns a list of problems (empty = the accepted design is present).
const CHECK = () => {
  const bad = [], v = document.querySelector("main.view") || document.body;
  const vis = (e) => e && e.offsetParent !== null && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden";
  const hero = v.querySelector(".xhero");
  if (!hero || !vis(hero)) bad.push("hero (.xhero) is missing or hidden");
  else {
    const r = hero.getBoundingClientRect();
    if (r.height < 90) bad.push("hero is only " + Math.round(r.height) + " px tall");
    if (!/At your desk/.test(hero.textContent)) bad.push("hero kicker 'At your desk' missing");
    if (!/Oval Office|Governor/.test(hero.querySelector("h2") ? hero.querySelector("h2").textContent : "")) bad.push("hero title does not name the office");
    if (!hero.querySelector("svg, img, canvas")) bad.push("hero has no painted scene");
  }
  const brief = v.querySelector("section.career-brief");
  if (!brief || !vis(brief)) bad.push("Administration priorities brief is missing or hidden");
  else {
    if (hero && hero.getBoundingClientRect().bottom > brief.getBoundingClientRect().top + 1) bad.push("brief is not below the hero");
    if (!/Administration priorities/.test(brief.textContent)) bad.push("brief heading missing");
    const cards = [...brief.querySelectorAll(".career-task")];
    if (cards.length !== 4) bad.push("brief has " + cards.length + " cards, expected 4");
    for (const c of cards) {
      const b = c.querySelector("button");
      if (!b) { bad.push("a brief card has no button"); continue; }
      const id = b.getAttribute("aria-controls"), t = id && document.getElementById(id);
      if (!t) bad.push("button targets #" + id + " which does not exist");
      const r = b.getBoundingClientRect();
      if (r.height < 24 || r.width < 24) bad.push("brief button under 24 px: " + Math.round(r.width) + "x" + Math.round(r.height));
      if (!(b.innerText || "").trim()) bad.push("brief button has no label");
    }
  }
  if (document.documentElement.scrollWidth > innerWidth + 1) bad.push("page scrolls horizontally");
  if (/undefined|NaN|\[object/.test(v.innerText)) bad.push("placeholder text reached the screen");
  return bad;
};

(async () => {
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const fails = [];
  for (const office of ["gov", "pres"]) for (const [w, h] of SIZES) {
    const p = await browser.newPage({ viewport: { width: w, height: h } }), errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    p.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 100)); });
    await p.goto("file://" + path.join(root, "index.html"));
    await p.locator(".mn").first().waitFor();
    await p.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
    await p.evaluate(SETUP(office));
    await p.evaluate(() => { document.querySelectorAll("img").forEach((i) => i.decode && i.decode().catch(() => {})); });
    await p.waitForTimeout(250);
    const tag = `${office}-${w}x${h}`;
    let bad = await p.evaluate(CHECK);
    bad.push(...await p.evaluate(PLATE_CHECK, "exec"));
    // each brief button must reveal its section and bring it into the viewport
    const n = await p.locator("section.career-brief .career-task button").count();
    for (let i = 0; i < n; i++) {
      await p.evaluate(TOP);
      const btn = p.locator("section.career-brief .career-task button").nth(i), id = await btn.getAttribute("aria-controls");
      await btn.click();
      await p.waitForTimeout(150);
      const ok = await p.evaluate((id) => { const e = document.getElementById(id); if (!e) return false; const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }, id);
      if (!ok) bad.push("button for #" + id + " did not bring its section into view");
    }
    if (errs.length) bad.push("page errors: " + errs.slice(0, 2).join(" | "));
    if (shots) { fs.mkdirSync(shots, { recursive: true }); await p.evaluate(TOP); await p.waitForTimeout(100); await p.screenshot({ path: path.join(shots, `executive-${tag}.png`) }); }
    // negative controls, each on a fresh render of the correct page: duplicate banner plate first (needs the hero), then no hero
    bad.push(...await control(p, "duplicate banner plate", "dupBanner", PLATE_CHECK, "exec", /banner repeats a painted plate/));
    await p.evaluate(SETUP(office)); await p.evaluate(() => { document.querySelectorAll("img").forEach((i) => i.decode && i.decode().catch(() => {})); }); await p.waitForTimeout(250);
    if ((await p.evaluate(PLATE_CHECK, "exec")).length) bad.push("page did not return to the correct state before the hero control");
    bad.push(...await control(p, "missing hero", "removeHero", CHECK, null, /hero \(\.xhero\) is missing or hidden/));
    // a no-op injection must be reported as untested: the control itself is tested
    if (!(await control(p, "self-test", "none", CHECK, null, /./)).some((m) => /nothing was tested/.test(m))) bad.push("control self-test: a no-op injection was accepted");
    console.log(`${bad.length ? "FAIL" : "ok  "} ${tag}${bad.length ? "  " + bad.join("; ") : ""}`);
    if (bad.length) fails.push(tag);
    await p.close();
  }
  // Legislator: distinct artwork is legitimate and must keep passing; the same file twice must not.
  for (const [w, h] of SIZES) {
    const p = await browser.newPage({ viewport: { width: w, height: h } }), errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    await p.goto("file://" + path.join(root, "index.html"));
    await p.locator(".mn").first().waitFor();
    await p.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
    await p.evaluate(SETUP_LEG);
    await p.evaluate(() => { document.querySelectorAll("img").forEach((i) => i.decode && i.decode().catch(() => {})); });
    await p.waitForTimeout(250);
    const tag = `leg-${w}x${h}`, bad = await p.evaluate(PLATE_CHECK, "leg");
    if (errs.length) bad.push("page errors: " + errs.slice(0, 2).join(" | "));
    bad.push(...await control(p, "repeated legislator plate", "sameLegPlate", PLATE_CHECK, "leg", /paint the same file/));
    if (!(await control(p, "self-test", "none", PLATE_CHECK, "leg", /./)).some((m) => /nothing was tested/.test(m))) bad.push("control self-test: a no-op injection was accepted");
    console.log(`${bad.length ? "FAIL" : "ok  "} ${tag}${bad.length ? "  " + bad.join("; ") : ""}`);
    if (bad.length) fails.push(tag);
    await p.close();
  }
  await browser.close();
  if (fails.length) { console.error("Executive design lock failed: " + fails.join(", ")); process.exit(1); }
  console.log("Executive design lock passed (" + SIZES.length * 3 + " renders).");
})().catch((e) => { console.error(e); process.exit(1); });
