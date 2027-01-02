"use strict";
// Found while playing the whole game for the review of January 1, 2027: the new name, and what a played Michigan career showed.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), { newGame } = require("./desktop-hourly-harness.js");
const P = f => path.join(__dirname, "../desktop-preview", f), read = f => fs.readFileSync(P(f), "utf8");

test("the game calls itself Federalis wherever a player reads its name", () => {
  for (const f of ["index.html", "READ-ME.txt", "HOW_TO_PLAY.txt"]) { assert.match(read(f), /federalis: political sandbox/i, f); assert.doesNotMatch(read(f), /\bRepublic\b/, f); }
  for (const f of fs.readdirSync(P("src")).filter(f => f.endsWith(".js"))) read("src/" + f).split("\n").forEach((l, i) => {
    if (/^\s*\/\//.test(l) || /xp-D-name">The Republic</.test(l)) return; // a comment; the masthead of an invented newspaper
    assert.doesNotMatch(l, /\bRepublic\b/, f + ":" + (i + 1)); });
  assert.ok(fs.existsSync(P("PLAY-FEDERALIS.cmd")));
});
test("careers saved under the old name still open, and keep the mark older copies look for", () => {
  const { run } = newGame("MI", "D", 5);
  assert.equal(run("saveSnap().app"), "republic");
  assert.match(read("src/save-store.js"), /"federalis-careers-v1":"republic-careers-v1"/); // an existing store is used where it stands
  assert.equal(run("(()=>{const t=saveText(),n=G.me.nm;loadText(t);return G.me.nm===n})()"), true);
});
test("a Michigan place reads as a place inside a sentence", () => {
  const { run } = newGame("MI", "D", 5), say = n => run(`distSay({nm:${JSON.stringify(n)},miSite:${JSON.stringify(n)}})+" "+distVerb({nm:${JSON.stringify(n)},miSite:${JSON.stringify(n)}})`);
  assert.equal(say("Oakland County suburbs"), "the Oakland County suburbs lie");
  assert.equal(say("Dearborn area"), "the Dearborn area lies");
  assert.equal(say("Wyoming near Grand Rapids"), "Wyoming near Grand Rapids lies");
  assert.equal(run(`distSay({nm:"Maple Heights"})+" "+distVerb({nm:"Maple Heights"})`), "Maple Heights lies");
});
test("nobody can call for an official to step aside and stand by them in the same breath", () => {
  const { run } = newGame("MI", "D", 5);
  run(`{const a=G.ex.ag.S.find(a=>headOf(a)),h=headOf(a),j=G.sx.jr[0];globalThis.CS=sxMake("cor",G.home,{a:{k:"a",id:a.id,l:"S"},o:{k:"p",id:h.id},j:{k:"j",id:j.id}},{l:"S",aid:a.id,guilty:1,loss:2},"x",{})}`);
  const lock = id => run(`(STY.cor.ask(CS).opts.find(o=>o.id===${JSON.stringify(id)})||{}).lock||""`);
  assert.equal(lock("call"), ""); assert.equal(lock("def"), "");
  run("CS.d.call=1"); assert.match(lock("def"), /already called for them/);
  run("CS.d.call=0;CS.d.def=1"); assert.match(lock("call"), /wait for the facts/);
  run("CS.stg=1"); assert.equal(lock("call"), "", "once papers leak, a defender may change their mind");
});
test("a law held back by its limit says so beside the smaller sum, and a tiny cost is not called $0", () => {
  assert.match(read("src/chamber-ch67.js"), /the law asked for \$\$\{/);
  const { run } = newGame("MI", "D", 5);
  const say = run(`(()=>{const b={id:1,ch:"SH",p:parse("Grant $10 million to schools over 3 years.",h0()).p||[],ver:{}};return witCands(b,b.p).find(w=>w.id==="lbo").say})()`);
  assert.doesNotMatch(say, /\$0 per person/); assert.match(say, /less than \$1 per person a year/);
});
test("the Elections page never says both \"well ahead\" and \"either of you could be ahead\", and gives one figure for the change in the poll", () => {
  const { run } = newGame("MI", "D", 5); run("for(let i=0;i<2;i++)tick(1)");
  run("globalThis.rvShare=shareOf;globalThis.rvPoll=pollAsMe");
  const say = (gap, lead) => { run(`shareOf=(C,o)=>({...rvShare(C,o),sh:G.me.p==="D"?50+${gap}/2:50-${gap}/2});pollAsMe=(C,o)=>({...rvPoll(C,o),sh:G.me.p==="D"?50+${lead}/2:50-${lead}/2})`); return run("campaignBriefH(G.camp,\"\",[],[])"); };
let met = 0; // the line gives way to a debate or a filing date in some quarters, so read every quarter of the campaign
  for (let i = 0; i < 4; i++) { const sure = say(16, 15); assert.doesNotMatch(say(16, 8.6), /well ahead/); if (/well ahead/.test(sure)) met++; run("shareOf=rvShare;pollAsMe=rvPoll;tick(1);if(G.en)enClose()"); }
  assert.ok(met, "the line was read at least once");
  run("shareOf=rvShare;pollAsMe=(C,o)=>({...rvPoll(C,o),sh:54.3});G.camp.hist=[[4,57.9],[5,54.47]]");
  assert.match(run("rkStill(G.camp)"), /moved 3\.6 points/);
});
test("election night says what the last quarter's work was worth, and the same save replays the same luck", () => {
  const { run } = newGame("GA", "R", 11);
  run(`for(let i=0;i<6;i++){if(G.camp&&inC()){campPlanDo("fund");campPlanDo(i%2?"org":"fund")}tick(1)}globalThis.sv=saveText();globalThis.was0=pollAsMe(G.camp).sh;globalThis.rep=f=>{loadText(sv);f();const at=pollAsMe(G.camp).sh,was=was0;tick(1);return{share:G.en.myShare,lw:G.en.lw,moved:was-at,say:lastWorkSay(G.en),why:pollMoved(G.en)}}`);
  assert.equal(run('G.camp.ph+quartersToElection(G.camp)'), "gen1");
  const play = f => JSON.parse(run(`JSON.stringify(rep(()=>{${f}}))`));
  const doors = play('campPlanDo("org");campPlanDo("fund")'), again = play('campPlanDo("org");campPlanDo("fund")'), visits = play('campPlanDo("meet");appear("s");appear("r")');
  assert.deepEqual(again, doors, "the same moves from the same save give the same result");
  const idle = play(""); assert.equal(idle.lw, 0); assert.equal(idle.say, "", "a player who did nothing is not told their work cost votes");
  // Since the two copies were joined, a first field team reaches new voters and is worth about as much as visits (docs/JOINED-COPIES.md), so each is held against doing nothing.
  assert.ok(doors.share > idle.share + .3 && visits.share > idle.share + .3 && Math.abs(visits.share - doors.share) > .02, "the last move changes the vote");
  for (const r of [doors, visits]) { assert.ok(Math.abs(r.lw - r.moved) <= .051, "the figure is the estimate's own change"); assert.match(r.say, new RegExp("added about " + r.lw.toFixed(1).replace(".", "\\.") + " points")); assert.match(r.why, /After that poll: /); }
  assert.equal(run('lastWorkSay({lw:1.3,myShare:50.1})'), "Your campaign work in the last quarter added about 1.3 points. You won by less than that, so it decided the race.");
  assert.doesNotMatch(run('lastWorkSay({lw:1.3,myShare:53})'), /decided/); assert.doesNotMatch(run('lastWorkSay({lw:1.3,myShare:49.9})'), /decided/);
});
test("the Visit button promises what a visit gives", () => {
  const { run } = newGame("GA", "R", 11); run("for(let i=0;i<6;i++)tick(1)"); assert.equal(run('G.camp.ph'), "gen");
  for (const b of ["u", "s", "r"]) {
    const html = run("rkTerrain(rkData())"), shown = +/\+([\d.]+) points/.exec(html.slice(html.indexOf("appear('" + b + "')")).replace(/ data-t="[^"]*"/, ""))[1];
    const real = run(`(()=>{const sv=saveText(),C=G.camp,was=pollAsMe(C).sh;const r0=rnd;rnd=()=>.99;G.cap=4;appear("${b}");rnd=r0;const g=was-pollAsMe(G.camp).sh;loadText(sv);return g})()`);
    assert.ok(Math.abs(shown - real) <= .051, b + ": shown " + shown + ", gives " + real);
  }
});
test("a save that lost half a chamber, or a member without a number, is refused and the running game stays", () => {
  const { run } = newGame("GA", "R", 11); run("tick(1);globalThis.sv=saveText()");
  const open = f => run(`(()=>{const o=JSON.parse(sv),g=o.G;${f};msg="";return loadText(JSON.stringify(o))+"|"+msg+"|"+(saveText()===sv)})()`);
  assert.match(open(""), /^true/);
  for (const f of ["g.leg.length=90", "g.sen.length=28", "g.USH.length=200", "g.USS.length=50", "delete g.leg[7].id", "g.USH[3]=null", "delete g.S.TX", "g.S.WY=null"]) assert.match(open(f), /^false\|.*(damaged|could not be read).*untouched.*\|true$/, f);
  for (const st of ["NE", "WY", "NH"]) { const g = newGame(st, "D", 3); assert.equal(g.run("loadText(saveText())"), true, st); }
});
test("no label on election night is smaller than 12 pixels", () => {
  for (const l of read("src/night.css").split("\n")) { if (/nva-axis/.test(l)) continue; for (const m of l.matchAll(/font(?:-size)?:[^;}]*?([\d.]+)px/g)) assert.ok(+m[1] >= 12, l.slice(0, 90)); }
});
