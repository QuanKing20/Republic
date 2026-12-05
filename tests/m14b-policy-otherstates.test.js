const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const { idle, J, asGov, SH, snap, erun1, erun } = require("./m14b-helpers.js");

test("M14b other states pass real energy laws and the lawbook says so; unmodeled areas stay resolutions", () => {
  const g = newGame("OH", "D", 11); idle(g, 120);
  const r = J(g, `(()=>{const o={laws:0,real:0,stmtEnv:0,names:{}};for(const st in G.al.lb)for(const e of G.al.lb[st]){if(e.a!="env")continue;if(e.r=="statement")o.stmtEnv++;if((e.r=="signed"||e.r=="override")&&e.st=="active"){o.laws++;o.names[e.t]=(o.names[e.t]||0)+1;if(e.lid&&G.S[st].laws.some(l=>l.id==e.lid))o.real++}}return o})()`);
  assert.ok(r.laws >= 3, "legislatures enact environment and energy laws: " + JSON.stringify(r));
  assert.equal(r.real, r.laws, "each is a real law in that state's law list");
  assert.equal(r.stmtEnv, 0, "energy is a real lever now, never a non-binding resolution");
});
