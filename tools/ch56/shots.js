// Screenshots only (same capture as browser.js step 4). Usage: node tools/ch56/shots.js [--out=qa/ch56] [--only=scenarioId]
process.argv.push("--only=shots"); require("./browser.js");
