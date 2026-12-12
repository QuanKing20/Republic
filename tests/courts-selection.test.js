const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");

test("Courts: state court size and selection method come from the published table", () => {
  for (const [st, n, k] of [["OH", 7, "P"], ["WA", 9, "N"], ["DE", 5, "G"], ["AK", 5, "M"], ["AL", 9, "P"], ["VA", 7, "L"]]) {
    const g = newGame(st, "D", 5);
    assert.equal(g.run(`ctSel("S").n`), n, st + " size");
    assert.equal(g.run(`ctSel("S").k`), k, st + " method");
    assert.equal(g.run(`G.ct.sc.S.length`), n, st + " seated bench");
  }
  assert.equal(newGame("OH", "D", 5).run(`ctSel("F").n`), 9);
});

test("Courts: elected and Missouri-plan states fill seats without a Senate vote; confirmation states still vote", () => {
  const ohio = newGame("OH", "R", 7), del = newGame("DE", "D", 7);
  assert.equal(ohio.run("ctNoConf('S')"), true);
  assert.equal(del.run("ctNoConf('S')"), false);
  assert.equal(ohio.run("cfV({id:1,p:'R',ideo:.3,ph:.3},'S',true).nc"), 1);
  assert.equal(del.run("cfV({id:1,p:'R',ideo:.3,ph:.3},'S',true).nc"), undefined);
  assert.equal(ohio.run("ctNoConf('F')"), false, "the Supreme Court always needs the Senate");
});

test("Courts: a justice at the mandatory retirement age leaves the bench; a younger one does not", () => {
  const g = newGame("OH", "D", 9);
  g.run("const ids=G.ct.sc.S.filter(Boolean);G.__old=ids[0];G.__young=ids[1];who(G.__old).age0=70-Math.floor((G.n.q-who(G.__old).qj)/4);who(G.__young).age0=45-Math.floor((G.n.q-who(G.__young).qj)/4);ctBench()");
  assert.equal(g.run("who(G.__old).out&&who(G.__old).out.how"), "retired", "age 70 in Ohio forces retirement");
  assert.ok(!g.run("who(G.__young).out"), "a 45-year-old stays");
});

test("Courts: voters remove ideological outliers far more often than mainstream justices (negative control)", () => {
  const rate = ph => {
    let lost = 0;
    for (let sd = 1; sd <= 40; sd++) {
      const g = newGame("OH", "D", sd);
      lost += g.run(`(()=>{const j=who(G.ct.sc.S.find(Boolean));j.ph=${ph};const t=ctSel("S").term*4;G.n.q=j.qj+t;ctVoters(G.ct,G.n.q);return j.out&&j.out.how=="defeated"?1:0})()`);
    }
    return lost;
  };
  const lean = JSON.parse(JSON.stringify(newGame("OH", "D", 1).run("h0().lean")));
  const far = rate(lean > 0 ? 1 : -1), mid = rate(lean > 0 ? -lean / 60 : -lean / 60);
  assert.ok(far > mid + 3, `outliers lose more: far ${far} vs mainstream ${mid}`);
  assert.ok(mid <= 6, "mainstream justices are rarely removed: " + mid);
});

test("Courts: a confirmation state still states the Senate votes a nominee needs", () => {
  const g = newGame("DE", "D", 7);
  g.run("render=function(){};G.off=1;syncSeat();setExec('gov',G.me);G.ct.sc.S[2]=null;G.ct.vac=[{lv:'S',i:2,q:G.n.q-9}];ctBench()");
  const body = g.run("G.ex.nom.filter(n=>n.jud&&n.l=='S')[0]?1:0");
  assert.equal(body, 1, "a nomination is prepared");
  assert.match(g.run("JSON.stringify(G.inbox||[])")+g.run("vCt()"), /State Senate has \d+ members and \d+ votes confirm/);
});
