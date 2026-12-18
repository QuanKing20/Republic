const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");

test("a special election is labelled a special election, never an employer", () => {
  const g = load();
  assert.equal(g.run("SXC.spe[2]"), "Special election");
  // An unnamed kind falls back to a neutral label. Borrowing the plant-closure entry
  // put "Employer" on a state senate special election.
  assert.equal(g.run("SXC.gen[2]"), "Developing situation");
  assert.notEqual(g.run("SXC.gen[2]"), g.run("SXC.clo[2]"));
  assert.notEqual(g.run("SXC.gen[2]"), g.run("SXC.spe[2]"));
});

test("the Office desk labels a special-election file from its own kind", () => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0');
  const label = g.run("(SXC.spe||SXC.gen)[2]");
  assert.equal(label, "Special election");
  // The row renders the kind label, not the closure text.
  const html = g.run("officeStoryRow({id:1,k:'spe',t:'Special election: a vacant seat',sc:G.home,open:1,stg:0,acted:0,act:[],cast:{},d:{},log:[{q:G.n.q,t:'The governor called a special election.'}]})");
  assert.match(html, /Special election/, "the row names the kind");
  assert.doesNotMatch(html, />Employer</, "the row must not borrow the employer label");
});
