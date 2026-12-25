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
