const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const { idle, J, asGov, SH, snap, erun1, erun } = require("./m14b-helpers.js");

test("M14b contrasting policies on identical seeded worlds do different, understandable things", () => {
  const base = erun(null, 60), carbon = erun(`[{t:"ctax",d:50}]`, 60), rps = erun(`[{t:"erps",pct:60,yr:2040,clean:false}]`, 60), coal = erun(`[{t:"estd",kind:"coal",yr:2034}]`, 60);
  assert.ok(carbon.coal < base.coal - .08, `a carbon price squeezes coal out: ${carbon.coal} vs ${base.coal}`);
  assert.ok(carbon.p > base.p + .4, `and raises prices: ${carbon.p} vs ${base.p}`);
  assert.ok(carbon.co2 < base.co2 * .85, `and cuts emissions: ${carbon.co2} vs ${base.co2}`);
  assert.ok(rps.ren > base.ren + .1, `a renewable standard builds wind and solar: ${rps.ren} vs ${base.ren}`);
  assert.ok(coal.coal < .01 && base.coal > .05, `a coal deadline ends coal burning: ${coal.coal} vs ${base.coal}`);
  assert.ok(coal.minrm < base.minrm - .02, `and the transition squeezes reliability on the way: min reserve ${coal.minrm} vs ${base.minrm}`);
  assert.ok(Math.abs(base.cap - carbon.cap) / base.cap < .5, "capacity numbers stay physical");
});

test("M14b other states pass real energy laws and the lawbook says so; unmodeled areas stay resolutions", () => {
  const g = newGame("OH", "D", 11); idle(g, 120);
  const r = J(g, `(()=>{const o={laws:0,real:0,stmtEnv:0,names:{}};for(const st in G.al.lb)for(const e of G.al.lb[st]){if(e.a!="env")continue;if(e.r=="statement")o.stmtEnv++;if((e.r=="signed"||e.r=="override")&&e.st=="active"){o.laws++;o.names[e.t]=(o.names[e.t]||0)+1;if(e.lid&&G.S[st].laws.some(l=>l.id==e.lid))o.real++}}return o})()`);
  assert.ok(r.laws >= 3, "legislatures enact environment and energy laws: " + JSON.stringify(r));
  assert.equal(r.real, r.laws, "each is a real law in that state's law list");
  assert.equal(r.stmtEnv, 0, "energy is a real lever now, never a non-binding resolution");
});

test("M14b other states' laws are challenged in court: some are struck down, some upheld, each really changes the lawbook", () => {
  const g = newGame("OH", "D", 11); idle(g, 160);
  const r = J(g, `(()=>{const o={up:0,st:0,badSt:0,live:0,ev:0};for(const st in G.al.lb)for(const e of G.al.lb[st]){if(!e.ch)continue;if(e.ch.r=="upheld"){o.up++;if(e.st!="active"&&e.st!="repealed")o.badSt++}else{o.st++;if(e.st!="struck"||G.S[st].laws.some(l=>l.id==e.lid&&l.st!="repealed"))o.badSt++}}
    o.ev=[...(G.al.ev||[]),...(G.al.arc||[])].filter(x=>/sue over/.test(x.t||"")).length;return o})()`);
  assert.ok(r.st >= 1 && r.up >= 1, "both outcomes occur over fifteen years: " + JSON.stringify(r));
  assert.equal(r.badSt, 0, "a struck-down law is really repealed in that state; an upheld one stays");
  assert.ok(r.ev >= r.st, "every landmark ruling is in the almanac: " + JSON.stringify(r));
});
