"use strict";
// Supplementary visual review captures for CHAMBER V8.3 at 1440x900: scrolled lower sections, open states and CH19 national screens.
// Outputs docs/chamber-v81/review/*.jpg. This script is review evidence; check.cjs and contrast.cjs remain the gates.
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url"), { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "dist/ChamberV83/Game"), out = process.env.REVIEW_OUT || "docs/chamber-v83/review";
fs.mkdirSync(out, { recursive: true });
const gov = `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;`;
const leg = `newGame({st:"PA",pt:"D",sd:417,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,app:lkRand(417,2),bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.off=0;syncSeat();G.cap=4;G.inbox=[];MN.on=0;PRO=null;G.cash=120;G.bud=120;const ch=pch(),others=members(ch).filter(m=>!m.P),o1=others[0],o2=others[1];let b=mkB("Rural Broadband Act",[{t:"sp",k:"inf",d:60,o:1}],{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,ch,false);b.st="committee";b=mkB("Clean Schools Bond Act",[{t:"sp",k:"edu",d:48,o:1}],{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,ch,false);b.st="calendar";b=mkB("Water Systems Bond Act",[{t:"sp",k:"inf",d:70,o:1}],{id:o1.id,p:o1.p},h0(),G.bid++);fileBill(b,ch,false);b.st="calendar";chamberVote(b,ch,b.ver[ch]||b.p,"passage");b=mkB("Small Business Relief Act",[{t:"sp",k:"tax",d:55,o:0}],{id:o2.id,p:o2.p},h0(),G.bid++);fileBill(b,ch,false);b.st="committee";tab="Legislature";CHV=ch;HM="party";`;
(async () => {
 const b = await chromium.launch({ args: ["--disable-gpu"] });
 const p = await b.newPage({ viewport: { width: 1440, height: 900 }, offline: true }); p.setDefaultTimeout(20000);
 const errors = []; p.on("pageerror", e => errors.push(e.message)); p.on("console", e => { if (e.type() === "error") errors.push(e.text()); });
 await p.goto(pathToFileURL(path.join(root, "index.html")).href + "?look=original");
 async function prep(expr, field, mode, tabName) { await p.evaluate(({ expr, field, mode, tabName }) => { const run = (0, eval)("(function(){" + expr + "})"); run(); if (field) Preview[field] = mode; Preview.theme = "foundation"; if (tabName) tab = tabName; render(); for (const el of document.querySelectorAll("*")) if (el.scrollTop) el.scrollTop = 0; }, { expr, field, mode, tabName }); await p.waitForTimeout(450); }
 async function shot(name) { await p.mouse.move(1438, 898); await p.waitForTimeout(180); await p.screenshot({ path: path.join(out, name + ".jpg"), quality: 88, animations: "disabled" }); }
 async function scroll(frac) { await p.evaluate(f => { const m = document.querySelector(".shell > .main"); if (m) m.scrollTop = Math.round((m.scrollHeight - m.clientHeight) * f); }, frac); await p.waitForTimeout(250); }
 async function scrollToText(text, frac) { await p.evaluate(({ text, frac }) => { const m = document.querySelector(".shell > .main"); const all = [...document.querySelectorAll("main.view *")].filter(e => e.children.length === 0 && e.textContent.includes(text)); const el = all[0]; if (el && m) { const r = el.getBoundingClientRect(), mr = m.getBoundingClientRect(); m.scrollTop += r.top - mr.top - 120; } else if (m) m.scrollTop = (m.scrollHeight - m.clientHeight) * frac; }, { text, frac }); await p.waitForTimeout(250); }
 // People A/B lower cards + dossier.
 await prep(gov, "people", "A", "People"); await scroll(0.6); await shot("people-A-lower"); await scroll(0); await p.locator(".person-card").first().click(); await p.waitForTimeout(250); await shot("people-A-dossier"); await p.evaluate(() => { PRO = null; if (typeof closeDw === "function") closeDw(); else render(); });
 await prep(gov, "people", "B", "People"); await scroll(0.55); await shot("people-B-lower");
 // Courts A/B lower bench and docket + opened case.
 await prep(gov, "courts", "A", "Courts"); await scroll(0.55); await shot("courts-A-bench");
 await prep(gov, "courts", "B", "Courts"); await p.locator(".judicial-case button").first().click(); await p.waitForTimeout(250); await shot("courts-B-case"); await p.evaluate(() => { PRO = null; if (typeof closeDw === "function") closeDw(); else render(); });
 // Stories A/B side files and decision; Laws details.
 await prep(gov, "stories", "A", "Stories"); await p.locator(".side-files>summary").first().click(); await p.waitForTimeout(200); await scrollToText("What happened", 0.35); await shot("stories-A-decision");
 await prep(gov, "stories", "B", "Stories"); await scrollToText("What happened", 0.35); await shot("stories-B-decision");
 await prep(gov, "laws", "B", "Laws"); await scroll(0.55); await shot("laws-B-lower");
 await p.evaluate(() => { const d = document.querySelector("main details"); if (d) { d.open = true; d.scrollIntoView({ block: "start" }); } }); await p.waitForTimeout(250); await shot("laws-B-detail-open");
 // Draft analyzed state.
 await prep(gov, "laws", "A", "Draft"); await p.fill("#ttl", "Tenant Protection Act"); await p.fill("#tx", "Cap rent increases at 3 percent a year. Protect tenants from retaliation for reporting unsafe housing."); await p.getByRole("button", { name: "Analyze bill" }).first().click(); await p.waitForTimeout(450); await scroll(0.28); await shot("draft-A-analyzed");
 // Legislature A refined lower + names open; B lower; classic A/B? top captured in gallery.
 await prep(leg, "legislature", "A", "Legislature"); await scrollToText("Names by recorded vote", 0.25); await p.evaluate(() => { const d = [...document.querySelectorAll("main details")].find(x => /Names by recorded vote/.test(x.textContent)); if (d) { d.open = true; d.dispatchEvent(new Event("toggle")); } }); await p.waitForTimeout(250); await scrollToText("Names by recorded vote", 0.25); await shot("leg-A-names");
 await prep(leg, "legislature", "B", "Legislature"); await scroll(0.55); await shot("leg-B-lower");
 // Executive B cabinet tab and standing record lower; Executive A's levers already visible.
 await prep(gov, "executive", "b", "Executive"); await p.evaluate(() => { const b = [...document.querySelectorAll('.xg button,.xg [role="tab"]')].find(x => /^Cabinet/.test(x.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(250); await shot("exec-b-cabinet");
 await p.evaluate(() => { const b = [...document.querySelectorAll('.xg button,.xg [role="tab"]')].find(x => /^Orders/.test(x.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(250); await shot("exec-b-orders");
 // CH19 national screens: A across the five screens and B's equal-area map.
 await prep(gov, "national", "A", "State"); await shot("national-A-nation");
 await prep(gov, "national", "A", "Economy"); await shot("national-A-economy");
 await prep(gov, "national", "A", "Energy"); await shot("national-A-energy");
 await prep(gov, "national", "A", "Justice"); await shot("national-A-justice");
 await prep(gov, "national", "A", "History"); await shot("national-A-history");
 await prep(gov, "national", "B", "State"); await shot("national-B-nation");
 await b.close();
 if (errors.length) { console.error(errors.slice(0, 3)); process.exitCode = 1; } else console.log("review captures", fs.readdirSync(out).length);
})().catch(e => { console.error(e.stack || e); process.exit(1); });
