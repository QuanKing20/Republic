// The unemployment explanation lists only the terms that move the number: no "-0.0 from weak investment" or "+0.0 from disasters".
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
test("zero terms are not printed in the unemployment explanation", () => {
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:21,nm:"QA",start:"office",age:40});G.intro=0;MN.on=0;tick();`);
  const calm = g.run(`(()=>{const s=G.S[G.home];s.inv=1;s.sh=0;stepS(s);return s.why.u})()`);
  assert.doesNotMatch(calm, /-?\+?0\.0 from/);
  assert.doesNotMatch(calm, /weak investment|disasters/);
  assert.match(calm, /^Target [\d.]+% = structural /);
  const hit = g.run(`(()=>{const s=G.S[G.home];s.inv=.8;s.sh=1.5;stepS(s);return s.why.u})()`);
  assert.match(hit, /from weak investment/);
});
