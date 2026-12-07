// The review asked for immersive political briefings rather than notifications: the people
// involved, the stakes, the decision and its cost before the file's history, and the
// consequences actually recorded. These tests fail if the decision slides back under the
// timeline or if a schedule slot stops being shown as a price.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");

// A fixture template keeps the presentation test independent of which live story happens to
// be scanning: it uses the real story engine, real cast rendering and real option machinery.
const game = () => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",start:"office"})');
  g.run("G.intro=0;G.inbox=[];G.cap=4");
  g.run(`if(!G.ex)exInit();const m=members("SH").find(x=>!x.P);G.sx.st=(G.sx.st||[]).filter(s=>s.sc!==G.home);
    STY.tst={gap:2,scan:()=>[],ask:s=>({t:"Fund the bridge repair",body:"The county needs an answer.",why:"The bridge carries the school route.",dl:2,
      opts:[{id:"a",l:"Release the funds (1 slot)"},{id:"b",l:"Refer it to the state (1 slot)",lock:"the state has no program"},{id:"c",l:"Decline"}]}),act:()=>"The money was released and the work began.",auto:()=>"quiet"};
    globalThis.__m=m.id`);
  return g;
};
const makeStory = (g) => g.run(`(()=>{const s=sxMake("tst",G.home,{p:{k:"p",id:globalThis.__m}},{},"The deck has been closed for inspection.");s.t="The Maple Street bridge";sxAsk(s,0);return s.id})()`);

test("a case file leads with the people, the stakes and the decision before its history", () => {
  const g = game(); makeStory(g);
  const h = g.run("sxCaseH(G.sx.st.find(s=>s.k=='tst'),1)");
  const cast = h.indexOf("People and institutions"), stakes = h.indexOf("What is at stake"),
    dec = h.indexOf("decision-heading"), started = h.indexOf("How this started"), dev = h.indexOf("Developments");
  assert.ok(cast > -1 && stakes > -1 && dec > -1 && started > -1 && dev > -1, "every part of the briefing is present");
  assert.ok(cast < stakes, "the people come before the stakes");
  assert.ok(stakes < dec, "the stakes come before the decision");
  assert.ok(dec < started, "the decision is not buried under the case history");
  assert.ok(started < dev, "the record follows the background");
});

test("the decision itself is printed in the file, with its deadline", () => {
  const g = game(); makeStory(g);
  const h = g.run("sxCaseH(G.sx.st.find(s=>s.k=='tst'),1)");
  assert.match(h, /Fund the bridge repair/, "the question is on the page, not only in the inbox");
  assert.match(h, /by next quarter|quarters left|decide this quarter/, "the deadline is stated");
  assert.match(h, /The bridge carries the school route/, "the stakes are stated with the decision");
});

test("the record of what the player did is printed with the consequence the model returned", () => {
  const g = game(); const id = makeStory(g);
  g.run(`sxDo(${id},"a")`);
  const h = g.run(`sxCaseH(G.sx.st.find(s=>s.id===${id}),1)`);
  assert.match(h, /Your part, recorded/, "decisions and their outcomes are archived in the file");
  assert.match(h, /The money was released and the work began\./, "the recorded consequence is the model's own result");
});

test("a schedule slot is printed as a price on the key, not buried in the sentence", () => {
  const g = game();
  const h = g.run('sxOptsH({id:7},{opts:[{id:"a",l:"Knock doors in your district (1 slot)"},{id:"b",l:"Take the quarter off"}]})');
  assert.match(h, /Knock doors in your district/, "the action keeps its wording");
  assert.doesNotMatch(h, /Knock doors in your district \(1 slot\)/, "the cost is a separate element");
  assert.match(h, /class="opt-cost">1 slot</, "the slot is stated as a price");
  assert.match(h, /sxDo\(7,'a'\)/, "the key still performs the real action");
});

test("a locked option states why it is unavailable and still shows its cost", () => {
  const g = game();
  const h = g.run('sxOptsH({id:7},{opts:[{id:"a",l:"Run for county chair (1 slot)",lock:"you need a volunteer organization"}]})');
  assert.match(h, /disabled/);
  assert.match(h, /you need a volunteer organization/);
  assert.match(h, /class="opt-cost">1 slot</);
});

test("the situation header does not put a second introduction above the files", () => {
  const g = game(); makeStory(g);
  const h = g.run("vSt()");
  const head = h.slice(h.indexOf("story-command"), h.indexOf("story-case-meta"));
  assert.doesNotMatch(head, /<p class="m">/, "no second introductory paragraph above the decision");
  assert.match(head, /story-command-sub/, "the guidance is a single line beside the counts");
  assert.match(h, /story-cast-row/, "the cast and its label share a row instead of stacking");
});

test("different political kinds are marked as different files", () => {
  const g = game();
  g.run('const s=sxMake("cor",G.home,{} ,{},"A contract was steered to a donor.");s.t="Contract inquiry"');
  const h = g.run("sxCaseH(G.sx.st.find(s=>s.k=='cor'),0)");
  assert.match(h, /data-kind="cor"/, "the kind is exposed for its own visual treatment");
  assert.match(h, /Integrity/, "corruption files are labelled as integrity cases");
});
