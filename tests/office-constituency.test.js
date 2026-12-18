// The review asked whether the presidential constituency panel was showing district-style
// economics and politics. It was: the whole-nation record carried a district archetype's
// income index, its industry label and its drift, so a president read "Competitive: evenly
// split; drifting Democratic" and "incomes at the national average". A state or national
// office now reads the figures its own level of government keeps, and the district panel is
// unchanged.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");

const game = () => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",start:"office"})');
  g.run("G.intro=0;G.inbox=[]");
  return g;
};

test("the president answers to the country, not to a district archetype", () => {
  const g = game();
  g.run("G.off=2;syncSeat();setExec('pres',G.me);refreshDist();");
  const h = g.run("distH()");
  assert.match(h, /Your constituency: the whole nation/, "the panel names the whole country");
  assert.doesNotMatch(h, /Competitive:|Safe:|Leaning:/, "a district competitiveness rating is not applied to the nation");
  assert.doesNotMatch(h, /drifting Democratic|drifting Republican|politically stable/, "district archetype drift is not the nation's politics");
  assert.doesNotMatch(h, /district in Ohio/, "the nation is not described as a district");
  assert.match(h, /states lean Democratic/, "the panel reports the states' real partisan lean");
  assert.match(h, /Unemployment [\d.]+%/, "the panel reports the national economy");
  assert.match(h, /average pay \$[\d.]+k/, "the panel reports real pay, not an index");
});

test("a governor reads the state's own unemployment, pay and legislature", () => {
  const g = game();
  g.run("G.off=1;syncSeat();setExec('gov',G.me);refreshDist();");
  const h = g.run("distH()");
  assert.match(h, /Your constituency: all of Ohio/, "the state is the constituency");
  assert.doesNotMatch(h, /drifting Democratic|drifting Republican|politically stable/, "a district trend is not the state's politics");
  assert.match(h, /the legislature is held by the |is held by the (Democrats|Republicans)/, "the chamber the governor faces is stated");
  assert.match(h, /Unemployment [\d.]+%, (above|below) the national/, "the state's economy is compared with the nation");
  assert.match(h, /average pay \$[\d.]+k/, "real pay is reported");
});

test("a member still reads a district: competitiveness, industry and drift", () => {
  const g = game();
  g.run("G.off=0;syncSeat();refreshDist();");
  const h = g.run("distH()");
  assert.match(h, /Your district: /, "a member's panel is still the district");
  assert.match(h, /(Safe|Leaning|Competitive): /, "district competitiveness still leads the politics row");
  assert.match(h, /incomes (at|[\d]+% (above|below))/, "the district income index is still reported");
});

test("the nomination sheet names the arithmetic, the experience and whose agenda it is", () => {
  const g = game();
  g.run("G.off=2;syncSeat();setExec('pres',G.me);if(!G.ex)exInit();G.ex.nom=[];const a=ags('F')[0];a.head=null;openNom('F',a);");
  const h = g.run("officeExecDeskH()");
  assert.match(h, /has \d+ members and it takes \d+ votes to confirm/, "the confirmation arithmetic is stated");
  assert.match(h, /years in public life/, "each hopeful's experience is stated");
  assert.match(h, /politically close to you|from the other party’s wing|to your (left|right)/, "each hopeful's agenda is stated against the player's");
  assert.match(h, /onclick="xNom\(\d+,\d+\)"/, "the sheet nominates from the desk itself");
  assert.doesNotMatch(h, /Open the Executive tab/);
});

test("a vacancy names the department's real condition and a real act", () => {
  const g = game();
  g.run("G.off=2;syncSeat();setExec('pres',G.me);if(!G.ex)exInit();G.ex.nom=[];const a=ags('F')[0];a.head=null;");
  const h = g.run("officeExecDeskH()");
  assert.match(h, /has no confirmed head/, "the vacancy is named as a vacancy");
  assert.match(h, /Performance is \d+\/100 with \d+% of the staff it needs/, "the department's real condition is shown");
  assert.match(h, /officeNameHead\('F','\w+'\)/, "the control performs the act through the real helper");
});
