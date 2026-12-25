"use strict";
// Election night must never contradict itself: headline, winner row, margin, party label, personal line, outcome text and
// the reporting bar all describe the same result. Real games at the final count: a win, a loss, and a race the player is not in.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
const text = h => String(h).replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
function night(start, sd) {
  const run = runtime(ROOT);
  run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st: "OH", pt: "D", sd, nm: "Tester", start, age: 35, se: "comp" })});G.intro=0;MN.on=0;G.inbox=[]`);
  for (let q = 0; q < 40 && !run("!!G.en"); q++) run("tick(1)");
  if (!run("!!G.en")) return null;
  run("enSkip()");
  return { html: run("__NIGHT_VARIANT__=\"A\";nightH()"), en: JSON.parse(run("JSON.stringify(G.en)")), me: run("G.me.nm") };
}
// The case needs a win, a loss and a race without the player, not particular seeds: every change that consumes the random stream
// differently (a new story, another draft of the calendar) reshuffles which seed wins. So scan seeds in order until all three kinds
// exist, and fail only if a generous scan cannot find them. (The old fixed seeds [1,4,6,9] stopped giving a loss on the preview base
// after exactly such a shift; the cause was reshuffled outcomes, not a defect in election night.)
const cases = [];
const kinds = () => ({ win: cases.some(c => c.en.mine && c.en.w === c.me), loss: cases.some(c => c.en.mine && c.en.w !== c.me && c.en.myShare != null), other: cases.some(c => !c.en.mine) });
for (let sd = 1; sd <= 16 && !Object.values(kinds()).every(Boolean); sd++) { const n = night("office", sd); if (n) cases.push({ start: "office", sd, ...n }); }
for (const sd of [1, 2]) { const n = night("citizen", sd); if (n) cases.push({ start: "citizen", sd, ...n }); }
test("real games produced a win, a loss and a race the player is not in", () => {
  assert.ok(cases.some(c => c.en.mine && c.en.w === c.me), "a win");
  assert.ok(cases.some(c => c.en.mine && c.en.w !== c.me && c.en.myShare != null), "a loss");
  assert.ok(cases.some(c => !c.en.mine), "a race without the player");
});
for (const c of cases) test(`final count agrees with itself: ${c.start} seed ${c.sd}`, () => {
  const { html, en, me } = c, t = text(html);
  const head = (html.match(/<h3 id="broadcast-winner">([^<]*)<\/h3>/) || [])[1];
  assert.equal(head, en.w + " wins", "headline names the recorded winner");
  const rows = [...html.matchAll(/<div class="nva-row nva-p-([dri])( is-winner)?">[\s\S]*?<b>([^<]*)<\/b>[\s\S]*?<strong class="nva-row-share">([\d.]+)%<\/strong>/g)].map(m => ({ p: m[1], win: !!m[2], name: m[3], share: +m[4] }));
  assert.ok(rows.length >= 2, "at least two candidate rows");
  const winners = rows.filter(x => x.win);
  assert.equal(winners.length, 1, "exactly one winner row");
  assert.equal(winners[0].name, en.w, "the winner row is the headline's winner");
  if (en.k === "pres") {
    // The Electoral College decides a presidential race, so the winner may trail in the popular vote (as in 2000 and 2016): require the electoral majority instead.
    assert.ok(en.ev && en.ev[en.wp] >= 270, "a presidential winner holds 270 electoral votes " + JSON.stringify(en.ev));
  } else assert.ok(winners[0].share >= Math.max(...rows.map(x => x.share)) - 0.05, "the winner holds the top share " + JSON.stringify(rows));
  const mg = html.match(/<b>([^<]*)<\/b> wins by <b>([\d.]+)<\/b> points/);
  if (mg) {
    assert.equal(mg[1], en.w, "margin names the winner");
    const s = rows.map(x => x.share).sort((a, b) => b - a);
    assert.ok(Math.abs(+mg[2] - (s[0] - s[1])) <= 0.15, "margin " + mg[2] + " matches the top two shares " + s.slice(0, 2));
  } else assert.match(html, /States reporting|electoral/i, "only a presidential count may omit the popular-vote margin");
  const party = (html.match(/Official result · ([A-Za-z]+)/) || [])[1];
  if (party) assert.equal(party.charAt(0).toLowerCase(), winners[0].p, "label names the winner's party");
  const wonLine = /You won this race/.test(t), lostLine = /You lost this race/.test(t);
  if (en.mine && en.myShare != null) {
    const won = en.w === me;
    assert.equal(wonLine, won); assert.equal(lostLine, !won);
    assert.match(html, won ? /nva-k-win/ : /nva-k-loss/, "outcome class matches");
    if (won) assert.doesNotMatch(t, /\bYou lost\b/, "no loss text on a win"); else assert.doesNotMatch(t, /\bYou (are sworn in|won)\b/, "no win text on a loss");
  } else assert.ok(!wonLine && !lostLine && !/nva-k-(win|loss)/.test(html), "no win/loss claim for a race the player is not in");
  assert.match(html, /nva-meter[\s\S]*?<i style="width:100%">/, "reporting bar is full at the final count");
});
test("the reporting bar's gold fill cannot be cancelled by the shared meter style", () => {
  const css = fs.readFileSync(path.join(ROOT, "src", "ui4.css"), "utf8");
  assert.match(css, /\.night\.nv-a \.nva-meter i\{background:linear-gradient\(90deg,#c6a466,#ecd098\)!important/);
});
