// Owner review, 2026-12-07: Stories must read as one situation (what happened, why, what you
// can do, where the work belongs), no option may look recommended just because it is first, and
// the text that draws on the dark shell has to clear 4.5:1. These tests fail if any of that
// slips back.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");
const { execFileSync } = require("node:child_process");
const path = require("node:path");

const game = () => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",start:"office"})');
  g.run("G.intro=0;G.inbox=[];G.cap=4");
  g.run(`if(!G.ex)exInit();const m=members("SH").find(x=>!x.P);G.sx.st=(G.sx.st||[]).filter(s=>s.sc!==G.home);
    STY.tst={gap:2,scan:()=>[],ask:s=>({t:"Fund the bridge repair",body:"The county needs an answer.",why:"The bridge carries the school route.",dl:2,
      opts:[{id:"a",l:"Release the funds (1 slot)"},{id:"b",l:"Refer it to the state (1 slot)",lock:"the state has no program"},{id:"c",l:"Decline"}]}),act:()=>"The money was released.",auto:()=>"quiet"};
    globalThis.__m=m.id`);
  return g;
};
const makeStory = g => g.run(`(()=>{const s=sxMake("tst",G.home,{p:{k:"p",id:globalThis.__m}},{},"The deck has been closed for inspection.");s.t="The Maple Street bridge";sxAsk(s,0);return s.id})()`);

test("no story option is dressed as recommended by its position", () => {
  const g = game(); makeStory(g);
  const h = g.run('sxOptsH({id:7},{opts:[{id:"a",l:"Release the funds (1 slot)"},{id:"b",l:"Refer it to the state (1 slot)",lock:"the state has no program"},{id:"c",l:"Decline"}]})');
  assert.equal((h.match(/class="s av"/g) || []).length, 2, "both live options carry the same available styling");
  assert.doesNotMatch(h, /class=""/, "the first option is not promoted above the others");
  assert.match(h, /class="s lk"/, "a locked option keeps its own state");
});

test("the briefing states what happened, why, the decision and where the work belongs", () => {
  const g = game(); const id = makeStory(g);
  g.run(`sxLog(G.sx.st.find(s=>s.id===${id}),"The county board met and took no vote.")`);
  const h = g.run(`sxCaseH(G.sx.st.find(s=>s.id===${id}),1)`);
  const now = h.indexOf("What happened"), why = h.indexOf("What is at stake"), dec = h.indexOf("decision-heading"), rec = h.indexOf("The record");
  assert.ok(now > -1 && why > -1 && dec > -1, "the three questions are answered on the page");
  assert.ok(now < why && why < dec, "in the order a briefing is read");
  assert.ok(rec > dec, "the record sits under the decision, not inside it");
  assert.match(h, /<details class="case-record"/, "history and press are folded away");
});

test("a decision-less story still states the stakes and points at the screen that owns the work", () => {
  const g = load(); g.run('newGame({st:"OH",pt:"D",sd:8,nm:"Cit",ix:-20,start:"citizen",pri:["edu"],se:"comp"})');
  const h = g.run(`(()=>{const s=sxMake("grd",G.home,{},{s:1},"Filing window open.");s.t="The ballot is not open to you yet";s.stakes="A first-time candidate has to qualify.";sxLog(s,"62 of 100 signatures in hand");return sxCaseH(s,1)})()`);
  assert.match(h, /Why it matters/, "a file with no menu still explains itself");
  assert.match(h, /Where this is handled/, "and names the operational home");
  assert.match(h, /Open the petition drive/, "with the real destination");
});

test("the readable ink in the shell clears 4.5:1 on its own panels", () => {
  const tool = path.join(__dirname, "..", "tools", "qa", "contrast-report.js");
  const out = execFileSync(process.execPath, [tool], { encoding: "utf8" });
  assert.match(out, /every pair clears 4\.5:1/, out);
});
