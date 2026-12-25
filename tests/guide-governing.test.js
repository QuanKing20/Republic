// The guide's governing topics must say what the code does: line-item veto states, emergency renewal and impeachment.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const read = f => fs.readFileSync(path.join(__dirname, "..", "desktop-preview/src", f), "utf8");
const enc = read("encyc.js"), cong = read("congress.js"), exec = read("exec.js");
const topic = id => { const i = enc.indexOf(`{id:"${id}"`); assert.ok(i >= 0, id + " is in the guide"); return enc.slice(i, enc.indexOf("`)},", i)); };
test("the veto topic names exactly the states the code leaves without a line-item veto", () => {
  const codes = /NOILV=new Set\(\[([^\]]+)\]/.exec(cong)[1].match(/[A-Z]{2}/g);
  const names = { IN: "Indiana", NV: "Nevada", NH: "New Hampshire", NC: "North Carolina", RI: "Rhode Island", VT: "Vermont" };
  const t = topic("gov-veto");
  assert.equal(codes.length, 6, "6 states have no line-item veto, leaving 44");
  for (const c of codes) assert.ok(t.includes(names[c]), names[c]);
  assert.ok(t.includes("In 44 states"));
});
test("the emergency topic matches the renewal and veto rules the game applies", () => {
  const t = topic("gov-emergency");
  assert.match(t, /notice of continuation/); assert.match(t, /two thirds of both chambers/);
  assert.match(exec, /Renew for one more year/, "the inbox offers the renewal the guide describes");
  assert.match(exec, /e\.q1=G\.n\.q\+4/, "a renewal runs one more year (four quarters)");
});
test("the impeachment topic matches the trial rules in the code", () => {
  const t = topic("gov-impeach");
  assert.match(t, /majority/); assert.match(t, /two thirds/);
  assert.match(exec, /two thirds were needed to convict/);
  assert.match(exec, /Mount a public defense/);
});

