"use strict";
// Called after an artwork batch. Two different things are being managed here:
//   * cached weights on disk (D:\...\Federalis-Model-Cache, Hugging Face cache, Ollama blobs) - kept, so the next job
//     starts instantly and downloads nothing;
//   * models held in VRAM / system RAM by a running server - released, because they idle there for minutes to hours.
// Ollama is asked to unload by name with keep_alive 0; ComfyUI is not killed (it may be the owner's session).
const { unloadModels } = require("./gpu");
const { snapshot } = require("./probe");
const { redact } = require("./paths");

const before = snapshot();
const unloaded = unloadModels();
const after = snapshot();
const freedMB = (before.gpu && after.gpu) ? Math.max(0, before.gpu.usedMB - after.gpu.usedMB) : null;
const lines = [];
lines.push(unloaded.length ? `unloaded ${unloaded.length} model(s): ${unloaded.map(u => u.model).join(", ")}` : "no Ollama models were loaded");
if (freedMB != null) lines.push(`GPU memory now ${after.gpu.usedMB}/${after.gpu.totalMB} MB (released ${freedMB} MB)`);
lines.push("weights stay cached on disk; the next batch reloads rather than downloads");
console.log(redact(lines.join("\n")));
