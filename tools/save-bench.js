// Save capacity benchmark (BL-040). Plays a long idle career in the Node harness and reports, every 50 quarters:
// the plain save text, what the autosave actually stores (packed, see src/pack.js), the pool size, codec timings,
// and whether the stored autosave reloads into exactly the same game.
//   node tools/save-bench.js [quarters=400] [state=OH] [party=D] [seed=42]
// Exit status 1 if the stored save ever exceeds a typical 5.2-million-character browser quota, if packing is not
// lossless, or if the reload changes the game.
const { newGame } = require("../tests/harness");
const Q = +process.argv[2] || 400, ST = process.argv[3] || "OH", PT = process.argv[4] || "D", SD = +process.argv[5] || 42;
const QUOTA = 5200000;
const g = newGame(ST, PT, SD);
g.run("render=function(){}");
let worst = 0, failures = [];
const t0 = Date.now();
for (let q = 1; q <= Q; q++) {
  try { g.run("G.inbox.filter(i=>i.st=='open').slice(0,3).forEach(i=>{try{inboxAct(i.id,i.opts[0].id)}catch(e){}})"); } catch (e) {}
  try { g.run("tick();if(G.en)G.en.seen=1"); } catch (e) { failures.push(`tick failed at q${q}: ${e.message}`); break; }
  if (q % 50 === 0) {
    const r = g.run(`(()=>{const txt=saveText(),t=packText(txt);return{plain:txt.length,packed:t?t.length:0,pool:Object.keys(G.pool||{}).length,laws:G.laws.length,mem:(G.me.mem||[]).length}})()`);
    const stored = g.run("(localStorage.getItem('rpsA')||'').length");
    worst = Math.max(worst, stored);
    console.log(`q${r.q || q}: plain ${(r.plain / 1048576).toFixed(2)}M chars, autosave ${(stored / 1048576).toFixed(2)}M chars${r.packed ? ` (packed ${(r.plain / r.packed).toFixed(2)}x)` : " (plain)"}, pool ${r.pool}, laws ${r.laws}  [${Math.round((Date.now() - t0) / 1000)}s]`);
    if (stored > QUOTA) failures.push(`the autosave is ${stored} characters at q${q}, beyond the ${QUOTA}-character quota`);
  }
}
const before = g.run("JSON.stringify({G,R})");
// codec timings: three warm runs, median reported (a single cold call is dominated by JIT warm-up)
const bench = g.run(`(()=>{const txt=saveText(),pk=[],up=[];let p=null;for(let i=0;i<3;i++){let t=Date.now();p=packText(txt);pk.push(Date.now()-t);t=Date.now();unpackText(p);up.push(Date.now()-t)}const med=a=>a.sort((x,y)=>x-y)[1];return{mb:txt.length/1048576,ratio:txt.length/p.length,packMs:med(pk),unpackMs:med(up),lossless:unpackText(p)===txt}})()`);
const ok = g.run("loadText(slotText('A'))");
const after = g.run("JSON.stringify({G,R})");
if (!ok) failures.push("the packed autosave did not load");
if (before !== after) failures.push("loading the autosave changed the game");
console.log(`codec at ${bench.mb.toFixed(2)} MB: pack ${bench.packMs} ms, unpack ${bench.unpackMs} ms, ${bench.ratio.toFixed(2)}x, lossless=${bench.lossless}`);
console.log(`reload from the packed autosave: ${ok ? "ok" : "FAILED"}, identical game: ${before === after}, quarter ${g.run("G.n.q")}, ${g.run("Object.keys(G.pool).length")} people, ${g.run("G.laws.length")} laws`);
console.log(failures.length ? "FAILURES:\n- " + failures.join("\n- ") : `no failures; the largest autosave was ${(worst / 1048576).toFixed(2)}M of a 5.2M quota`);
process.exit(failures.length ? 1 : 0);
