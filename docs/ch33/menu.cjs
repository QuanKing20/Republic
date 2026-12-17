"use strict";
// Separate menu-only diagnostic. No career is started and no host clock is changed.
const assert=require("node:assert/strict");
const adapter=require("../../tools/qa/ch32/adapter.cjs");
const g=adapter.loadVM(require("../../tests/harness").load);
const install=require("./cache.cjs");
const counts={};
for(let ms=0;ms<256;ms++){
 g.ctx.Date={now:()=>ms};
 g.ctx.Math=Object.assign(Object.create(Math),require("../../tools/qa/ch32/math.cjs"));
 const stats=install(g.ctx.Math,4096);
 assert.equal(g.run("NGD().seed0"),ms+13);
 assert.equal(stats.sin.hits,0);
 counts[stats.sin.calls]=(counts[stats.sin.calls]||0)+1;
}
console.log(JSON.stringify(counts));
