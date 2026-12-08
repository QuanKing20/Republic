"use strict";
// Secret detection for tracked files and (optionally) the whole history (issue #65). GitHub secret scanning with push protection is already
// enabled on this repository; this check adds a reproducible local/CI gate for the formats that matter here, with exact prefixes and lengths
// so that it stays quiet on ordinary text. It prints the file, line and rule, never the matched value.
//   node tools/qa/secret-scan.js [--history] [--root=DIR]
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const { createHash } = require("node:crypto");
const RULES = [
  ["github-token", /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,})\b/],
  ["anthropic-key", /\bsk-ant-[A-Za-z0-9_-]{32,}\b/],
  ["openai-style-key", /\bsk-(?!ant-)(?:proj-)?[A-Za-z0-9_-]{40,}\b/],
  ["aws-access-key-id", /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ["google-api-key", /\bAIza[0-9A-Za-z_-]{35}\b/],
  ["slack-token", /\bxox[abprs]-[0-9A-Za-z-]{20,}\b/],
  ["huggingface-token", /\bhf_[A-Za-z0-9]{34,}\b/],
  ["private-key-block", /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY(?: BLOCK)?-----/],
  ["credential-url", /\bhttps?:\/\/[^\s\/:@"']{2,}:[^\s\/:@"']{6,}@[A-Za-z0-9.-]+\.[a-z]{2,}/],
];
const BINARY = /\.(webp|png|jpe?g|gif|ico|woff2?|ttf|zip|gz|pdf|mp[34]|wav|ogg|safetensors|bin|pth|onnx)$/i;
/** findings in a text; `allow` lists exact lines that are known test data */
function scanText(text, file, allow = []) {
  const out = [];
  text.split("\n").forEach((line, i) => {
    if (allow.some(a => line===a)) return;
    for (const [rule, re] of RULES) if (re.test(line)) out.push({ file, line: i + 1, rule });
  });
  return out;
}
function trackedFiles(root) { return cp.execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 }).split("\0").filter(f => f && !BINARY.test(f)); }
function scanTree(root, allow) {
  const out = [];
  for (const f of trackedFiles(root)) {
    let s; try { const st = fs.statSync(path.join(root, f)); if (!st.isFile() || st.size > 8 << 20) continue; s = fs.readFileSync(path.join(root, f), "utf8"); } catch (e) { continue; }
    if (s.includes("\0")) continue; out.push(...scanText(s, f, allow));
  }
  const envFiles = trackedFiles(root).filter(f => /(^|\/)\.env(\.|$)/.test(f) && !/\.example$/.test(f)); for (const f of envFiles) out.push({ file: f, line: 0, rule: "tracked-env-file" });
  return out;
}
/** one `git log -p` pass over every ref; -G pre-filters commits with a cheap ERE of the rule prefixes, then the exact JS rules read only the added lines */
const PREFILTER = "gh[pousr]_|github_pat_|sk-|AKIA|ASIA|AIza|xox[abprs]-|hf_|PRIVATE KEY|://[^ /]+:[^ /]+@";
function historyExceptions(entries) {
  if (!Array.isArray(entries)) throw new Error("secret-scan allow list: history must be an array");
  const exceptions = new Map();
  for (const entry of entries) {
    if (!entry || typeof entry.commit !== "string" || !/^[0-9a-f]{40}$/.test(entry.commit) ||
        typeof entry.file !== "string" || !entry.file.trim() || !RULES.some(([rule]) => rule === entry.rule) ||
        typeof entry.why !== "string" || !entry.why.trim()) {
      throw new Error("secret-scan allow list: history entries need a full commit, file, known rule and reason");
    }
    if (entry.lineSha256 !== undefined && (typeof entry.lineSha256 !== "string" || !/^[0-9a-f]{64}$/.test(entry.lineSha256))) {
      throw new Error("secret-scan allow list: lineSha256 must be a full lowercase SHA-256 digest");
    }
    const key = JSON.stringify([entry.commit, entry.file, entry.rule]);
    if (exceptions.has(key)) throw new Error("secret-scan allow list: duplicate history entry");
    exceptions.set(key, entry);
  }
  return exceptions;
}
function collectHistory(root, entries) {
  const exceptions = historyExceptions(entries), out = [], seen = new Set();
  const excused = new Set(), verifiedFixtures = [];
  const txt = cp.execFileSync("git", ["log", "--all", "-p", "--no-color", "--no-ext-diff", "-G", PREFILTER, "--format=@@commit %H"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 30 });
  let commit = "", file = "";
  for (const line of txt.split("\n")) {
    if (line.startsWith("@@commit ")) { commit = line.slice(9); file = ""; continue; }
    if (line.startsWith("+++ ")) { file = line.slice(6); continue; }
    if (!line.startsWith("+") || BINARY.test(file)) continue;
    for (const [rule, re] of RULES) {
      if (!re.test(line)) continue;
      const key = JSON.stringify([commit, file, rule]);
      const exception = exceptions.get(key);
      // Fingerprint the exact added content, excluding only the diff's leading "+" marker.
      if (exception && (!exception.lineSha256 ||
          createHash("sha256").update(line.slice(1)).digest("hex") === exception.lineSha256)) {
        if (exception.lineSha256 && !excused.has(key)) verifiedFixtures.push({ file, commit, rule });
        excused.add(key);
        continue;
      }
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ file, commit: commit.slice(0, 10), rule });
    }
  }
  return { findings: out, excused: excused.size, verifiedFixtures };
}
function scanHistory(root, entries = []) { return collectHistory(root, entries).findings; }
function main() {
  const a = process.argv.slice(2), root = path.resolve((a.find(x => x.startsWith("--root=")) || "").slice(7) || path.join(__dirname, "../.."));
  const allowFile = path.join(root, "tools/qa/data/secret-scan-allow.json");
  const { lines = [], history = [] } = fs.existsSync(allowFile) ? JSON.parse(fs.readFileSync(allowFile, "utf8")) : {};
  const tree = scanTree(root, lines);
  const hist = a.includes("--history") ? collectHistory(root, history) : null;
  console.log(JSON.stringify({ trackedFilesScanned: trackedFiles(root).length, treeFindings: tree.length, historyScanned: !!hist, historyFindings: hist ? hist.findings.length : "not scanned", historyExcused: hist ? hist.excused : 0 }));
  for (const f of tree) console.log(`TREE ${f.file}:${f.line} ${f.rule}`);
  for (const f of hist?.verifiedFixtures || []) console.log(`HISTORY VERIFIED TEST FIXTURE ${f.commit} ${f.file} ${f.rule}`);
  for (const f of hist?.findings || []) console.log(`HISTORY ${f.commit} ${f.file} ${f.rule}`);
  process.exitCode = tree.length || hist?.findings.length ? 1 : 0;
}
if (require.main === module) main();
module.exports = { scanText, scanTree, scanHistory, RULES };
