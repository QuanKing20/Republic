// Generate candidate office environment paintings with the verified SDXL +
// IP-Adapter pipeline, using an approved office scene as the style reference.
//
//   node tools/art/office-env.js [--room=us-house,us-senate] [--seeds=201,202,203,204]
//        [--out=qa-report/office-env] [--base=http://127.0.0.1:8188]
//
// Frames are 832x468 (the approved office assets are 830x464). Nothing is
// installed into the game here: the chosen frame is converted and added to the
// scene manifest separately, with its hash.
"use strict";
const fs = require("fs"), path = require("path");
const arg = (k, d) => { const hit = process.argv.find(a => a.startsWith("--" + k + "=")); return hit ? hit.slice(k.length + 3) : d; };
const BASE = arg("base", "http://127.0.0.1:8188").replace(/\/$/, "");
const OUT = path.resolve(arg("out", "qa-report/office-env"));
const SEEDS = arg("seeds", "201,202,203,204").split(",").map(Number);
const ONLY = (arg("room", "") || "").split(",").filter(Boolean);
const NEG = "text, letters, watermark, logo, people, faces, cartoon, flat shading, oversaturated, blown highlights, low detail";

const ROOMS = {
  "us-house": {
    reference: "republic-ref/legislative-reference.png",
    prompt: "oil painting of a United States Representative's congressional office, worn leather chair behind a heavy desk, framed map of a congressional district, stacked folders and a telephone, American flag on a pole, tall window with the Capitol dome at golden hour, dark walnut panelling, brass lamp, chiaroscuro, muted warm palette, visible brushwork, painterly, no people",
  },
  "us-house-alt": {
    reference: "republic-ref/legislative-reference.png",
    prompt: "oil painting of a congressional office seen straight on, mahogany desk centred beneath a tall window with the Capitol dome, American flag on the right, bookcase and framed district map on the right, dark panelled wall filling the left third in shadow, brass lamp glow, chiaroscuro, muted warm palette, visible brushwork, painterly, no people",
  },
  "us-senate": {
    reference: "republic-ref/legislative-reference.png",
    prompt: "oil painting of a United States Senator's office, marble fireplace, deep green leather armchairs, tall arched window looking across to the Senate wing at dusk, American flag and state flag, silver inkstand and books, carved cornice, chiaroscuro, muted warm palette, visible brushwork, painterly, no people",
  },
};

const api = async (p, opts) => {
  const r = await fetch(BASE + p, opts);
  if (!r.ok) throw new Error(p + " " + r.status + " " + (await r.text()).slice(0, 200));
  return r;
};

async function run(room, seed) {
  const wf = {
    1: { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: "sd_xl_base_1.0.safetensors" } },
    2: { class_type: "CLIPTextEncode", inputs: { text: room.prompt, clip: ["1", 1] } },
    3: { class_type: "CLIPTextEncode", inputs: { text: NEG, clip: ["1", 1] } },
    4: { class_type: "EmptyLatentImage", inputs: { width: 832, height: 468, batch_size: 1 } },
    8: { class_type: "LoadImage", inputs: { image: room.reference } },
    9: { class_type: "IPAdapterModelLoader", inputs: { ipadapter_file: "ip-adapter_sdxl_vit-h.safetensors" } },
    10: { class_type: "CLIPVisionLoader", inputs: { clip_name: "CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors" } },
    11: { class_type: "IPAdapterAdvanced", inputs: { model: ["1", 0], ipadapter: ["9", 0], image: ["8", 0], clip_vision: ["10", 0], weight: 0.85, weight_type: "linear", combine_embeds: "concat", start_at: 0, end_at: 1, embeds_scaling: "V only" } },
    5: { class_type: "KSampler", inputs: { seed, steps: 40, cfg: 5.5, sampler_name: "dpmpp_2m", scheduler: "karras", denoise: 1, model: ["11", 0], positive: ["2", 0], negative: ["3", 0], latent_image: ["4", 0] } },
    6: { class_type: "VAEDecode", inputs: { samples: ["5", 0], vae: ["1", 2] } },
    7: { class_type: "SaveImage", inputs: { filename_prefix: "republic-env/" + room.id + "-" + seed, images: ["6", 0] } },
  };
  const queued = await (await api("/prompt", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt: wf, client_id: "republic-env" }) })).json();
  const id = queued.prompt_id, t0 = Date.now();
  let entry = null;
  while (Date.now() - t0 < 600000) {
    const h = await (await api("/history/" + id)).json();
    entry = h[id];
    if (entry && (entry.outputs || (entry.status && entry.status.status_str === "error"))) break;
    await new Promise(r => setTimeout(r, 300));
  }
  if (!entry || !entry.outputs) throw new Error("no output for " + id);
  const imgs = (entry.outputs["7"] || {}).images || [];
  fs.mkdirSync(path.join(OUT, room.id), { recursive: true });
  const written = [];
  for (const img of imgs) {
    const res = await api("/view?filename=" + encodeURIComponent(img.filename) + "&subfolder=" + encodeURIComponent(img.subfolder || "") + "&type=" + (img.type || "output"));
    const file = path.join(OUT, room.id, `${room.id}-${seed}.png`);
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    written.push(path.relative(process.cwd(), file));
  }
  return { room: room.id, seed, ms: Date.now() - t0, files: written };
}

(async () => {
  const rooms = Object.entries(ROOMS).filter(([id]) => !ONLY.length || ONLY.includes(id)).map(([id, r]) => ({ id, ...r }));
  for (const room of rooms) {
    try { await run(room, 999); } catch (e) { console.error("warm-up failed", room.id, String(e).slice(0, 120)); }
    for (const seed of SEEDS) {
      try { const r = await run(room, seed); console.log(room.id, seed, (r.ms / 1000).toFixed(1) + "s", r.files[0]); }
      catch (e) { console.error(room.id, seed, "FAILED", String(e).slice(0, 160)); }
    }
  }
})().catch(e => { console.error(e); process.exit(1); });
