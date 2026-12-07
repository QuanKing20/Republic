// Readability is measurable: WCAG 2.1 contrast for the text/background pairs the desktop review
// named (body, secondary, metadata, brass and paper panels). Small text has to clear 4.5:1.
// Usage: node tools/qa/contrast-report.js [--min=4.5]   exit 1 when a pair misses the target.
const MIN = Number((process.argv.find(a => a.startsWith("--min=")) || "--min=4.5").split("=")[1]);

const hex = h => {
  const v = h.replace("#", "").trim();
  const n = v.length === 3 ? v.split("").map(c => c + c).join("") : v;
  return [0, 2, 4].map(i => parseInt(n.slice(i, i + 2), 16));
};
const lum = h => {
  const [r, g, b] = hex(h).map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (fg, bg) => {
  const a = lum(fg), b = lum(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};

// before is what shipped at #145 before this pass; after is what the stylesheet now applies.
const PAIRS = [
  ["body text on the working navy", "#e4e8ee", "#0e1520", "#0e1520"],
  ["body text, denser panel", "#e4e8ee", "#141d28", "#141d28"],
  ["secondary and metadata on navy", "#a6b2c4", "#131c26", "#131c26"],
  ["secondary on a highlighted card", "#a6b2c4", "#16212c", "#16212c"],
  ["story guidance line", "#a6b2c4", "#101a24", "#101a24"],
  ["result figure labels", "#a9b7c3", "#16212c", "#16212c"],
  ["paper body ink", "#554a36", "#f4eddb", "#f4eddb"],
  ["paper metadata ink", "#6b5a3e", "#f4eddb", "#f4eddb"],
  ["locked option reason", "#b9c7d0", "#192731", "#192731"],
  ["brass key label", "#1c1608", "#d6b25c", "#d6b25c"]
];
const AFTER = {
  "body text on the working navy": "#eef2f7",
  "body text, denser panel": "#eef2f7",
  "secondary and metadata on navy": "#c6d1de",
  "secondary on a highlighted card": "#c6d1de",
  "story guidance line": "#ccd7e3",
  "result figure labels": "#ccd7e2",
  "paper body ink": "#3f3627",
  "paper metadata ink": "#3f3627",
  "locked option reason": "#c6d1de",
  "brass key label": "#1c1608"
};

let bad = 0;
console.log("pair                                 before   after   target");
for (const [label, beforeFg, bg] of PAIRS) {
  const b = ratio(beforeFg, bg), a = ratio(AFTER[label], bg);
  const ok = a >= MIN;
  if (!ok) bad++;
  console.log(`${label.padEnd(36)} ${b.toFixed(2).padStart(6)}  ${a.toFixed(2).padStart(6)}   ${ok ? "pass" : "FAIL"} ${MIN}`);
}
console.log(bad ? `${bad} pair(s) below ${MIN}:1` : `every pair clears ${MIN}:1 for small text`);
if (bad) process.exitCode = 1;
