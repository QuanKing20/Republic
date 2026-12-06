
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const { chromium } = require(process.env.REPUBLIC_PLAYWRIGHT);
const at = root => pathToFileURL(path.join(root, "index.html")).href;
const cases = [
  { id: "citizen", start: "citizen", off: -1 },
  { id: "organizer", start: "organizer", off: -1 },
  { id: "legislator", start: "office", off: 0 },
  { id: "senator", start: "office", off: 3 },
  { id: "governor", start: "office", off: 1 },
  { id: "president", start: "office", off: 2 },
  { id: "former", start: "office", off: -1 }
];
(async () => {
  const browser = await chromium.launch(), report = [];
  try {
    for (const base of [process.env.REPUBLIC_ORIGINAL, process.env.REPUBLIC_UPSTREAM]) {
      const source = await browser.newPage(), target = await browser.newPage();
      await source.goto(at(base)); await target.goto(at(process.env.REPUBLIC_ROOT));
      for (const fixture of cases) {
        const data = await source.evaluate(({id,start,off}) => {
          ST.pf=1;
          newGame({ st:"OH",pt:"D",sd:42,nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start,se:"comp",app:{...lkRand(42,0),pid:PFL[0].i} });
          G.intro=0; for(let q=0;q<4;q++)tick(1);
          if (off>=0 || id==="former") { G.off=off; if(id==="former"){G.me.cit=0;G.me.held=1} syncSeat(); }
          if(off===1||off===2)setExec(off===1?"gov":"pres",G.me);
          G.en=null;G.foc=null;tab="Office";render();
          return saveText();
        },fixture);
        // Compare with the originating build's own reload normalization.
        const reload = async page => page.evaluate(text => {
          if (!loadText(text)) throw Error(msg);
          tab="Office";render();
          const hero=document.querySelector(".office-head,.command-office");
          return {save:saveText(),off:G.off,name:G.me.nm,quarter:G.n.q,portrait:hero.querySelector("img.pt")?.getAttribute("src"),rng:R};
        },data);
        const expected=await reload(source), observed=await reload(target);
        assert.deepEqual(observed,expected,fixture.id+" round-trip differs from originating build");
        const nav=await target.evaluate(()=>{const before=saveText();openPro(0);closeDw();return saveText()===before});
        assert.equal(nav,true,"Opening a profile must preserve the imported career");
        report.push({base:path.basename(path.dirname(base)),role:fixture.id,quarter:observed.quarter,office:observed.off,portrait:observed.portrait,saveRoundTrip:true,profileReadOnly:nav});
      }
      await source.close();await target.close();
    }
    console.log(JSON.stringify(report,null,2));
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});

