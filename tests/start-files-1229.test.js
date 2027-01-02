"use strict";
// Every file a player double-clicks must work on a PC without Node.js: it uses the Node that ships in runtime\, directly or through START-FEDERALIS.cmd.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const dir = path.join(__dirname, "../desktop-preview"), files = fs.readdirSync(dir).filter(f => /\.cmd$/i.test(f));
test("each .cmd file looks for the bundled Node first and never calls plain node", () => {
  assert.deepEqual(files.sort(), ["PLAY-FEDERALIS.cmd", "ROLLBACK.cmd", "START-FEDERALIS.cmd", "STOP-FEDERALIS.cmd"]);
  for (const f of files) {
    const s = fs.readFileSync(path.join(dir, f), "latin1"), L = s.split("\r\n");
    assert.ok(!/[^\r]\n/.test(s), f + " has Windows line endings");
    assert.ok(!L.some(l => /^\s*(call\s+)?"?node(\.exe)?"?\s/i.test(l)), f + " calls plain node");
    const own = L.findIndex(l => l === 'set "NODE_EXE=%~dp0runtime\\node.exe"'), viaStart = L.some(l => l.startsWith('call "%~dp0START-FEDERALIS.cmd"'));
    assert.ok(own >= 0 || viaStart, f + " uses the bundled Node");
    if (own >= 0) assert.equal(L[own + 1], 'if not exist "%NODE_EXE%" set "NODE_EXE=node.exe"', f);
  }
});
