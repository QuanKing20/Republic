"use strict";
// Advisory symbol and test locator for the development inner loop, not a parser or a coverage gate.
const fs = require("node:fs"), path = require("node:path"), { execFileSync } = require("node:child_process");
function tokens(s) { return String(s).toLowerCase().match(/[a-z0-9_]+/g) || []; }
function scan(files) {
  const symbols = [], tests = [];
  for (const { file, text } of files) {
    if (/^tests\/[^/]+\.test\.js$/.test(file)) { tests.push({ file, words: new Set(tokens(text)) }); continue; }
    if (!/^src\/[^/]+\.js$/.test(file)) continue;
    text.split(/\r?\n/).forEach((line, i) => {
      if (/^\s*(?:\/\/|\/\*|\*)/.test(line)) return;
      const rx = /(?:\bfunction\s+([\w$]+)\s*\(|(?:^|;)\s*(?:const|let|var)\s+([\w$]+)\s*=)/g;
      for (const m of line.matchAll(rx)) symbols.push({ file, line: i + 1, name: m[1] || m[2] });
    });
  }
  return { symbols, tests };
}
function locate(index, query, limit = 25) {
  const terms = [...new Set(tokens(query))];
  if (!terms.length) throw new Error("provide a symbol or subsystem name");
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error("invalid limit");
  return index.symbols.map(s => {
    const name = s.name.toLowerCase(), file = s.file.toLowerCase();
    const score = terms.reduce((n, t) => n + (name === t ? 10 : name.includes(t) ? 5 : file.includes(t) ? 2 : 0), 0);
    return { ...s, score };
  }).filter(s => s.score > 0).sort((a,b) => b.score-a.score || a.file.localeCompare(b.file) || a.line-b.line).slice(0, limit).map(s => ({
    ...s, suggestedTests: index.tests.filter(t => t.words.has(s.name.toLowerCase()) || t.file === s.file.replace(/^src\//, "tests/").replace(/\.js$/, ".test.js")).map(t => t.file).sort().slice(0, 12)
  }));
}
function readRepository(root) {
  const git = args => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 16*1024*1024 });
  const files = git(["ls-files", "-z", "--", "src", "tests"]).split("\0").filter(f => /^(?:src\/[^/]+\.js|tests\/[^/]+\.test\.js)$/.test(f));
  const records = [], omitted = [];
  for (const file of files) {
    const p = path.join(root, file);
    try { const st = fs.lstatSync(p); if (!st.isFile() || st.size > 4*1024*1024) { omitted.push(file); continue; } records.push({file, text: fs.readFileSync(p, "utf8")}); }
    catch (e) { if (e.code !== "ENOENT") throw e; omitted.push(file); }
  }
  return { revision: git(["rev-parse", "HEAD"]).trim(), dirty: !!git(["status", "--porcelain", "--untracked-files=normal"]).trim(), omitted, index: scan(records) };
}
if (require.main === module) {
  try {
    const {revision, dirty, omitted, index} = readRepository(path.resolve(__dirname, "../.."));
    console.log(JSON.stringify({revision, dirty, omitted, advisory: "lexical candidates only; not a dependency graph or proof of test coverage; untracked files excluded", symbolsIndexed: index.symbols.length, results: locate(index, process.argv.slice(2).join(" "))}, null, 2));
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
module.exports = { scan, locate, readRepository };
