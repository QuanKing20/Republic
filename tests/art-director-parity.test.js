"use strict";
// EXECUTIVE-L-PRODUCTION-PARITY. L is immutable: these contracts pin its exact block, require the parity
// direction to carry the shipped Executive handlers, require the three role compositions to be genuinely
// different, and verify that the published evidence still describes the files in the tree.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const { block, blockHash, region, read } = require("../tools/qa/art-director/directions.js");
const ROOT = path.resolve(__dirname, "..");
const JS = read();
const L2CSS = fs.readFileSync(path.join(ROOT, "tools/qa/art-director/prototypes/executive-l2.css"), "utf8");
const RUNNER = path.join(ROOT, "tools/qa/art-director/parity.js");
const EVIDENCE = path.join(ROOT, "QA/screenshots/art-executive-parity/evidence.json");
// The approved candidate, measured from the block as committed at 19174101. If this fails, L changed.
const L_BLOCK_SHA256 = "653b7c8e4c6397b8b4e832eadba3d551c0bf0b4b278100c1563ef7fa7d44d11d";

// A direction is its renderer plus the private helpers it composes; the memo builder is one of them.
const L2 = region("  function dataL2(l) {", "  X.LO = function () {");
const LO = region("  X.LO = function () {", "  window.EXPROTO = {");
const L = block("L");

