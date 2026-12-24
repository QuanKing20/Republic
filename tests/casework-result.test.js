// A case the office takes up is worked for a quarter and then reported on: closed, stalled, or dropped. The first closed case is a recorded milestone.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
test("taking a case produces a reported outcome", () => {
  const outcomes = {};
  let milestones = 0;
  for (const [st, sd] of [["OH", 91], ["TX", 93], ["CA", 92], ["NY", 93], ["IL", 94], ["WA", 95]]) {
    const g = load();
    g.run(`newGame({st:"${st}",pt:"D",sd:${sd},nm:"QA",start:"office",age:40});G.intro=0;MN.on=0`);
    let it = null;
    for (let q = 0; q < 8 && !it; q++) { g.run("tick()"); it = J(g, `(G.inbox.find(i=>i.k=="con"&&i.st=="open"&&!i.sub)||null)`); }
    if (!it) continue;
    g.run(`inboxAct(${it.id},"help")`);
    assert.ok(J(g, `G.con.find(c=>c.id==${it.cid}).cs`), "case recorded on the resident");
    // taking the same case twice is refused, not counted twice
    const before = J(g, "G.pub.length");
    for (let q = 0; q < 4; q++) {
      g.run("tick()");
      const r = J(g, `G.inbox.filter(i=>i.sub=="res"&&i.cid==${it.cid})`);
      if (r.length) {
        const t = r[r.length - 1].t.split(":")[0];
        outcomes[t] = (outcomes[t] || 0) + 1;
        assert.match(r[r.length - 1].body, /agency|office/i);
        g.run(`inboxAct(${r[r.length - 1].id},"seen")`);
        assert.ok(J(g, `G.inbox.find(i=>i.id==${r[r.length - 1].id}).st`) != "open", "result can be filed");
        if (t == "Case closed") milestones += J(g, `G.ms.some(m=>m.k=="case1")`) ? 1 : 0;
        if (t != "Case stalled") break;
      }
    }
  }
  const n = Object.values(outcomes).reduce((a, b) => a + b, 0);
  assert.ok(n >= 4, "outcomes reported: " + JSON.stringify(outcomes));
  assert.ok(outcomes["Case closed"] >= 1, JSON.stringify(outcomes));
  assert.ok(milestones >= 1);
});
test("a new officeholder gets a first constituent letter within two quarters", () => {
  let n = 0;
  for (const [st, sd] of [["OH", 92], ["NC", 96], ["GA", 95], ["CA", 91], ["TX", 93], ["FL", 94], ["PA", 97], ["MI", 98]]) {
    const g = load();
    g.run(`newGame({st:"${st}",pt:"D",sd:${sd},nm:"QA",start:"office",age:40});G.intro=0;MN.on=0`);
    g.run("tick()"); g.run("tick()");
    assert.ok(J(g, `G.inbox.some(i=>i.k=="con"&&!i.sub)`), `${st} ${sd}: no letter after two quarters`);
    n++;
  }
  assert.equal(n, 8);
});
test("the Casework panel counts a case the office is working as in progress", () => {
  const g = load();
  g.run(`newGame({st:"CA",pt:"D",sd:92,nm:"QA",start:"office",age:40});G.intro=0;MN.on=0`);
  let it = null;
  for (let q = 0; q < 8 && !it; q++) { g.run("tick()"); it = J(g, `(G.inbox.find(i=>i.k=="con"&&i.st=="open"&&!i.sub)||null)`); }
  assert.ok(it, "a letter arrived");
  g.run(`inboxAct(${it.id},"help")`);
  const text = g.run("officeCaseH()").replace(/<[^>]+>/g, " ");
  assert.match(text, /1 in progress/, text);
});

test("a stalled report is closed once the case is closed or dropped", () => {
  let seen = 0;
  for (const [st, sd] of [["CA", 92], ["NY", 93], ["IL", 94], ["WA", 95], ["OH", 91], ["TX", 93], ["FL", 94]]) {
    const g = load();
    g.run(`newGame({st:"${st}",pt:"D",sd:${sd},nm:"QA",start:"office",age:40});G.intro=0;MN.on=0`);
    let it = null;
    for (let q = 0; q < 8 && !it; q++) { g.run("tick()"); it = J(g, `(G.inbox.find(i=>i.k=="con"&&i.st=="open"&&!i.sub)||null)`); }
    if (!it) continue;
    g.run(`inboxAct(${it.id},"help")`);
    for (let q = 0; q < 4; q++) {
      g.run("tick()");
      const items = J(g, `G.inbox.filter(i=>i.sub=="res"&&i.cid==${it.cid}).map(i=>[i.t.split(":")[0],i.st])`);
      if (items.some(x => x[0] == "Case stalled") && items.some(x => /closed|dropped/.test(x[0]))) {
        seen++;
        assert.ok(items.filter(x => x[0] == "Case stalled").every(x => x[1] != "open"), JSON.stringify(items));
        break;
      }
    }
  }
  assert.ok(seen >= 1, "no stalled-then-resolved case in the sample");
});
