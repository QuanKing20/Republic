// People had a trust bar and a distribution that rendered all-neutral at the start of a
// career. The review asked for understandable, consequential relationships: alliances,
// opposition, endorsements, negotiations and remembered betrayals. The game already keeps
// all of it, so the page now names it instead of drawing an empty chart. A finished race is
// likewise a result, not an estimate, and the last poll is compared with what happened.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");

const game = () => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",start:"office"})');
  g.run("G.intro=0;G.inbox=[]");
  return g;
};

test("an untouched chamber is stated plainly, not drawn as a meaningful chart", () => {
  const g = game();
  const h = g.run("PCH='SH';vPc()");
  assert.match(h, /No record yet/, "the empty state says there is no record");
  assert.match(h, /Trust stays neutral/, "it explains how trust is earned");
  assert.doesNotMatch(h, /Most trusted|Closest so far/, "no invented ally is named");
});

test("the coalition block names the members at each end of the trust distribution", () => {
  const g = game();
  g.run(`const M=members('SH').filter(m=>!m.P);
    remember(M[0],'help',9,'you carried their amendment through committee');
    remember(M[1],'betray',-7,'you broke a promise on their bill');
    globalThis.__best=M[0].nm;globalThis.__worst=M[1].nm`);
  const h = g.run("PCH='SH';vPc()");
  assert.match(h, /Most trusted|Closest so far/, "the nearest member is named, and not called trusted before they are");
  assert.match(h, /Coolest toward you/, "the least friendly member is named");
  assert.ok(h.includes(g.run("globalThis.__best")), "the name is the real member");
  assert.ok(h.includes(g.run("globalThis.__worst")), "the name is the real member");
  assert.match(h, /What this chamber remembers/, "the dated record behind the numbers is shown");
  assert.match(h, /you broke a promise on their bill/, "a betrayal is remembered on the page, not only in the model");
  assert.match(h, /you carried their amendment/, "a favor is remembered on the page");
});

test("a People card exposes trust through its button instead of a nested tab stop", () => {
  const g = game();
  const card = g.run("personCardH({...members('SH').find(m=>!m.P),rel:20},'Representative')");
  assert.match(card, /aria-description="Trust \+20 on a scale from −100 to \+100"/);
  assert.match(card, /data-t="Trust \+20 on a scale/);
  assert.match(card, /<span class="rb2" aria-hidden="true">/);
  assert.doesNotMatch(card, /tabindex/);
  assert.match(g.run("rbar(20)"), /tabindex="0" role="img" aria-label="Trust \+20/);
});

test("a finished race keeps its result after the campaign object is gone", () => {
  const g = game();
  g.run("render=function(){}");
  g.run('G.me.gr={sig:10000};G.cash=100;setRun("seat")');
  g.run("campElection(G.camp.yr,[],0)");
  assert.equal(g.run("G.camp"), null, "the campaign is over");
  assert.ok(g.run("!!(G.en&&G.en.shares&&G.en.mine)"), "the night keeps the count it reported");
  const h = g.run("vE()");
  assert.match(h, /Official result · \d{4}/, "the record is dated and labelled a result");
  assert.match(h, /wins/, "the winner is stated");
  assert.match(h, /This is the result, not a projection/, "a result is distinguished from a projection");
  assert.match(h, /class="official-shares"/, "the official shares are printed");
  assert.match(h, /Review the election night reporting/, "the night can be replayed from the result");
  assert.match(h, /City precincts<\/span><b>[\d.]+% Democratic/, "the reporting areas carry a real share");
  assert.doesNotMatch(h, /\d{3,}\.\d% Democratic/, "a share is a percentage, never a percentage of a percentage");
  const mine = g.run("G.en.myShare");
  assert.ok(mine != null, "the player's own share is part of the record");
  assert.ok(h.includes(g.run("f1(G.en.myShare)") + "%<" ) || h.includes(g.run("f1(G.en.myShare)") + "%"), "the player's real share appears");
});

// A presidential result has no single national ballot share in the model: it lives in the
// states. Recording it naively crashed the election night (audit-m16 stress), so the shares
// are weighted across the states that reported, the same way the result line prints them.
test("a presidential night weights its national shares and records them", () => {
  const g = game();
  g.run("render=function(){}");
  g.run('G.cash=500;setRun("pres")');
  g.run("campElection(G.camp.yr,[],0)");
  const s = g.run("G.en.shares");
  assert.ok(s && s.D > 0 && s.R > 0, "a national share is recorded for the parties");
  assert.ok(Math.abs(s.D + s.R + s.I - 1) < .001, "the weighted shares sum to one");
  assert.match(g.run("vE()"), /Official result · 2028/, "the result is shown on the Elections screen");
});

test("the result compares only polls that measured the player's actual race and ballot line", () => {
  const g = game();
  const rows = JSON.parse(g.run(`JSON.stringify((()=>{
    const me=G.me,opp={nm:"Morgan"},votes={D:.4,R:.35,I:.25},bl=["u","s","r"].map(k=>({k,w:1/3,D:40}));
    const result={V:votes,bl,winner:opp,w:"D",st:{OH:{V:votes,w:"D"}}},regular={id:1,k:"seat",res:result,hist:[[2,44]],nom:{D:opp,R:opp}};
    const values=c=>{const r=mkNight(c,[],{SH:{ev:[]}},2028,[]);return [r.myShare,r.myPoll]};
    return [values(regular),values({...regular,nom:{D:me,R:opp},ind:opp}),values({...regular,ind:me}),
      values({...regular,k:"pres",nom:{D:me,R:opp}})];
  })())`));
  assert.deepEqual(rows, [[null,null],[40,44],[25,null],[40,null]]);
});

test("a race without a result shows no result card", () => {
  const g = game();
  const h = g.run('vE()');
  assert.doesNotMatch(h, /Official result/, "polling is not dressed up as a result");
  assert.match(g.run("officialH()"), /^$/);
});
