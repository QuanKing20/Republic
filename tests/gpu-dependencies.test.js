"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const read = p => fs.readFileSync(path.resolve(__dirname, "..", p), "utf8");
const lock = read("tools/gpu/requirements-gpu.txt");
function verify(text) {
  const pins = new Map();
  const flags = new Set(["--only-binary :all:", "--require-hashes"]);
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.startsWith("#") || flags.delete(line)) continue;
    const match = /^([a-z0-9-]+)==([a-z0-9.]+)(?: --hash=sha256:[0-9a-f]{64})+$/.exec(line)
      || /^(torch|torchvision) @ https:\/\/download\.pytorch\.org\/whl\/cu130\/\1-([0-9.]+)%2Bcu130-cp312-cp312-win_amd64\.whl#sha256=[0-9a-f]{64}$/.exec(line);
    assert.ok(match, "Unreviewed source or unpinned artifact: "+line);
    assert.ok(!pins.has(match[1]));
    pins.set(match[1], match[2]);
  }
  assert.equal(flags.size, 0);
  for (const [name, v] of Object.entries({torch:"2.13.0", torchvision:"0.28.0", transformers:"5.27.1",
    diffusers:"0.43.0", accelerate:"1.16.0", peft:"0.22.0", pillow:"13.0.0"}))
    assert.equal(pins.get(name), v, name);
}
test("Windows artwork installation is hash locked and rejects downgrade, source substitution and incomplete records", () => {
  verify(lock);
  for (const bad of [lock.replace("5.27.1","4.52.4"),lock.replace("download.pytorch.org","example.invalid"),
    lock.replace("--require-hashes",""),lock.replace(/ --hash=sha256:\w+/, ""), lock+"torch>=2\n"])
    assert.throws(() => verify(bad), assert.AssertionError);
  const script = read("scripts/windows/setup-python-gpu.ps1");
  assert.doesNotMatch(script,/requirements-lock|pip install --upgrade/);
  assert.match(script,/Test-Path -LiteralPath \$target.*throw/);
});
test("all production diffusion loads require an immutable revision and safe tensors", () => {
  const src = ["gen","scene_factory"].map(f => read("tools/portraits_ai/"+f+".py")).join("\n");
  const calls = src.split("\n").filter(s=>/\.(from_pretrained|load_lora_weights)\(/.test(s));
  assert.equal(calls.length,3);
  for (const call of calls) {
    assert.match(call,/revision="[a-f0-9]{40}"/);
    assert.match(call,/use_safetensors=True/);
    if (call.includes("from_pretrained")) assert.match(call,/trust_remote_code=False/);
  }
  const preview = read(".github/workflows/art-coherence-preview.yml");
  assert.doesNotMatch(preview,/torch==2\.7\.1|transformers==4\.52\.4|Pillow==12\.3\.0|CairoSVG==2\.8\.2/);
});