// ---- topics that state a rule or a number: each is derived from the code's own tables
const STN = eval("(" + /const STN=(\{[^}]+\})/.exec(read("ui.js"))[1] + ")");
const setOf = (src, name) => new Set(new RegExp(name + '=new Set\\("([^"]+)"').exec(src)[1].split(" "));
const listNames = codes => [...codes].map(c => STN[c]);
const inText = (t, names) => { for (const n of names) assert.ok(t.includes(n), n + " missing"); };
const textOf = t => t.replace(/<[^>]+>/g, " ");
test("session topic lists exactly the carry-over states the code uses", () => {
  const carry = setOf(cong, "CARRY"), t = topic("proc-session");
  assert.equal(carry.size, 26); assert.ok(t.includes("In 26 states"));
  inText(t, listNames(carry));
  const outside = Object.keys(STN).filter(c => !carry.has(c));
  const listed = /<li>In 26 states[\s\S]*?<\/li>/.exec(t)[0];
  for (const c of outside) assert.ok(!new RegExp("\\b" + STN[c] + "\\b").test(listed), STN[c] + " is not a carry-over state");
  for (const n of ["Montana", "Nevada", "North Dakota", "Texas"]) assert.ok(t.includes(n));
  assert.match(cong, /\["MT","NV","ND","TX"\]/);
});
test("term-limit topic matches the TLIM table and the governor rules", () => {
  const camp = read("campaign.js"), tl = eval("(" + /const TLIM=(\{[^;]+\});/.exec(camp)[1] + ")"), t = textOf(topic("elec-limits"));
  const by = y => Object.keys(tl).filter(c => tl[c][0] === y);
  assert.equal(by(8).length + by(12).length, Object.keys(tl).length, "only 8 and 12 year limits");
  const sec = y => new RegExp(y === 8 ? "Eight years:([^.]*)\\." : "Twelve years:([^.]*)\\.").exec(t)[1];
  for (const y of [8, 12]) { inText(sec(y), by(y).map(c => STN[c])); for (const c of Object.keys(STN).filter(c => !by(y).includes(c))) assert.ok(!new RegExp("\\b" + STN[c] + "\\b").test(sec(y)), STN[c] + " is not an " + y + "-year state"); }
  assert.match(camp, /thirteen states set no limit/); assert.match(camp, /nine states have a lifetime limit/);
  assert.equal(/GVLIFE=new Set\(\[([^\]]+)\]/.exec(camp)[1].match(/"[A-Z]{2}"/g).length, 9);
  assert.ok(t.includes("Thirteen states set no limit") && t.includes("nine allow two terms in a lifetime"));
});
test("runoff topic matches the RUNOFF thresholds", () => {
  const ro = eval("(" + /const RUNOFF=(\{[^}]+\})/.exec(read("contest.js"))[1] + ")"), t = textOf(topic("elec-runoff"));
  const at = v => Object.keys(ro).filter(c => ro[c] === v);
  assert.deepEqual(Object.values(ro).filter((v, i, a) => a.indexOf(v) === i).sort(), [30, 35, 50]);
  inText(/A majority \(50%\):([^.]*)\./.exec(t)[1], at(50).map(c => STN[c]));
  inText(/30%: ([^.]*)\./.exec(t)[1], at(30).map(c => STN[c])); inText(/35%: ([^.]*?),/.exec(t)[1], at(35).map(c => STN[c]));
  assert.match(read("contest.js"), /C\.k!="pres"/, "the presidential primary has no runoff");
});
test("vacancy topic matches the Senate vacancy table", () => {
  const sv = eval("(" + /const SVAC=(\{[^}]+\})/.exec(read("mind.js"))[1] + ")"), t = textOf(topic("gov-vacancy"));
  const kind = k => Object.keys(sv).filter(c => sv[c] === k).map(c => STN[c]);
  inText(/Special election only:([^.]*)\./.exec(t)[1], kind("S")); inText(/same party required:([^.]*)\./.exec(t)[1], kind("P"));
  inText(/departing senator’s party:([^.]*)\./.exec(t)[1], kind("L").filter(n => n !== "Utah")); assert.ok(t.includes("Utah"));
});
test("disaster, start and campaign-money topics quote the numbers the code uses", () => {
  const ex = read("exec.js"), fs0 = read("fiscal.js"), co = read("contest.js");
  assert.match(ex, /DRF_BASE=20261,FEDSHARE=\.75/); assert.ok(textOf(topic("gov-disaster")).includes("$20.3 billion") && textOf(topic("gov-disaster")).includes("75%"));
  assert.match(fs0, /def0:5\.8,debt0:1\.01/); const st = textOf(topic("eco-start")); assert.ok(st.includes("5.8% of GDP") && st.includes("101%"));
  assert.match(co, /k=="seat"\?1\.7\*P/); assert.match(co, /k=="ss"\?1\.4\*P/); assert.match(co, /k=="ush"\?2790/); assert.match(co, /k=="uss"\?26530\*sq/); assert.match(co, /k=="gov"\?26800\*sq/); assert.match(co, /sq=Math\.pow\(h\.pop\/6\.7,\.47\)/); assert.match(co, /:1074000/);
  const m = textOf(topic("poll-scale")); for (const s of ["$2.8 million", "$26.5 million", "$1.07 billion", "$26.8 million", "power 0.47", "$1.70", "$1.40"]) assert.ok(m.includes(s), s);
});

test("confirmation topic matches the vote rule", () => {
  const t = textOf(topic("gov-confirm"));
  assert.match(exec, /r\.ok=r\.y>C\.length\/2/, "a nominee needs a majority of the confirming chamber");
  assert.match(exec, /confirmationCh=l=>l==="S"&&G\.home==="NE"\?"SH"/); assert.ok(t.includes("Nebraska"));
  for (const w of ["ideology", "ethics", "judicial philosophy", "acting head"]) assert.ok(t.includes(w), w);
});

test("overlapping guide topics were merged, and their content survives", () => {
  const help = read("help.js"), all = help + enc, has = id => all.includes(`{id:"${id}"`);
  for (const gone of ["trouble", "tips", "courts", "proc-example", "exec", "policy", "people"]) assert.ok(!has(gone), gone + " was merged away");
  const part = (src, id) => { const i = src.indexOf(`{id:"${id}"`); assert.ok(i >= 0, id); return src.slice(i, src.indexOf("\n{id:\"", i + 5)); };
  assert.ok(part(help, "faq").includes("I cannot file a bill") && part(help, "faq").includes("Skip to results"));
  assert.ok(topic("tips-career").includes("Do few things well"));
  assert.ok(topic("gov-cases").includes("Vacancies"));
  assert.ok(part(help, "s-people").includes("Groups") && (part(help, "econ") + (enc.includes('{id:"econ"') ? topic("econ") : "")).includes("federal only"));
  for (const s of ["Needs your attention", "Last quarters"]) assert.ok(!all.includes(s), "names a screen section that no longer exists: " + s);
});
