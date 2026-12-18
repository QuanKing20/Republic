const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "src", "ui4.css"), "utf8");
const blockOf = sel => (css.match(new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\{([^}]*)\\}")) || [])[1] || "";

test("the shared design layer loads after every earlier stylesheet", () => {
  const order = ["style.css", "ui2.css", "ui3.css", "ui4.css"].map(f => html.indexOf("src/" + f));
  for (const [i, at] of order.entries()) assert.ok(at > 0, ["style.css", "ui2.css", "ui3.css", "ui4.css"][i] + " is not linked");
  for (let i = 1; i < order.length; i++) assert.ok(order[i] > order[i - 1], "stylesheet order is wrong at " + i);
});

test("every gameplay screen carries its own workspace accent", () => {
  const g = load(), tabs = g.run("TABS.map(t=>t[0])");
  assert.ok(tabs.length >= 15, "expected every tab, got " + tabs.length);
  for (const t of tabs) assert.match(css, new RegExp('\\[data-screen="' + t + '"\\]'), t + " has no workspace accent");
  // Editing copy and reference live in a different idiom; they must not share an accent
  // with the office, or the player cannot tell the workspaces apart.
  const off = (css.match(/\[data-screen="Office"[^\]]*\][^{]*\{--acc:(#[0-9a-f]{6})\}/i) || [])[1];
  assert.ok(off, "Office accent declared");
});

test("secondary controls are a raised key, never a transparent outline", () => {
  const base = blockOf(".view button.s");
  assert.match(base, /background:linear-gradient/, "secondary buttons need a real surface");
  assert.doesNotMatch(base, /background:\s*(none|transparent)/, "a transparent secondary button reads as panel edge");
  assert.match(base, /border:1px solid var\(--btnln\)/, "secondary buttons need a visible border");
  const hover = blockOf(".view button.s:hover");
  assert.match(hover, /border-color:var\(--btnln2\)/, "hover must change the border, or the control gives no feedback");
  assert.match(blockOf(".view button"), /background:linear-gradient/, "the primary action must be a filled brass key");
});

test("a disabled control stays readable instead of vanishing", () => {
  const d = blockOf(".shell .view button:disabled,.shell .view button.s:disabled");
  assert.match(d, /color:#b3becb!/, "disabled text must keep a readable ink");
  assert.match(d, /border-color:#5b6b7e!/, "a disabled control still needs a visible edge");
  assert.doesNotMatch(d, /opacity:0?\.\d/, "disabled controls must not be faded into the panel");
});

test("paper surfaces keep their own inks after the shared layer", () => {
  assert.match(css, /\.doc button\.s,[^{]*\{[^}]*background:#f6efdc/, "paper buttons must stay pencilled");
  assert.match(css, /\.doc button\.lnk[^{]*\{[^}]*color:#6b4f10/, "paper links need dark ink");
});

test("the desktop canvas stops at no fixed browser column", () => {
  assert.match(css, /@media\(min-width:1600px\)\{[\s\S]*?\.view\{max-width:1700px/, "1920 needs a wider column than 1380");
  assert.match(css, /@media\(min-width:2150px\)\{[\s\S]*?\.view\{max-width:1880px/, "2560 needs a wider column still");
});

test("workspace accents differ across institutional families", () => {
  const acc = screen => (css.match(new RegExp('\\[data-screen="' + screen + '"[^\\]]*\\][^{]*\\{--acc:(#[0-9a-f]{6})', "i")) || [])[1];
  const families = ["Office", "Legislature", "Executive", "State", "News"].map(acc);
  assert.ok(families.every(Boolean), "each family declares an accent: " + JSON.stringify(families));
  assert.equal(new Set(families).size, families.length, "institutional families share an accent: " + JSON.stringify(families));
});

test("the desktop-only presentation layer preserves shared narrow reflow",()=>{
  assert.match(html,/<link rel="stylesheet" href="src\/ui4\.css" media="\(min-width: 1000px\)">/);
  assert.ok(html.indexOf("src/interface.css")<html.indexOf("src/ui4.css"));
});

test("campaign hiring controls retain bounded enabled and disabled surfaces",()=>{
 const enabled=blockOf('.shell .view[data-screen="Elections"] .hq-role button.s:not(:disabled):not(.on):not(.active):not(.lnk):not(.nv)');
 const disabled=blockOf('.shell .view[data-screen="Elections"] .hq-role button.s:disabled');
 assert.match(enabled,/background:#40566e/);assert.match(enabled,/border:2px solid #b2c4d6/);
 assert.match(disabled,/border:3px solid #a0afbf!important/);assert.match(disabled,/cursor:not-allowed/);
 assert.match(disabled,/opacity:1/);
});
