const test = require("node:test"), assert = require("node:assert/strict");
const C = require("../tools/qa/content/coherence");

const screen = (blocks, facts, state = "legislator", name = "Office") => ({ screen: name, state, facts, blocks: blocks.map(t => ({ tag: "p", text: t })) });
const ids = out => out.map(f => f.check);

test("the career flags describe the three real situations and nothing else", () => {
  assert.deepEqual(C.careerOf({ off: 0, cit: 0, held: 1 }), { sitting: true, citizen: false, former: false, out: false });
  assert.deepEqual(C.careerOf({ off: -1, cit: 1, held: 0 }), { sitting: false, citizen: true, former: false, out: true });
  assert.deepEqual(C.careerOf({ off: -1, cit: 0, held: 1 }), { sitting: false, citizen: false, former: true, out: true });
  // a citizen marker on someone who has held office is not a citizen: the record wins
  assert.equal(C.careerOf({ off: -1, cit: 1, held: 1 }).citizen, false);
});

test("comeback language is a defect for a first-time candidate and legitimate for a former official", () => {
  const text = "None of it is automatic and a comeback is never guaranteed. The seat belongs to someone else.";
  const cit = screen([text], { off: -1, cit: 1, held: 0 }, "citizen");
  const former = screen([text], { off: -1, cit: 0, held: 1 }, "former");
  assert.ok(ids(C.checkScreen(cit)).includes("career.never-held-comeback"), "a first-time candidate must not be told to rebuild a career");
  assert.equal(ids(C.checkScreen(former)).includes("career.never-held-comeback"), false, "the same sentence is correct for a former official");
});

test("an out-of-office screen cannot claim the player holds the office", () => {
  const text = "You represent the twelfth district and your constituents write every week about the roads.";
  assert.ok(ids(C.checkScreen(screen([text], { off: -1, cit: 0, held: 1 }, "former"))).includes("career.out-of-office-office-claim"));
  assert.equal(ids(C.checkScreen(screen([text], { off: 0, cit: 0, held: 1 }))).includes("career.out-of-office-office-claim"), false, "the sentence is correct while sitting");
});

test("a sitting official cannot be told they hold no office", () => {
  const text = "You hold no office. The next election is in two years and nobody knows your name yet.";
  assert.ok(ids(C.checkScreen(screen([text], { off: 0, cit: 0, held: 1 }))).includes("career.in-office-no-office-claim"));
  assert.equal(ids(C.checkScreen(screen([text], { off: -1, cit: 1, held: 0 }, "citizen"))).includes("career.in-office-no-office-claim"), false);
});

test("a recognition figure must name the universe it was measured among", () => {
  const bare = "Name recognition: 41%. Favorability: 12%.";
  const scoped = "Name recognition: 41% of district voters (n=600, margin 4 points).";
  const polled = "Name recognition: 41% in the latest poll.";
  const cy = { off: -1, cit: 1, held: 0 };
  assert.ok(ids(C.checkScreen(screen([bare], cy, "citizen", "Press"))).includes("number.unscoped-measure"));
  assert.equal(ids(C.checkScreen(screen([scoped], cy, "citizen", "Press"))).includes("number.unscoped-measure"), false);
  assert.equal(ids(C.checkScreen(screen([polled], cy, "citizen", "Press"))).includes("number.unscoped-measure"), false, "a published poll carries its own apparatus");
});

test("an unformatted JavaScript value is a defect on any screen", () => {
  const bad = "Unemployment is NaN% and average pay is $undefinedk this quarter.";
  assert.ok(ids(C.checkScreen(screen([bad], { off: 0, cit: 0, held: 1 }))).includes("text.placeholder"));
  assert.equal(ids(C.checkScreen(screen(["Unemployment is 4.2% and average pay is $61.5k."], { off: 0, cit: 0, held: 1 }))).includes("text.placeholder"), false);
});

