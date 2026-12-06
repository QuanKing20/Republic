// Claude 2 QA lane (issue #65, PR #97/#104): the seven advisory matches in the installed GPU/ComfyUI environments were reviewed against the
// code that actually calls these libraries. These tests keep that review honest: a new advisory, a new call to a vulnerable API, an unpinned
// model download or an unsafe loader fails here until it is reviewed.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const X = require("../tools/qa/dependency-exposure"), ledger = JSON.parse(fs.readFileSync(X.LEDGER, "utf8"));
const osv = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "osv-installed-stack-2026-12-06.json"), "utf8"));
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "depx-"));
function repo(files) { const d = tmp(); for (const [f, s] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), s); } return d; }

test("the ledger is well formed: every group has symbols, exposure and an action, and no verdict contradicts its usage", () => {
  assert.deepEqual(X.validateLedger(ledger), []);
  const bad = JSON.parse(JSON.stringify(ledger)); bad.packages[2].groups[0].used = "yes"; bad.packages[2].groups[0].verdict = "not-affected-by-use";
  assert.match(X.validateLedger(bad).join("\n"), /cannot be 'not affected by use' while the API is used/);
  const dup = JSON.parse(JSON.stringify(ledger)); dup.packages[0].groups[0].advisories.push(dup.packages[0].groups[0].advisories[0]); assert.match(X.validateLedger(dup).join("\n"), /duplicate advisory/);
});

test("all 80 advisory matches in the 2026-12-06 installed-stack audit are reviewed, and a new one is not", () => {
  const n = osv.rows.reduce((s, r) => s + r.checks[0].advisories.length, 0); assert.equal(n, 80);
  const r = X.reviewAgainstOsv(ledger, osv); assert.deepEqual(r.unreviewed, []); assert.deepEqual(r.resolved, [], "nothing in the ledger is missing from the audit");
  const fresh = JSON.parse(JSON.stringify(osv)); fresh.rows[0].checks[0].advisories.push("GHSA-new-fake-0001"); fresh.rows.push({ ecosystem: "PyPI", name: "pillow", installedVersion: "13.0.0", environments: ["x"], checks: [{ kind: "exact", queriedVersion: "13.0.0", advisories: ["PYSEC-9999-1"] }] });
  assert.deepEqual(X.reviewAgainstOsv(ledger, fresh).unreviewed.map(x => x.advisory).sort(), ["GHSA-new-fake-0001", "PYSEC-9999-1"]);
  const patched = JSON.parse(JSON.stringify(osv)); patched.rows = patched.rows.filter(x => x.name !== "filelock"); assert.equal(X.reviewAgainstOsv(ledger, patched).resolved.length, 30, "an upgraded package shows its entries as resolved");
});

test("the ledger's usage claims hold in today's repository", () => { assert.deepEqual(X.checkUsageClaims(ledger), []); });

test("a call to a vulnerable API that the ledger calls unused is reported, and so is a 'used' API that disappeared", () => {
  const L = { packages: [{ name: "torch", version: "2.7.1", groups: [{ id: "g", advisories: ["A"], symbols: ["jit.script"], used: "no" }, { id: "h", advisories: ["B"], symbols: ["from_pretrained"], used: "yes" }] }] };
  const d = repo({ "tools/a.py": "x = torch.jit.script(m)\n" });
  require("node:child_process").execFileSync("git", ["init", "-q"], { cwd: d }); require("node:child_process").execFileSync("git", ["add", "-A"], { cwd: d });
  const problems = X.checkUsageClaims(L, d, X.sourceFiles(d)).join("\n");
  assert.match(problems, /not used, but jit\.script in tools\/a\.py/); assert.match(problems, /says the API is used, but none of from_pretrained/);
});

test("model downloads pin an immutable commit, except the sites the ledger lists as open", () => {
  const f = X.modelLoadFindings(); assert.deepEqual(f.unsafe, [], "no trust_remote_code=True, torch.load, pickle or weights_only=False");
  const open = ledger.openFindings.unpinnedModelLoads.map(x => x.file).sort();
  assert.deepEqual([...new Set(f.unpinned.map(x => x.file))].sort(), open, "unpinned sites equal the documented open findings; pin one and remove it from the ledger");
  assert.ok(f.unpinned.length >= 1 && open.length >= 1, "the check can find something (guards against a scan that silently matches nothing)");
});

test("the model-load scanner tells pinned, branch-named, unsafe and commented calls apart", () => {
  const sha = "a".repeat(40), d = repo({
    "tools/good.py": `REV='${sha}'\nm=AutoModel.from_pretrained('x/y',revision=REV,use_safetensors=True,trust_remote_code=False)\nhf_hub_download('x/y','w.safetensors',revision='${sha}')\n`,
    "tools/branch.py": "m=AutoModel.from_pretrained('x/y',revision='main')\n",
    "tools/none.py": "p=Pipe.from_pretrained('x/y',torch_dtype=t)\n",
    "tools/unsafe.py": `REV='${sha}'\nm=A.from_pretrained('x',revision=REV,trust_remote_code=True)\nw=torch.load('a.pth')\n`,
    "tools/commented.py": "# m=A.from_pretrained('x')\n",
  });
  require("node:child_process").execFileSync("git", ["init", "-q"], { cwd: d }); require("node:child_process").execFileSync("git", ["add", "-A"], { cwd: d });
  const r = X.modelLoadFindings(d, X.sourceFiles(d));
  assert.deepEqual(r.unpinned.map(x => x.file).sort(), ["tools/branch.py", "tools/none.py"]);
  assert.deepEqual(r.unsafe.map(x => x.why).sort(), ["torch.load (pickle)", "trust_remote_code=True"]);
  assert.equal(X.calls("a(b(c), d) e(f)", "a")[0].text, "a(b(c), d)", "nested parentheses stay balanced");
});

test("workflow pip installs are exact, so a CI run cannot silently change library versions", () => {
  assert.deepEqual(X.floatingPipInstalls(), [], "pin every 'pip install' in .github/workflows with ==");
  const d = repo({ ".github/workflows/w.yml": "jobs:\n  a:\n    steps:\n      - run: python -m pip install Pillow\n      - run: python -m pip install --index-url https://x/cpu torch==2.7.1\n      - run: python -m pip install numpy>=2\n" });
  require("node:child_process").execFileSync("git", ["init", "-q"], { cwd: d }); require("node:child_process").execFileSync("git", ["add", "-A"], { cwd: d });
  assert.deepEqual(X.floatingPipInstalls(d).map(x => x.spec), ["Pillow", "numpy>=2"]);
});

test("the ledger's facts about the environments match the published inventory", () => {
  const byEnv = {}; for (const p of ledger.packages) for (const e of p.environments) (byEnv[e] ||= []).push(p.name + "==" + p.version);
  assert.deepEqual(Object.keys(ledger.environments).sort(), Object.keys(byEnv).sort(), "every affected environment is described");
  assert.deepEqual(byEnv["running-comfy-python"], ["filelock==4.2.4"], "ComfyUI's only match is filelock; nothing else there needs to change");
  assert.equal(ledger.packages.filter(p => p.groups.some(g => g.verdict === "needs-action")).length, 1, "only diffusers needs action; it is the one used vulnerable entry point without a pinned source");
});
