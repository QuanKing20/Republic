const fs = require("node:fs"), assert = require("node:assert/strict"), path = require("node:path"), crypto = require("node:crypto"), cp = require("node:child_process");
const root = path.resolve(process.argv[2] || "."), pin = process.argv[3] || "aa9614abc6947886206272fddb882d678404b88d";
const h = b => crypto.createHash("sha256").update(b).digest("hex"), read = (r, p) => fs.readFileSync(path.join(r, p));
const pkg = path.join(root, "desktop-preview");
const git = args => cp.execFileSync("git", args, { cwd: root, encoding: "utf8" }).split(/\r?\n/).filter(Boolean);
// 1. All desktop runtime bytes match the package inventory and launcher pins it.
const raw = read(pkg, "tools/runtime-profile/inventory.json"), inv = JSON.parse(raw);
const launch = read(pkg, "tools/runtime-profile/launch.cjs").toString("utf8");
const sha = launch.match(/const INVENTORY_SHA="([a-f0-9]{64})";/);
assert(sha, "launcher inventory pin missing");
assert.equal(h(raw), sha[1], "launcher inventory pin mismatch");
assert.equal(Object.keys(inv).length, 2084, "unexpected package file count");
for (const [k, v] of Object.entries(inv)) assert.equal(h(read(pkg, k)), v, "package hash mismatch: " + k);
// 2. The change is presentation-only: only the new stylesheet, its link and the two package pins.
const changed = git(["diff", "--name-only", pin, "--", "desktop-preview"]).sort();
assert.deepEqual(changed, ["desktop-preview/index.html", "desktop-preview/src/ch146-desktop-polish.css", "desktop-preview/tools/runtime-profile/inventory.json", "desktop-preview/tools/runtime-profile/launch.cjs"], "unexpected desktop-preview change list: " + changed.join(", "));
assert.deepEqual(git(["diff", "--name-only", "--diff-filter=A", pin, "--", "desktop-preview"]), ["desktop-preview/src/ch146-desktop-polish.css"], "only the CH146 stylesheet may be added under desktop-preview");
assert.deepEqual(git(["diff", "--name-only", "--diff-filter=M", pin, "--", "desktop-preview"]).sort(), ["desktop-preview/index.html", "desktop-preview/tools/runtime-profile/inventory.json", "desktop-preview/tools/runtime-profile/launch.cjs"], "only index.html and the two package pins may change under desktop-preview");
const html = read(pkg, "index.html").toString("utf8");
assert(html.includes('<link rel="stylesheet" href="src/ch144-refinement.css">\n<link rel="stylesheet" href="src/ch146-desktop-polish.css">\n</head>'), "CH146 stylesheet must be linked last before </head>");
// 3. Exactly one new CSS entry and one updated index.html entry versus the pin.
const oldInv = JSON.parse(cp.execFileSync("git", ["show", pin + ":desktop-preview/tools/runtime-profile/inventory.json"], { cwd: root, encoding: "utf8" }));
assert.deepEqual(Object.keys(inv).filter(k => !oldInv[k]), ["src/ch146-desktop-polish.css"], "only the CH146 stylesheet may be added");
assert.deepEqual(Object.keys(oldInv).filter(k => oldInv[k] !== inv[k]), ["index.html"], "only index.html may change among existing package files");
// 4. No art, catalog, asset, gameplay or runtime script change anywhere in the branch diff.
const all = [...git(["diff", "--name-only", pin]), ...git(["ls-files", "--others", "--exclude-standard"])];
const allowed = /^(desktop-preview\/(index\.html|src\/ch146-desktop-polish\.css|tools\/runtime-profile\/(inventory\.json|launch\.cjs))|candidate-qa\/(ch146-desktop-ui\.cjs|verify-ch146\.cjs|ch146-desktop-ui-receipt\.json)|docs\/ch146-desktop-ui\/)/;
assert.deepEqual(all.filter(f => !allowed.test(f)), [], "paths outside the CH146 presentation/layout scope");
assert.equal(read(pkg, "src/justice.js").equals(Buffer.from(cp.execFileSync("git", ["show", pin + ":desktop-preview/src/justice.js"], { cwd: root }))), true, "justice.js must remain at the pin (do not absorb #605)");
console.log("PASS CH146 static scope: 2084 package pins, 4 presentation files vs pin " + pin.slice(0, 7) + ", no art/runtime/gameplay edits");