test("a workspace that renders almost nothing is a finding, not a pass", () => {
  const short = screen(["Nothing yet."], { off: 0, cit: 0, held: 1 });
  const full = screen(["Nothing needs a decision this quarter. Routine business runs itself, and the chamber meets again in three weeks.", "Your committees meet on Tuesday and the calendar has two bills waiting on a chair."], { off: 0, cit: 0, held: 1 });
  assert.ok(ids(C.checkScreen(short)).includes("content.empty-screen"));
  assert.equal(ids(C.checkScreen(full)).includes("content.empty-screen"), false);
});

test("the same sentence twice in one record is found, and a near-duplicate is not", () => {
  const exact = "The chamber scheduled the bill for a floor vote in the spring session.";
  const other = "The chamber scheduled it for a floor vote in the spring session of next year.";
  assert.equal(C.duplicateSentences([{ tag: "p", box: 1, text: exact }, { tag: "p", box: 1, text: exact }]).length, 1);
  assert.equal(C.duplicateSentences([{ tag: "p", box: 1, text: exact }, { tag: "p", box: 1, text: other }]).length, 0);
  // a sentence repeated inside one paragraph counts too
  assert.equal(C.duplicateSentences([{ tag: "p", box: 1, text: exact + " " + exact }]).length, 1);
  // short repeated words ("Yes", "Open") are interface, not copy, and are not reported
  assert.equal(C.duplicateSentences([{ tag: "td", text: "Open" }, { tag: "td", text: "Open" }]).length, 0);
});

test("two separate records that each state the same fact are data, not a duplicated template", () => {
  const basis = "no statute covers this; inherent powers only; issued through notice and comment";
  const blocks = [{ tag: "p", box: 1, text: basis }, { tag: "p", box: 2, text: basis }];
  assert.equal(C.duplicateSentences(blocks).length, 0, "two orders may share a legal basis");
  const across = C.repeatAcrossRecords(blocks);
  assert.equal(across.length, 1, "the repetition is still measured");
  assert.equal(across[0].records, 2);
});

test("a label that names a career the player has not had is a defect; the same label for a former official is not", () => {
  const blocks = [{ tag: "h3", text: "Out of office: what now?" }, { tag: "figcaption", text: "Illustrative setting \u00b7 Rebuilding" }];
  const cit = screen([], { off: -1, cit: 1, held: 0 }, "citizen", "Stories");
  cit.blocks = blocks.concat([{ tag: "p", text: "The signatures, your state's rule and the filing deadline are tracked on Elections. This file reports the situation." }]);
  assert.ok(ids(C.checkScreen(cit)).includes("career.never-held-office-label"));
  const former = screen([], { off: -1, cit: 0, held: 1 }, "former", "Stories");
  former.blocks = blocks.concat([{ tag: "p", text: "The seat belongs to someone else. Standing comes from colleagues who remember you and voters who see you at work." }]);
  assert.equal(ids(C.checkScreen(former)).includes("career.never-held-office-label"), false, "the title is correct for a former official");
});

test("a newspaper article on the press panel is quoted coverage, and the abstention is recorded, not dropped", () => {
  const quoted = screen([], { off: -1, cit: 0, held: 1 }, "former", "Office");
  quoted.blocks = [{ tag: "p", text: "You hold a seat in the 99-member State House. Draft a bill, build trust, then advance time.", quote: true }, { tag: "p", text: "You hold no office. The next general election is in two years, and the record you kept is the start." }];
  const out = C.checkScreen(quoted);
  assert.equal(ids(out).includes("career.out-of-office-office-claim"), false);
  assert.equal((out.skipped || []).length, 1, "the quoted block is recorded as an abstention");
  assert.match(out.skipped[0].reason, /quoted coverage/);
  // the live claim beside it is still found
  const live = screen(["You hold a seat in the 99-member State House and your constituents write every week."], { off: -1, cit: 0, held: 1 }, "former");
  assert.ok(ids(C.checkScreen(live)).includes("career.out-of-office-office-claim"));
});

test("state containment measures shared text and refuses to divide by nothing", () => {
  const a = [{ text: "The governor signed the budget after a long session last night." }, { text: "Only in state A." }];
  const b = [{ text: "The governor signed the budget after a long session last night." }, { text: "Only in state B." }];
  assert.deepEqual(C.stateContainment(a, b), { shared: 1, of: 2, share: 0.5 });
  assert.equal(C.stateContainment([], b), null);
});

