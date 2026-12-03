// Milestone 15: roll-call procedure (Yea/Nay/Present/Not Voting), names and appearance presets in character creation.
const test = require("node:test"), assert = require("node:assert/strict"), { load, newGame } = require("./harness");
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const R = (y, n, p, len) => `{y:${y},n:${n},p:${p},M:{length:${len}}}`;

test("M15 passage rules: Congress needs a quorum and Yeas over Nays; states need a majority of members elected", () => {
  const g = load();
  // federal House (435): Present counts for the quorum but not for either side
  assert.equal(g.run(`carried('USH',${R(200, 190, 0, 435)})`), true, "a plurality of those voting carries once a quorum is present");
  assert.equal(g.run(`carried('USH',${R(200, 200, 0, 435)})`), false, "a tie fails");
  assert.equal(g.run(`carried('USH',${R(100, 90, 0, 435)})`), false, "no quorum (190 present of 435) means no valid vote");
  assert.equal(g.run(`carried('USH',${R(100, 90, 130, 435)})`), true, "Present votes count toward the quorum");
  assert.equal(g.run(`carried('USH',${R(150, 148, 120, 435)})`), true, "Present votes neither help nor hurt the majority");
  // state chamber (100 members): a majority of ALL members elected
  assert.equal(g.run(`carried('SH',${R(51, 40, 0, 100)})`), true);
  assert.equal(g.run(`carried('SH',${R(50, 30, 0, 100)})`), false, "Yeas short of a majority of the membership fail even with few Nays");
  assert.equal(g.run(`carried('SH',${R(50, 20, 30, 100)})`), false, "a Present vote works like a Nay in a state chamber");
});

test("M15 cloture and override thresholds", () => {
  const g = load();
  assert.equal(g.run(`overrides('USH',${R(290, 145, 0, 435)})`), true, "two thirds of those voting overrides a veto");
  assert.equal(g.run(`overrides('USH',${R(289, 146, 0, 435)})`), false);
  assert.equal(g.run(`overrides('USH',${R(280, 100, 40, 435)})`), true, "Present votes are not counted against an override of those voting");
  assert.equal(g.run(`overrides('SH',${R(67, 20, 0, 100)})`), true, "two thirds of members elected in a state chamber");
  assert.equal(g.run(`overrides('SH',${R(66, 10, 0, 100)})`), false, "absences do not lower the state threshold");
});

test("M15 every member of a chamber is recorded exactly once on every roll call", () => {
  const g = newGame("OH", "D", 11);
  g.run("G.off=4;syncSeat()");
  const r = J(g, `(()=>{const b={id:900001,t:"Test",sp:{id:0,p:G.me.p},p:[],i:0,cmt:{},ver:{},rc:[]};const out=[];for(const ch of ["SH","SS","USH","USS"]){const M=members(ch),c=chamberVote(b,ch,[],"passage");out.push({ch,len:M.length,s:c.y+c.n+c.p+c.nv,codes:M.every(m=>[0,1,2,3].includes(m.v)),y:c.y,n:c.n})}return out})()`);
  for (const o of r) { assert.equal(o.s, o.len, o.ch + " tally covers the full membership"); assert.ok(o.codes, o.ch + " every member has a code"); }
});

test("M15 absences are real but rare, and attendance never consumes the random stream", () => {
  const g = newGame("TX", "R", 21);
  const a = J(g, `(()=>{const b={id:900002,t:"Test",sp:{id:0,p:G.me.p},p:[],i:0,cmt:{},ver:{},rc:[]},M=members("USH");const c=chamberVote(b,"USH",[],"passage");return{nv:c.nv,p:c.p,len:M.length}})()`);
  assert.ok(a.nv < a.len * 0.12, "no more than about a tenth of the House is absent");
  const s0 = g.run("R"); g.run(`chamberVote({id:900003,t:"T",sp:{id:0,p:G.me.p},p:[],i:0,cmt:{},ver:{},rc:[]},"USH",[],"passage")`);
  assert.equal(g.run("R"), s0, "voting uses deterministic hashes, not rnd()");
});

