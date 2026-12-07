// Reproducible artwork benchmark against a locally running ComfyUI.
//
//   node tools/art/comfy-bench.js --out=qa-report/art [--seeds=101,102,103]
//        [--base=http://127.0.0.1:8188] [--configs=tools/art/configs.json]
//
// It reports, per configuration: wall time, peak measured VRAM (nvidia-smi
// samples), system memory, PNG integrity, and usable images per minute. A
// configuration whose required model files are absent is marked blocked with the
// missing paths; nothing is downloaded and no dependency is upgraded.
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { spawnSync } = require("child_process");
const arg = (k, d) => { const hit = process.argv.find(a => a.startsWith("--" + k + "=")); return hit ? hit.slice(k.length + 3) : d; };
const BASE = arg("base", "http://127.0.0.1:8188").replace(/\/$/, "");
const OUT = path.resolve(arg("out", path.join(__dirname, "..", "..", "qa-report", "art")));
const SEEDS = arg("seeds", "101,102,103").split(",").map(Number);
const ROOT = path.resolve(__dirname, "..", "..");
const COMFY = process.env.COMFY_DIR || "D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/ComfyUI";

const ONLY = (arg("only", "") || "").split(",").filter(Boolean);
const CONTROL = { ipadapter: "republic-ref/reference.png", canny: "republic-ref/canny.png", depth: "republic-ref/depth.png" };
const SCENES = [
  { id: "statehouse", prompt: "editorial illustration of an American state legislative chamber at dusk, brass rails, worn leather desks, warm lamplight, deep navy shadows, painterly, no text, no people", negative: "text, watermark, logo, people, faces, blurry, low contrast" },
  { id: "oval", prompt: "editorial illustration of the Oval Office at golden hour, tall windows, heavy drapes, presidential desk, warm rim light, painterly, quiet, no text, no people", negative: "text, watermark, logo, people, faces, blurry, low contrast" },
];

const CONFIGS = [
  { id: "sdxl", label: "Plain SDXL base 1.0, fp16", checkpoint: "sd_xl_base_1.0.safetensors", stack: [], models: ["checkpoints/sd_xl_base_1.0.safetensors"] },
  { id: "ipadapter", label: "SDXL + IP-Adapter (ViT-H)", checkpoint: "sd_xl_base_1.0.safetensors", stack: ["ipadapter"], models: ["ipadapter/ip-adapter_sdxl_vit-h.safetensors", "clip_vision/CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors"] },
  { id: "ipadapter-canny", label: "SDXL + IP-Adapter + Canny", checkpoint: "sd_xl_base_1.0.safetensors", stack: ["ipadapter", "canny"], models: ["ipadapter/ip-adapter_sdxl_vit-h.safetensors", "clip_vision/CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors", "controlnet/controlnet-canny-sdxl-1.0.safetensors"] },
  { id: "ipadapter-depth", label: "SDXL + IP-Adapter + Depth", checkpoint: "sd_xl_base_1.0.safetensors", stack: ["ipadapter", "depth"], models: ["ipadapter/ip-adapter_sdxl_vit-h.safetensors", "clip_vision/CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors", "controlnet/controlnet-depth-sdxl-1.0.safetensors"] },
];

const sha256 = file => new Promise((res, rej) => {
  const h = crypto.createHash("sha256"), s = fs.createReadStream(file);
  s.on("data", d => h.update(d)).on("end", () => res(h.digest("hex"))).on("error", rej);
});
const gpu = () => {
  const r = spawnSync("nvidia-smi", ["--query-gpu=memory.used,utilization.gpu", "--format=csv,noheader,nounits"], { encoding: "utf8" });
  if (r.status !== 0) return null;
  const [used, util] = r.stdout.trim().split(/\n/)[0].split(",").map(s => +s.trim());
  return { usedMB: used, utilPct: util };
};
const png = buf => {
  if (buf.length < 33 || buf.readUInt32BE(0) !== 0x89504e47) return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), bytes: buf.length };
};
const api = async (p, opts) => {
  const r = await fetch(BASE + p, opts);
  if (!r.ok) throw new Error(p + " " + r.status + " " + (await r.text()).slice(0, 200));
  return r;
};

