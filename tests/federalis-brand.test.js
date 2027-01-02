"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");

test("Federalis branding covers both games and all desktop launchers", () => {
  for (const dir of [root, process.env.FEDERALIS_BUILD || path.join(root, "desktop-preview")]) {
    const files = fs.readdirSync(dir).filter(f => /\.(html|cmd|txt)$/i.test(f));
    for (const f of fs.readdirSync(path.join(dir, "src"), {recursive:true})) {
      if (/\.(js|css|json|html)$/i.test(f)) files.push(path.join("src", f));
    }
    assert.match(fs.readFileSync(path.join(dir,"index.html"),"utf8"), /<title>Federalis/);
    assert.ok(files.includes("START-FEDERALIS.cmd"));
    for (const f of files) {
      // Allow only the legacy database, preview prefix and import checks.
      const text = fs.readFileSync(path.join(dir,f),"utf8")
        .replace('"federalis-careers-v1":"republic-careers-v1"', "")
        .replace('"federalis-techruntime-ch106-v1":"republic-techruntime-ch106-v1"', "")
        .replace('current.replace(/^federalis\\./,"republic.")', "")
        .replace('x.app!=="republic"', "")
        // The save mark keeps the first name, so careers still open in copies sent before the rename.
        .replace('saveSnap=()=>({app:"republic"', "");
      assert.equal(/republic(?!an)/i.test(f+" "+text),false,"Old brand in "+f);
    }
  }
});
