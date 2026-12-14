// Run at the evidence root with the same arguments as desktop-recovery.js.
// Add one screenshot after the original winner assertion without changing the game.
const fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync("tools/qa/desktop-recovery.js","utf8");
const needle='assert.equal(result,night.winner+" wins");';
if(source.split(needle).length!==2)throw Error("Review updated recovery script");
require("node:vm").compileFunction(source.replace(needle,needle+
  '\n    await p.screenshot({path:output});'),["require","output"])(require,path.join(__dirname,"winner.png"));