function workflow(cfg, scene, seed) {
  const wf = {
    1: { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: cfg.checkpoint } },
    2: { class_type: "CLIPTextEncode", inputs: { text: scene.prompt, clip: ["1", 1] } },
    3: { class_type: "CLIPTextEncode", inputs: { text: scene.negative, clip: ["1", 1] } },
    4: { class_type: "EmptyLatentImage", inputs: { width: 1024, height: 576, batch_size: 1 } },
    5: { class_type: "KSampler", inputs: { seed, steps: 30, cfg: 7, sampler_name: "dpmpp_2m", scheduler: "karras", denoise: 1, model: ["1", 0], positive: ["2", 0], negative: ["3", 0], latent_image: ["4", 0] } },
    6: { class_type: "VAEDecode", inputs: { samples: ["5", 0], vae: ["1", 2] } },
    7: { class_type: "SaveImage", inputs: { filename_prefix: "republic-bench/" + cfg.id + "-" + scene.id + "-" + seed, images: ["6", 0] } },
  };
  let model = ["1", 0], positive = ["2", 0], negative = ["3", 0];
  if (cfg.stack.includes("ipadapter")) {
    wf[8] = { class_type: "LoadImage", inputs: { image: CONTROL.ipadapter } };
    wf[9] = { class_type: "IPAdapterModelLoader", inputs: { ipadapter_file: "ip-adapter_sdxl_vit-h.safetensors" } };
    wf[10] = { class_type: "CLIPVisionLoader", inputs: { clip_name: "CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors" } };
    wf[11] = { class_type: "IPAdapterAdvanced", inputs: { model, ipadapter: ["9", 0], image: ["8", 0], clip_vision: ["10", 0], weight: 0.8, weight_type: "linear", combine_embeds: "concat", start_at: 0, end_at: 1, embeds_scaling: "V only" } };
    model = ["11", 0];
  }
  for (const kind of ["canny", "depth"]) {
    if (!cfg.stack.includes(kind)) continue;
    const cn = { class_type: "ControlNetLoader", inputs: { control_net_name: "controlnet-" + kind + "-sdxl-1.0.safetensors" } };
    const img = { class_type: "LoadImage", inputs: { image: CONTROL[kind] } };
    const apply = { class_type: "ControlNetApplyAdvanced", inputs: { positive, negative, control_net: [String(Object.keys(wf).length + 1), 0], image: [String(Object.keys(wf).length + 2), 0], strength: 0.8, start_percent: 0, end_percent: 1 } };
    const cnId = String(Object.keys(wf).length + 1), imgId = String(Object.keys(wf).length + 2), applyId = String(Object.keys(wf).length + 3);
    apply.inputs.control_net = [cnId, 0];
    apply.inputs.image = [imgId, 0];
    wf[cnId] = cn; wf[imgId] = img; wf[applyId] = apply;
    positive = [applyId, 0]; negative = [applyId, 1];
  }
  wf[5].inputs.model = model;
  wf[5].inputs.positive = positive;
  wf[5].inputs.negative = negative;
  return wf;
}

