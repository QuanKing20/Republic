// A project's political memories are recorded when it actually opens, never when the opening is merely planned.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness.js");
const start = () => { const g = load(); g.run("newGame({st:'OH',pt:'D',sd:3,nm:'Project QA',ix:-40,start:'citizen',pri:['edu'],se:'comp'});render=function(){}"); return g };
const setup = (g, choice) => g.run(`(()=>{const s=STY.prj.mk('edu');s.stg=3;const inc=G.leg.find(m=>!m.P);s.d.inc=inc.id;s.d.q=3;G.cap=3;const before=(inc.mem||[]).length;STY.prj.act(s,'${choice}');return {sid:s.id,mid:inc.id,before,after:(inc.mem||[]).length}})()`);
test("inviting an official to share the stage records nothing until the project opens", () => {
  const g = start(); const r = setup(g, "share"); assert.equal(r.after, r.before, "no memory yet: nothing has been opened");
  g.run(`(()=>{const s=G.sx.st.find(x=>x.id==${r.sid});const R=rnd;rnd=function(){return 0};try{STY.prj.finish(s)}finally{rnd=R}})()`);
  assert.ok(g.run(`who(${r.mid}).mem.some(e=>/shared the stage/.test(e.t))`), "the memory is recorded when the project opens");
});
test("if the project stalls, the opening invitation leaves no ribbon-cutting memory", () => {
  const g = start(); const r = setup(g, "share");
  g.run(`(()=>{const s=G.sx.st.find(x=>x.id==${r.sid});const R=rnd;rnd=function(){return .999};try{STY.prj.finish(s)}finally{rnd=R}})()`);
  assert.equal(g.run(`(who(${r.mid}).mem||[]).some(e=>/shared the stage|without them/.test(e.t))`), false);
  assert.match(g.run(`G.sx.st.find(x=>x.id==${r.sid}).log.map(l=>l.t).join(' ')`), /stalled/);
});
test("holding the opening alone also records its slight only when it happens", () => {
  const g = start(); const r = setup(g, "own"); assert.equal(r.after, r.before);
  g.run(`(()=>{const s=G.sx.st.find(x=>x.id==${r.sid});const R=rnd;rnd=function(){return 0};try{STY.prj.finish(s)}finally{rnd=R}})()`);
  assert.ok(g.run(`who(${r.mid}).mem.some(e=>/without them/.test(e.t))`));
});
