// Someone sworn into an office has that office's budget on the first day, not $0k until the next quarter.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
test("a newly elected officeholder starts with the office budget", () => {
  let checked = false;
  // Which seed wins the House race depends on the generated world, so the first seed in a range that gets there is used.
  for (let sd = 301; sd < 321 && !checked; sd++) {
    const g = load();
    g.run(`newGame({st:"OH",pt:"D",sd:${sd},nm:"QA",start:"office",age:50});G.intro=0;MN.on=0;`);
    const file = k => g.run(`(()=>{const r0=render;render=()=>{};window.confirm=()=>true;try{G.me.age0=60;G.cap=9;for(let i=0;i<8;i++)fund();cdAsk("${k}");cdFile("${k}");G.me.fav=70;G.me.nid=95;if(G.camp&&G.camp.k=="${k}")G.camp.dl=40}finally{render=r0}})()`);
    let filed = false;
    for (let q = 0; q < 40 && !checked; q++) {
      if (!filed && JSON.parse(g.run("JSON.stringify(G.camp||null)")) == null) { file("ush"); filed = !!JSON.parse(g.run("JSON.stringify(!!G.camp&&G.camp.k=='ush')")); }
      g.run("tick();G.en=null");
      const s = JSON.parse(g.run("JSON.stringify({off:G.off,bud:G.bud,ob:OFFB[4]})"));
      if (s.off === 4) { assert.equal(Math.round(s.bud), s.ob, "budget on the day of taking office: " + JSON.stringify(s)); checked = true; }
    }
  }
  assert.ok(checked, "the player reached the U.S. House");
});