async function runOne(cfg, scene, seed) {
  const wf = workflow(cfg, scene, seed);
  const started = Date.now();
  const queued = await (await api("/prompt", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt: wf, client_id: "republic-bench" }) })).json();
  const id = queued.prompt_id;
  let peak = 0, samples = 0, entry = null, minTorchFree = null, peakRamUsed = 0;
  const t0 = Date.now();
  const baseMem = (gpu() || {}).usedMB || 0;
  while (Date.now() - t0 < 900000) {
    const g = gpu(); if (g) { peak = Math.max(peak, g.usedMB); samples++; }
    if (samples % 2 === 0) {
      try {
        const st = await (await api("/system_stats")).json();
        const dev = (st.devices || [])[0];
        if (dev && dev.vram_free != null) minTorchFree = minTorchFree == null ? dev.vram_free : Math.min(minTorchFree, dev.vram_free);
        if (st.system && st.system.ram_total) peakRamUsed = Math.max(peakRamUsed, st.system.ram_total - st.system.ram_free);
      } catch (e) { /* stats are optional */ }
    }
    const h = await (await api("/history/" + id)).json();
    entry = h[id];
    if (entry && (entry.status && entry.status.completed || entry.outputs)) break;
    if (entry && entry.status && entry.status.status_str === "error") throw new Error("comfy error: " + JSON.stringify(entry.status.messages || []).slice(0, 300));
    await new Promise(r => setTimeout(r, 250));
  }
  const ms = Date.now() - started;
  if (!entry || !entry.outputs) throw new Error("no output for " + id);
  const images = (entry.outputs["7"] || entry.outputs[Object.keys(entry.outputs)[0]] || {}).images || [];
  const out = [];
  for (const img of images) {
    const res = await api("/view?filename=" + encodeURIComponent(img.filename) + "&subfolder=" + encodeURIComponent(img.subfolder || "") + "&type=" + (img.type || "output"));
    const buf = Buffer.from(await res.arrayBuffer());
    const info = png(buf);
    const dir = path.join(OUT, cfg.id);
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, scene.id + "-" + seed + ".png");
    fs.writeFileSync(file, buf);
    out.push({ file: path.relative(ROOT, file).replace(/\\/g, "/"), ...info, ok: !!(info && info.width === 1024 && info.bytes > 20000) });
  }
  return { scene: scene.id, seed, ms, peakVramMB: peak || null, minTorchVramFreeMB: minTorchFree == null ? null : Math.round(minTorchFree / 1048576), peakSystemRamMB: Math.round(peakRamUsed / 1048576) || null, baselineVramMB: baseMem || null, samples, images: out };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const stats = await (await api("/system_stats")).json();
  const models = [];
  for (const rel of [...new Set(CONFIGS.flatMap(c => c.models))]) {
    const file = path.join(COMFY, "models", rel);
    models.push({ file: rel, present: fs.existsSync(file), bytes: fs.existsSync(file) ? fs.statSync(file).size : 0, sha256: fs.existsSync(file) ? await sha256(file) : null });
  }
  const report = {
    when: new Date().toISOString(), comfyui: stats.system.comfyui_version, device: stats.devices && stats.devices[0] && { name: stats.devices[0].name, vramTotalMB: Math.round(stats.devices[0].vram_total / 1048576) },
    seeds: SEEDS, scenes: SCENES.map(s => s.id), models,
    nodes: { ipadapter_plus: (() => { try { return require("child_process").execSync("git rev-parse HEAD", { cwd: path.join(COMFY, "custom_nodes", "ComfyUI_IPAdapter_plus") }).toString().trim(); } catch (e) { return null; } })() },
    control_images: Object.values(CONTROL), configs: [],
  };
  for (const cfg of CONFIGS) {
    if (ONLY.length && !ONLY.includes(cfg.id)) continue;
    const missing = cfg.models.filter(rel => !fs.existsSync(path.join(COMFY, "models", rel)));
    const row = { id: cfg.id, label: cfg.label, stack: cfg.stack, checkpoint: cfg.checkpoint, blocked: missing.length ? "missing model files" : null, missing, runs: [] };
    if (!missing.length) {
      // First generation of a configuration pays model loading and kernel warm-up;
      // timing it against a warm configuration would compare wrong numbers.
      try { row.warmupMs = (await runOne(cfg, SCENES[0], 999)).ms; } catch (e) { row.warmupError = String(e).slice(0, 160); }
      for (const scene of SCENES) for (const seed of SEEDS) {
        try { row.runs.push(await runOne(cfg, scene, seed)); }
        catch (e) { row.runs.push({ scene: scene.id, seed, error: String(e).slice(0, 200) }); }
      }
      const good = row.runs.filter(r => r.images && r.images.every(i => i.ok));
      const totalMs = row.runs.reduce((a, r) => a + (r.ms || 0), 0);
      row.summary = {
        images: row.runs.reduce((a, r) => a + ((r.images || []).length), 0),
        usable: good.length,
        meanSeconds: +(totalMs / Math.max(1, row.runs.length) / 1000).toFixed(2),
        peakVramMB: Math.max(0, ...row.runs.map(r => r.peakVramMB || 0)),
        minTorchVramFreeMB: Math.min(...row.runs.filter(r => r.minTorchVramFreeMB != null).map(r => r.minTorchVramFreeMB), Infinity),
        peakSystemRamMB: Math.max(0, ...row.runs.map(r => r.peakSystemRamMB || 0)),
        usablePerMinute: +(good.length / Math.max(1e-6, totalMs / 60000)).toFixed(2),
      };
    }
    report.configs.push(row);
  }
  report.system = { ramTotalMB: Math.round(stats.system.ram_total / 1048576), ramFreeMB: Math.round(stats.system.ram_free / 1048576) };
  fs.writeFileSync(path.join(OUT, "sdxl-bench.json"), JSON.stringify(report, null, 1));
  for (const c of report.configs) {
    if (c.blocked) console.log(c.id.padEnd(16), "BLOCKED:", c.blocked, "->", c.missing.join(", "));
    else console.log(c.id.padEnd(16), c.summary.images, "images,", c.summary.meanSeconds + " s/image, peak VRAM", c.summary.peakVramMB + " MB,", c.summary.usablePerMinute, "usable/min");
  }
  console.log("report:", path.relative(process.cwd(), path.join(OUT, "sdxl-bench.json")));
})().catch(e => { console.error(e); process.exit(1); });
