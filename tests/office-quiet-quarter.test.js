// A quiet quarter used to leave the Office desk as a large empty card. The independent
// audit named that composition directly ("remove unnecessary cards, empty space"), so a
// member now sees the chamber's real business instead: committees, bills in motion, the
// majority and the next election. A citizen, who holds no seat, keeps the career path.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");

const seatMember = (g, setup = "") => {
  g.run('newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",start:"office"})');
  g.run("G.intro=0;G.inbox=[];G.cap=4" + (setup ? ";" + setup : ""));
  // Nothing on the desk and no open situation in the player's state.
  g.run("G.sx.st=(G.sx.st||[]).filter(s=>s.sc!==G.home)");
  return g;
};

test("a member with nothing pending sees what the chamber is doing, not an empty card", () => {
  const g = seatMember(load());
  const W = JSON.parse(g.run("JSON.stringify(officeWork())"));
  assert.equal(W.total, 0, "the fixture really has an empty desk");
  const h = g.run("officeDeskH(officeWork())");
  assert.match(h, /is doing/, "the panel is a briefing on the chamber");
  assert.match(h, /Your committees/, "it names the seats the member holds");
  assert.match(h, /Moving in the chamber/, "it lists the chamber's live business");
  assert.match(h, /majority,/, "it states who controls the chamber");
  assert.doesNotMatch(h, /Nothing needs a decision this quarter/, "the empty card is gone");
  assert.match(h, /tab='Legislature'/, "the briefing leads into the chamber");
});

test("the briefing reads the real model: a committee seat and a majority are facts, not copy", () => {
  const g = seatMember(load());
  const seat = JSON.parse(g.run("JSON.stringify((G.cm[pch()]||[]).filter(c=>(c.mem||[]).includes(0)).map(c=>c.nm))"));
  const h = g.run("officeDeskH(officeWork())");
  if (seat.length) assert.ok(h.includes(seat[0]), "a seat the member actually holds is named");
  else assert.match(h, /No committee seat yet/, "without a seat it says so plainly");
  const maj = g.run("(G.ld[pch()]||{}).maj||''");
  assert.ok(["D", "R"].includes(maj), "the fixture has a chamber majority");
  assert.match(h, new RegExp(maj === "D" ? "Democratic|Democratic" : "majority"));
});

test("a citizen holding no seat gets no chamber briefing", () => {
  const c = load();
  c.run('newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Cal",start:"citizen"})');
  c.run("G.intro=0;G.inbox=[];G.sx.st=(G.sx.st||[]).filter(s=>s.sc!==G.home)");
  assert.equal(c.run("pch()"), null, "a citizen sits in no chamber");
  assert.equal(JSON.parse(c.run("JSON.stringify(officeWork().total)")), 0, "the citizen desk is empty too");
  const h = c.run("officeDeskH(officeWork())");
  assert.doesNotMatch(h, /Your committees/);
  assert.match(h, /Nothing needs a decision/, "without a seat the desk stays a plain status line");
});

test("the briefing appears for a federal member too", () => {
  const g = seatMember(load(), "G.off=4;syncSeat()");
  const h = g.run("officeDeskH(officeWork())");
  assert.match(h, /is doing/);
  assert.match(h, /U\.S\. House|House/);
});
