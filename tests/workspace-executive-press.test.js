// U1 batch: the Executive workspace opens with one live administration strip, and the Press wire is a feed of
// distinct filings. Both replaced duplicate presentation — a painted scene shown twice, and wire items reprinted
// in the lead column — so these tests assert the duplicates are gone and the numbers are the state's own.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");

const pres = (seed = 61) => {
  const g = newGame("OH", "D", seed);
  g.run("render=function(){};lbills=function(){};scandal=function(){};G.bills=[];G.off=2;syncSeat();setExec('pres',G.me);tab='Executive'");
  return g;
};
// read one fact out of the rendered strip, by its label
const fact = (h, label) => {
  const m = h.match(new RegExp('<button class="kp admin-fact[^"]*"[^>]*><small>' + label + '</small><b>(\\d+)</b>', "i"));
  return m ? +m[1] : null;
};

test("the Executive tab paints its scene once, then a single administration strip", () => {
  const g = pres();
  const h = g.run("vX()");
  assert.equal((h.match(/class="xhero"/g) || []).length, 0, "the banner already carries the painted scene");
  assert.match(h, /class="c admin-strip"/);
  assert.doesNotMatch(h, /Administration priorities/, "the four-card brief that restated the counts was removed");
  assert.equal(g.run("banner(0)").match(/class="scene"/g).length, 1, "the screen's one banner is still there");
});

test("every count in the strip is the state's own count", () => {
  const g = pres(62);
  const h = g.run("vX()");
  assert.equal(fact(h, "Decisions waiting"), g.run("openI().filter(i=>i.k==='exec').length"));
  assert.equal(fact(h, "Bills awaiting signature"), g.run("G.bills.filter(b=>b.st==='exec'&&b.lvl==='F').length"));
  assert.equal(fact(h, "Acting department heads"), g.run("ags('F').filter(a=>!headOf(a)).length"));
  assert.equal(fact(h, "Orders in force"), g.run("G.ex.ord.filter(o=>o.l==='F'&&o.st==='active').length"));
  assert.equal(fact(h, "Cases before the courts"), g.run("G.ct.cs.filter(c=>c.lv==='F'&&c.st!=='closed').length"));
  assert.equal([...h.matchAll(/class="kp admin-fact/g)].length, 5, "exactly the five live counts");
});

test("a bill on the desk moves the signature count and is listed where the count points", () => {
  const g = pres(63);
  const before = fact(g.run("vX()"), "Bills awaiting signature");
  g.run(`(function(){const m=who(members('USH').find(x=>!x.P).id);const b=mkB('Trade Enforcement Act',[{t:'sp',k:'inf',d:1}],{id:m.id,p:m.p},h0(),G.bid++);fileBill(b,'USH',false);b.st='exec';b.fin=b.p;b.ver.USH=b.p})()`);
  const h = g.run("vX()");
  assert.equal(fact(h, "Bills awaiting signature"), before + 1, "the strip reads the new bill");
  assert.match(h, /Trade Enforcement Act/, "and it appears in the panel the fact links to");
  assert.match(h, /id="exec-program"/, "the target element exists for the jump");
});

test("a player-typed bill title stays escaped inside the strip's panels", () => {
  const g = pres(64);
  g.run(`(function(){const m=who(members('USH').find(x=>!x.P).id);const b=mkB('<img src=x>',[{t:'sp',k:'inf',d:1}],{id:m.id,p:m.p},h0(),G.bid++);fileBill(b,'USH',false);b.st='exec';b.fin=b.p;b.ver.USH=b.p})()`);
  const h = g.run("vX()");
  assert.ok(!/<img src=x>/.test(h), "the raw tag never reaches the page");
  assert.match(h, /&lt;img src=x&gt;/);
});

test("the Press wire is a feed of distinct filings, not a paragraph reprinted in the lead", () => {
  const g = newGame("OH", "D", 65);
  g.run("render=function(){};G.buzz=[{k:'refile',t:'Rep. A refiles the Roads Act.'},{k:'favor',t:'Sen. B calls in a favor.'}]");
  const h = g.run("vN()");
  assert.match(h, /class="wire"/);
  assert.equal((h.match(/class="wire-item"/g) || []).length, 2, "one row per filing");
  assert.doesNotMatch(h, /Capitol notebook/, "the lead column no longer reprints the wire");
  assert.equal(h.split("Rep. A refiles the Roads Act.").length - 1, 1, "one screen reports a filing once");
});

test("a quiet quarter says so instead of rendering an empty feed", () => {
  const g = newGame("OH", "D", 66);
  g.run("render=function(){};G.buzz=[]");
  const h = g.run("vN()");
  assert.match(h, /wire-empty/);
  assert.doesNotMatch(h, /class="wire-item"/);
});

test("wire copy and its kind label are escaped", () => {
  const g = newGame("OH", "D", 67);
  g.run("render=function(){};G.buzz=[{k:'<b>x</b>',t:'<img src=x onerror=alert(1)>'}]");
  const h = g.run("vN()");
  assert.ok(!/<img src=x/.test(h), "the raw tag never reaches the page");
  assert.match(h, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.ok(!/<b>x<\/b>/.test(h), "the kind label is escaped too");
});

// U2 batch: the Justice measure row reports numbers, and the Courts summary no longer restates the bench counts.
test("every Justice measure on the row is a number, with the court's condition as the note", () => {
  const g = newGame("OH", "D", 68);
  g.run("render=function(){};for(let i=0;i<3;i++)tick(1)");
  const h = g.run("vJust()");
  assert.match(h, /Convictions/);
  const vals = [...h.matchAll(/<div class="kp[^"]*"><small>[^<]+<\/small><b>([^<]+)<\/b>/g)].map(m => m[1]);
  assert.equal(vals.length, 6, "six measures");
  assert.ok(vals.every(v => /^\d+(\.\d+)?(%|% full)?$/.test(v)), "a status phrase is not a measure: " + vals.join(", "));
  assert.match(h, /courts (backlogged|keeping up)/, "the condition is still said, in words");
});

test("the Courts summary does not restate the counts the bands already show", () => {
  const g = newGame("OH", "D", 69);
  g.run("render=function(){}");
  const h = g.run("benchH('F')");
  const sum = (h.match(/<p class="m" style="margin:0">([\s\S]*?)<\/p>/) || [])[1] || "";
  assert.match(sum, /bench (leans|is)/, "the summary still states the bench's balance: " + sum);
  assert.ok(!/\d/.test(sum.replace(/<[^>]+>/g, "")), "no digits in the summary: " + sum.replace(/<[^>]+>/g, ""));
  assert.match(h, /PHILOSOPHY OF THE BENCH/);
});
