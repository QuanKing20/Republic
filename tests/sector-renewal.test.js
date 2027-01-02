const test = require("node:test");
const assert = require("node:assert/strict");
const {newGame} = require("./desktop-hourly-harness");

for (const program of ["train", "tax"]) {
  test(program + " renewal quotes the current price and charges it once after reload", () => {
    const {run} = newGame("MI", "D", 721);
    run('G.off=1; syncSeat(); G.n.q=25; indTick(); let t=G.sx.st.find(s=>s.k==="sec"); G.S.MI.res=2000; sxAsk(t,0); let initial=sxRes("MI")');
    assert.ok(run('sxDo(t.id,"'+program+'")'));
    const first = run('initial-sxRes("MI")');
    assert.ok(run('loadText(JSON.stringify({G,R,v:SAVE_VER}))'));
    run('t=G.sx.st.find(s=>s.id===t.id); G.n.q+=4; STY.sec.step(t); let price=secM(t.d)');
    if (program === "train") assert.ok(first < run("price"));
    const quote = run('STY.sec.ask(t)');
    assert.ok(quote.why.includes(run("sxM(price)")), quote.why);
    assert.ok(quote.opts.find(o=>o.id==="ext").l.includes(run("sxM(price)")));
    assert.ok(run('G.S.MI.res=(price-1)/G.S.MI.pop; STY.sec.ask(t).opts.find(o=>o.id==="ext").lock'));
    run('G.S.MI.res=(price+1)/G.S.MI.pop; sxAsk(t,0); let before=sxRes("MI")');
    assert.ok(run('sxDo(t.id,"ext")'));
    assert.equal(run('sxDo(t.id,"ext")'), "");
    assert.ok(run('Math.abs(before-sxRes("MI")-price)<1e-7'));
  });
}