test("candidate L is untouched: its block is byte-identical to the approved revision", () => {
  assert.ok(L, "direction L exists");
  assert.equal(blockHash("L", JS), L_BLOCK_SHA256, "L is the approved block, unedited");
  assert.equal(L.length, 9357, "the block is the same size, so no handler was slipped in beside it");
  assert.doesNotMatch(L, /xNom|xFire|xOrder|xRevoke|xNomAll|setAct\(/, "L still carries only the decision desk and budget steps");
});

test("the parity direction is a separate block that keeps L's material identity", () => {
  assert.ok(L2 && LO, "L2 (in office) and LO (observer) exist");
  assert.ok(block("L2") && block("LO"), "each direction is a complete function");
  assert.ok(JS.indexOf("X.L2 = function") > JS.indexOf("X.L = function"), "L2 is added beside L, not in place of it");
  assert.match(L2, /scenePaintH\(gov \? "governor-office" : "president-office"/, "the approved painted plate is reused, per role");
  assert.match(L2, /class="xp-L2-memo/, "decision memoranda are kept");
  assert.match(L2, /class="xp-L2-plate-t"/, "L's plate treatment is kept");
  assert.match(L2, /xp-L2-jump/, "the queue jump links are kept");
});

test("every shipped Executive handler the runner requires is present in L2", () => {
  const required = [
    [/inboxAct\(\$\{it\.id\},'\$\{o\.id\}'\)/, "a decision option dispatches inboxAct with its own id"],
    [/l2Orders\(d\)|function l2Orders/, "the order desk is composed here, with real authority and sign controls"],
    [/xNomAll\('\$\{l\}'\)|nomH\(l\)/, "nominations go through the shipped desk"],
    [/xFire\('\$\{d\.l\}','\$\{a\.id\}'\)/, "dismissal calls the shipped handler with the level and agency"],
    [/xOrder\('\$\{k\}'/, "orders are signed by the shipped one-slot handler"],
    [/ordsH\(\)/, "orders in force and revocation use the shipped desk"],
    [/budH\(\)/, "appropriations submission and negotiation use the shipped desk"],
    [/progH\(l\)/, "the legislative program is the shipped program"],
    [/probesH\(\)/, "oversight uses the shipped panel"],
    [/sigRowH\(b\)/, "bills await signature through the shipped signature row"],
    [/openPro\(\$\{h\.id\}\)/, "portraits open the real dossier"],
    [/tab='Courts'/, "the courts are reachable"],
    [/tab='Legislature'/, "the legislature is reachable"],
    [/xp-L2-budget|xp-L2-orders|xp-L2-program|xp-L2-cabinet/, "the desks the shipped rail jumps to exist inline"],
  ];
  for (const [re, why] of required) assert.match(L2, re, why);
  // The budget steps, submission and negotiation are the shipped desk's own controls, so the contract belongs
  // on the module L2 reuses rather than on a second copy of bSet in the prototype.
  const EXEC = fs.readFileSync(path.join(ROOT, "src/exec.js"), "utf8");
  const GOVUI = fs.readFileSync(path.join(ROOT, "src/govui.js"), "utf8");
  for (const fn of ["bSet", "bSubmit", "bAccept", "xOrder", "xRevoke"]) {
    assert.match(EXEC, new RegExp("function " + fn + "\\("), "the shipped handler " + fn + " exists for the desk to call");
  }
  for (const fn of ["xNom", "xNomAll", "xFire"]) {
    assert.match(GOVUI, new RegExp("function " + fn + "\\("), "the shipped handler " + fn + " exists for the desk to call");
  }
});

test("the observer dossier offers no executive action and no parchment", () => {
  assert.doesNotMatch(LO, /inboxAct|bSet\(|bSubmit|xNom|xFire|xOrder|xRevoke|setAct\(/, "a legislator cannot act for the executive");
  assert.match(LO, /not in the executive branch/i, "it states the player's position instead of implying the desk is theirs");
  assert.match(LO, /tab='Legislature'/, "it offers the work a legislator can actually do");
  assert.doesNotMatch(LO, /class="xp-L2-memo|class="xp-L2-sheet/, "no decision documents are shown to someone with no decision");
});

test("the roles are distinguished by composition, not by a recolour", () => {
  assert.match(L2, /role-\$\{gov \? "gov" : "pres"\}/, "the role is a layout variant, not a colour swap");
  assert.match(L2, /gov \? `State of \$\{esc\(sn\(G\.home\)\)\}` : "State of the administration"/, "the governor's page is titled for the state");
  assert.match(L2, /Memorandum for the \$\{d\.l === "F" \? "President" : "Governor"\}/, "documents are addressed to the office held");
  assert.match(L2CSS, /\.xp-L2\.role-gov \.xp-L2-rail\{position:static/, "the governor's register is a band, not the president's sticky rail");
  assert.match(L2CSS, /@media\(min-width:1560px\)\{[\s\S]*?role-gov \.xp-L2-stack\{grid-template-columns:repeat\(2/, "the governor reads two sheets side by side at wide desktop width");
});

test("the material rule survives: parchment marks documents and nothing else", () => {
  assert.match(L2CSS, /\.xp-L2-board\{background:#12100c/, "the board is a dark desk");
  assert.match(L2CSS, /\.xp-L2-rail\{[^}]*background-color:#0e0c09/, "the register is dark");
  assert.match(L2CSS, /\.xp-L2-panel\{[^}]*background:#0e0c09/, "instruments are dark panels");
  assert.match(L2CSS, /\.xp-L2-memo\{[^}]*background-color:#f0e6d2/, "a memorandum is paper");
  assert.match(L2CSS, /\.xp-L2-sheet\{[^}]*background-color:#f0e6d2/, "a bill for signature is paper");
  assert.doesNotMatch(L2CSS, /\.xp-L2-(board|rail|panel|mast|band)\{[^}]*background(-color)?:#f/i, "no instrument is given a light surface");
  // The shipped signature row sets light inks for the game's dark report surface; the paper must re-ink it.
  assert.match(L2CSS, /body\[data-exp="L2"\] \.xp-L2 \.xp-L2-sheet \*\{color:#2b2418\}/, "the paper re-inks the shipped row");
});

test("the parity runner measures behaviour it could otherwise only assert", () => {
  const R = fs.readFileSync(RUNNER, "utf8");
  assert.match(R, /function inventory\(\)/, "the shipped controls are read, not assumed");
  assert.match(R, /const REQUIRED = \[/, "the required handler list is explicit");
  assert.match(R, /renderString|loadText\(snap\)/, "each probe restores a real state");
  assert.match(R, /el\.click\(\)/, "each probe clicks the real control");
  assert.match(R, /saveText\(\)/, "rendering purity is measured against the saved state");
  assert.match(R, /elementFromPoint/, "controls are hit-tested, not only measured");
  assert.match(R, /SIZES = \{ 1440: 900, 1920: 1080 \}/, "both desktop resolutions use their real heights");
  assert.match(R, /executive-l\.css/, "the baseline keeps its own stylesheet, so the comparison is against L");
  assert.match(R, /gitBlob/, "the source that drew the images is recorded");
});

test("published evidence is complete, passing, and still matches the tree", () => {
  assert.ok(fs.existsSync(EVIDENCE), "evidence.json is committed");
  const ev = JSON.parse(fs.readFileSync(EVIDENCE, "utf8"));
  assert.equal(ev.baseline.candidate, "L");
  assert.equal(ev.baseline.revision, "19174101fe83857dac30255a86d7ffe95a994fb4");
  assert.deepEqual(ev.rejects, [], "the runner recorded no failed contract");
  assert.equal(ev.parity.pres.filter(r => r && r.id && !r.ok).length, 0, "no shipped handler is missing");
  for (const [k, v] of Object.entries(ev.interactions)) assert.equal(v.pass, true, "interaction " + k + " acted on the model");
  assert.ok(Object.keys(ev.interactions).length >= 15, "every Executive interaction is exercised, including the desk jump");
  assert.equal(ev.roles.titlesDiffer, true);
  assert.equal(ev.roles.platesDiffer, true);
  assert.equal(ev.roles.railDiffers, true);
  assert.equal(ev.roles.observerNoExecutiveAction, true);
  assert.equal(ev.roles.observerNoPaper, true);
  const blob = f => { const b = Buffer.from(fs.readFileSync(f).toString("utf8").replace(/\r\n/g, "\n")); return crypto.createHash("sha1").update("blob " + b.length + "\0").update(b).digest("hex"); };
  assert.equal(ev.source.directions.gitBlob, blob(path.join(ROOT, ev.source.directions.file)), "the directions source is the captured source");
  assert.equal(ev.source.styles.gitBlob, blob(path.join(ROOT, ev.source.styles.file)), "the stylesheet is the captured source");
  assert.equal(ev.source.entry.gitBlob, blob(path.join(ROOT, ev.source.entry.file)), "the entry point is the captured source");
  for (const [k, img] of Object.entries(ev.shots)) {
    const file = path.join(ROOT, img.file);
    assert.ok(fs.existsSync(file), k + " exists");
    assert.equal(crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex"), img.sha256, k + " is the captured image");
  }
  for (const w of ["1440", "1920"]) {
    assert.ok(ev.shots["pres-L2@" + w], "President captured at " + w);
    assert.ok(ev.shots["gov-L2@" + w], "Governor captured at " + w);
    assert.ok(ev.shots["obs-LO@" + w], "observer captured at " + w);
    assert.ok(ev.shots["pres-L@" + w], "immutable L captured beside L2 at " + w);
  }
  assert.equal(ev.purity.pres.same, true);
  assert.equal(ev.purity.gov.same, true);
  assert.equal(ev.purity.obs.same, true);
});

test("the roster carries the measurements the shipped cabinet tile carries", () => {
  // Backlog and a court setback are not decoration: production shows both, and a desk that hides them hides
  // why a department is underperforming.
  assert.match(L2, /l2Backlog|unresolved cases/, "the roster names the backlog in the shipped unit");
  assert.match(L2, /court setback/, "the roster names a court setback");
  assert.match(L2, /staffing \$\{Math\.round\(a\.stf\)\}/, "staffing is the agency's own number");
  assert.match(L2, /morale \$\{Math\.round\(a\.mor\)\}/, "morale is the agency's own number");
  // Backlog is written in tenths (exec.js aStp) and the cabinet tile multiplies by 12; the desk must not invent
  // a second unit for the same field.
  assert.match(L2, /Math\.round\(a\.bk \* 12\)/, "the backlog uses the shipped unit");
  assert.match(L2CSS, /\.xp-L2-seatnote\{/, "the measurements have their own quiet row, not a second heading");
});

test("a bill that came through conference is described as a compromise", () => {
  assert.match(L2, /ev === "conference vote"/, "the bill's own history decides whether it is a conference report");
  assert.match(L2, /xp-L2-provenance/, "the compromise is stated on the paper, above the signature row");
  assert.match(L2, /Conference report/, "the folio names it");
});

test("the desk is only drawn for the office that holds it", () => {
  assert.match(L2, /if \(!held\) return X\.LO\(\)/, "out of office L2 hands over instead of drawing a pen nobody holds");
  const ev = JSON.parse(fs.readFileSync(EVIDENCE, "utf8"));
  assert.deepEqual(ev.authorization.forbidden, [], "the hand-over offers no executive action");
  assert.equal(ev.authorization.refusedToDossier, true);
  assert.equal(ev.authorization.standing, true, "the page says why there is no pen");
  assert.equal(ev.authorization.bodyExp, "LO", "the page wears the dossier's stylesheet, not the desk's");
});

test("edge states are produced by the model, not painted for the screenshot", () => {
  const R = fs.readFileSync(RUNNER, "utf8");
  assert.match(R, /exDisaster\(G\.home, "Wildfire", 4\)/, "the emergency fixture uses the model's own disaster entry point");
  assert.match(R, /sub: "disp"/, "the dispute decision is posted in the shape exec.js posts it");
  assert.match(R, /ev: "conference vote"/, "the conference history is the history conference() writes");
  const ev = JSON.parse(fs.readFileSync(EVIDENCE, "utf8"));
  assert.ok(ev.edges.roster.withBacklog >= 1, "a state with a backlog shows it");
  assert.ok(ev.edges.roster.withSetbacks >= 1, "a state with a court setback shows it");
  assert.equal(ev.edges.roster.production, true, "the shipped screen shows the same measurement");
  assert.equal(ev.edges.conference.pass, true, "the conference report is described as one");
  assert.equal(ev.interactions.disputeSue.pass, true, "a dispute ends in a real case");
  assert.equal(ev.interactions.emergencyDeclare.pass, true, "a declared emergency appears on the desk");
  for (const w of ["1440", "1920"]) {
    assert.ok(ev.shots["pres-edge-L2@" + w], "edge President captured at " + w);
    assert.ok(ev.shots["gov-edge-L2@" + w], "edge Governor captured at " + w);
  }
});

test("a budget negotiation arises from play, and concludes through the desk's own control", () => {
  const ev = JSON.parse(fs.readFileSync(EVIDENCE, "utf8"));
  assert.ok(ev.budgetNegotiation.seeds.length >= 3, "several seeds, because one seed is not a cadence");
  assert.ok(ev.budgetNegotiation.seedsWithTalks >= 1, "at least one seed negotiates naturally after Submit");
  for (const s of ev.budgetNegotiation.seeds) {
    if (!s.talks) continue;
    assert.equal(s.talks.accept, true, "seed " + s.seed + " is in talks and the desk offers Accept");
    assert.ok(s.accepted >= 1, "seed " + s.seed + " answered a demand through the real control");
    assert.ok((s.talks.demands || 0) >= 1, "a talks state names what the leaders want");
  }
});

test("saves survive the desk, and the desk survives a long run", () => {
  const ev = JSON.parse(fs.readFileSync(EVIDENCE, "utf8"));
  assert.ok(Object.keys(ev.saves).length >= 5, "every role and edge state is round-tripped");
  for (const [k, s] of Object.entries(ev.saves)) {
    assert.equal(s.version, 11, k + " keeps save version 11 (the desk adds no state)");
    assert.equal(s.roundTrip, true, k + " reloads byte-identically");
    assert.equal(s.renderStable, true, k + " renders identically after the load");
  }
  assert.deepEqual(ev.longrun.faults, [], "a career through its election produces no agency fault");
  assert.equal(ev.longrun.roundTrip, true, "the save still round-trips after the career ends");
  assert.ok(ev.longrun.outOfOffice >= 1, "the run reaches the hand-over, so the dossier is exercised too");
  assert.equal(ev.deskRun.renders, 24, "the desk itself is drawn for 24 quarters");
  assert.deepEqual(ev.deskRun.faults, [], "the desk survives a government that keeps moving");
  assert.equal(ev.deskRun.roundTrip, true);
});