test("M15 the player can vote Present and it is recorded as Present", () => {
  const g = newGame("OH", "D", 12);
  const r = J(g, `(()=>{const b={id:900004,t:"Test",sp:{id:1,p:"R"},p:[],i:0,cmt:{},ver:{},rc:[]};G.act["v"+b.id]=2;const M=members(G.ch||"SH");const c=chamberVote(b,"SH",[],"passage");const me=M.find(m=>m.P);return{v:me?me.v:null,p:c.p}})()`);
  assert.equal(r.v, 2, "the player's seat is marked Present");
  assert.ok(r.p >= 1);
});

test("M15 name suggestions follow the chosen presentation and never fail", () => {
  const g = load();
  for (const gp of [0, 1, 2]) {
    const names = J(g, `Array.from({length:60},(_,k)=>rndName(${gp},k))`);
    assert.ok(names.every(n => /^[A-Z][\w'’.-]+ [A-Z][\w'’.-]+/.test(n)), "well-formed names for presentation " + gp);
    assert.ok(new Set(names).size > 30, "variety for presentation " + gp);
    const firsts = new Set(names.map(n => n.split(" ")[0]));
    if (gp == 0) assert.ok(!J(g, `[...FEMN].length`) || [...firsts].every(f => J(g, `FEMN.has(${JSON.stringify(f)})`)), "feminine pool only");
    if (gp == 2) assert.ok([...firsts].every(f => J(g, `MALN.has(${JSON.stringify(f)})`)), "masculine pool only");
    if (gp == 1) assert.ok([...firsts].every(f => !J(g, `FEMN.has(${JSON.stringify(f)})||MALN.has(${JSON.stringify(f)})`)), "neutral pool avoids gendered names");
  }
});

test("M15 appearance presets: presentation sets matching defaults, features stay editable, skin and eyes are kept", () => {
  const g = load();
  g.run("NG.app=lkRand(5,0);ngA('sk',6);ngA('eyes',3)");
  const keep = J(g, "({sk:NG.app.sk,eyes:NG.app.eyes,hairC:NG.app.hairC})");
  for (const gp of [0, 2, 1]) {
    g.run(`ngA('g',${gp})`);
    const a = J(g, "NG.app"), p = J(g, `LK.presets[${gp}][0]`);
    assert.equal(a.g, gp); assert.equal(a.hair, p.hair, "the first preset look is applied"); assert.equal(a.cloth, p.cloth);
    assert.equal(a.sk, keep.sk, "skin tone is never changed by a preset"); assert.equal(a.eyes, keep.eyes); assert.equal(a.hairC, keep.hairC);
  }
  g.run("ngPreset(2)"); const h2 = g.run("NG.app.hair"); g.run("ngA('hair',1)"); assert.equal(g.run("NG.app.hair"), 1, "features can still be changed after a preset");
  assert.notEqual(h2, undefined);
  assert.equal(g.run("NG.app.g"), 1, "changing one feature does not change the presentation");
  g.run("ngPreset(-1)"); assert.ok(g.run("typeof NG.app.hair") == "number", "presets wrap around instead of failing");
});

test("M15 portraits of the three presentations differ visibly", () => {
  const g = load();
  const svg = gp => g.run(`lkSvg({...lkRand(9,0),g:${gp},...LK.presets[${gp}][0]},80)`);
  const a = svg(0), b = svg(1), c = svg(2);
  assert.ok(a != b && b != c && a != c);
  for (const s of [a, b, c]) assert.ok(s.startsWith("<svg") && !/NaN|undefined/.test(s));
});

test("M15 voting records store Present and Not Voting", () => {
  const g = newGame("OH", "D", 13);
  const r = J(g, `(()=>{const m={...members("SH").find(x=>!x.P),vr:[]},b={id:7};m.v=2;recVote([m],b,new Set());m.v=3;recVote([m],b,new Set());m.v=0;recVote([m],b,new Set());m.v=1;recVote([m],b,new Set([m.id]));return m.vr.map(x=>x[2])})()`);
  assert.deepEqual(r, [2, 3, 0, 1]);
});