test("every rule is exercised by a labelled fixture, so no rule can be dead weight", () => {
  // The calibration fixtures live in the tool; this guard fails if a rule is added without a case
  // that proves it fires, which is how a rule silently stops protecting anything.
  const src = require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "tools", "qa", "content-audit.js"), "utf8");
  const expected = new Set([...src.matchAll(/expect: "([a-z0-9.\-]+)"/g)].map(m => m[1]));
  for (const id of [...C.RULES.map(r => r.id), C.EMPTY_RULE.id, "content.repeat-sentence"]) {
    assert.ok(expected.has(id), id + " has no calibration fixture");
  }
  // and each rule really fires somewhere, so the fixture is not merely named
  const fired = new Set();
  for (const f of [
    screen(["None of it is automatic and a comeback is never guaranteed.", "x".repeat(200)], { off: -1, cit: 1, held: 0 }, "citizen"),
    screen(["Out of office: what now?", "x".repeat(200)], { off: -1, cit: 1, held: 0 }, "citizen"),
    screen(["You represent the district and your constituents write.", "x".repeat(200)], { off: -1, cit: 0, held: 1 }, "former"),
    screen(["You hold no office and nobody knows your name.", "x".repeat(200)], { off: 0, cit: 0, held: 1 }),
    screen(["Name recognition: 41%.", "x".repeat(200)], { off: 0, cit: 0, held: 1 }, "Press"),
    screen(["Unemployment is NaN%.", "x".repeat(200)], { off: 0, cit: 0, held: 1 }),
    screen(["Nothing yet."], { off: 0, cit: 0, held: 1 }),
  ]) for (const id of ids(C.checkScreen(f))) fired.add(id);
  for (const id of [...C.RULES.map(r => r.id), C.EMPTY_RULE.id]) assert.ok(fired.has(id), id + " never fires");
});

test("legacy first-career story copy renders correctly without altering the saved record", () => {
  const { load } = require("./harness");
  const game = load();
  const result = game.run('(() => { newGame({st:"OH",pt:"D",sd:21,nm:"Audit Tester",start:"citizen"}); ' +
    'const s=sxOpen().find(x=>x.k==="out")||STY.out.mk(); ' +
    's.t="Out of office: what now?"; s.why="None of it is automatic and a comeback is never guaranteed."; ' +
    'const before=saveText(); const rendered=sxCaseH(s,1); const unchanged=saveText()===before; ' +
    'G.me.held=1; return JSON.stringify({rendered,unchanged,formerTitle:sxDisplayTitle(s),formerCause:sxDisplayCause(s)}); })()');
  const data = JSON.parse(result);
  assert.match(data.rendered, /Your first campaign/);
  assert.doesNotMatch(data.rendered, /a comeback is never guaranteed/);
  assert.equal(data.unchanged, true);
  assert.equal(data.formerTitle, "Out of office: what now?");
  assert.match(data.formerCause, /a comeback is never guaranteed/);
});

test("inline fragments are read for unread values and double-escaped entities", () => {
  const f = C.inlineHygiene([
    { tag: "small", text: "Unemployment is undefined%" },
    { tag: "span", text: "&amp; more" },
    { tag: "b", text: "{{count}} seats" },
    { tag: "em", text: "%s votes counted" },
    { tag: "time", text: "Q2 2028" },
    { tag: "small", text: "9.2% of voters in Maple Heights" },
  ], { screen: "Press", state: "alpha", facts: { off: -1, cit: 1, held: 0 } });
  assert.deepStrictEqual(f.map(x => x.check), ["inline.leftover", "inline.leftover", "inline.leftover", "inline.leftover"]);
  assert.ok(f.every(x => x.severity === "medium" && x.screen === "Press" && x.state === "alpha"));
  assert.match(f[0].text, /undefined/);
  assert.match(f[1].text, /&amp;/);
  // numbers, percentages and dates are ordinary content, not leftovers
  assert.deepStrictEqual(C.inlineHygiene([{ tag: "time", text: "Q2 2028" }, { tag: "small", text: "9.2% of voters" }], { screen: "Press", state: "alpha" }), []);
});
