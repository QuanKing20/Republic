const { chromium, open, game, creator } = require("./common.cjs");
const root = require("path").resolve(process.argv[2]);
(async () => {
  const b = await chromium.launch();
  // Press
  for (const [w,h] of [[1440,900],[1920,1080]]) {
    const p = await open(b, root, w, h); await game(p, "News");
    console.log("press", w, await p.evaluate(() => [...document.querySelectorAll(".mp-no,.ca-story-no")].slice(0,8).map(e => [e.className, e.textContent, e.getBoundingClientRect().width.toFixed(1), e.getBoundingClientRect().height.toFixed(1)].join(":"))));
    await p.screenshot({ path: `/tmp/ch58-press-${w}.png` });
    await p.close();
  }
  for (const [w,h] of [[1440,900],[1920,1080]]) {
    const p = await open(b, root, w, h); await game(p, "Executive");
    console.log("exec", w, await p.evaluate(() => [...document.querySelectorAll("section")].filter(s => /Before the court/.test(s.textContent) && s.children.length < 6).map(s => s.className + " :: " + s.innerHTML.slice(0, 300))), await p.evaluate(()=>G.ct.cs.filter(c=>c.st!=="closed").map(c=>c.nm+"/"+c.lv)));
    await p.screenshot({ path: `/tmp/ch58-exec-${w}.png` });
    await p.close();
  }
  { const p = await open(b, root, 1440, 900); await game(p, "Draft");
    console.log("draft", await p.evaluate(() => { const f=[...document.querySelectorAll("*")].filter(e=>getComputedStyle(e).position==="fixed"&&e.getBoundingClientRect().width>400).map(e=>e.className+"@"+e.getBoundingClientRect().top); const a=[...document.querySelectorAll("button")].filter(e=>/Analy/.test(e.textContent)).map(e=>e.textContent.trim()+"@"+e.getBoundingClientRect().top+"-"+e.getBoundingClientRect().bottom); return {f,a}; }));
    await p.screenshot({ path: `/tmp/ch58-draft-1440.png` }); await p.close(); }
  { const p = await open(b, root, 720, 450, 2); await creator(p); await p.locator("#pfg button.pfo").nth(1).click(); await p.waitForTimeout(300);
    for (let i=0;i<5;i++){ if(i===1) await p.fill("#ng-nm","Dana Whitfield"); await p.locator("#wnext").click().catch(()=>{}); await p.waitForTimeout(250);} 
    await p.screenshot({ path: `/tmp/ch58-creator-200.png` }); await p.close(); }
  await b.close();
})();
