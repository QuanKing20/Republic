"use strict";
// Audit-only export. It copies original bytes and never changes the runtime.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const cp = require("node:child_process");
const SOURCE_COMMIT = "1273a42582c2ce146fef4530e7f6c9be4e93ab25";
const INVENTORY_SHA256 = "b165536c936d53c81f87ec287c711758885f5f1719cfaf1f5530ed8c15078dcc";
const BANDS = ["18–24", "25–34", "35–44", "45–54", "55–64", "65–74", "75+"];
const SOURCES = ["assets/portraits/index.js", "src/chamber-ch57-catalog.js", "src/ch102-art-catalog.js", "assets/portraits/overlay-catalog.js", "src/pface.js"];
const sha = bytes => crypto.createHash("sha256").update(bytes).digest("hex");
function read(root, relative) {
  assert(relative && !relative.includes("\\") && relative.split("/").every(p => p && p !== "." && p !== ".."), "Unsafe source path");
  let target = root;
  for (const part of relative.split("/")) { target = path.join(target, part); assert(!fs.lstatSync(target).isSymbolicLink(), "Symlink source"); }
  return fs.readFileSync(target);
}
function sourceManifest(root, options = {}) {
  const inventoryBytes = read(root, "tools/runtime-profile/inventory.json");
  assert.equal(sha(inventoryBytes), INVENTORY_SHA256, "Not the frozen #574 inventory");
  const inventory = JSON.parse(inventoryBytes);
  const context = vm.createContext({});
  const bindings = {};
  for (const file of SOURCES) {
    const bytes = read(root, file);
    assert.equal(sha(bytes), inventory[file], "Source differs from pinned inventory: " + file);
    bindings[file] = sha(bytes);
    vm.runInContext(bytes.toString("utf8"), context, { filename: file, timeout: 1000 });
  }
  const families = JSON.parse(vm.runInContext('JSON.stringify(PLIB.concat(CH57_CATALOG.added,CH102_ART,PF_OVERLAY_CATALOG).map(e=>({id:e.i,order:pfStages(e),explicit:pfChronology.has(e.i)})))', context));
  assert.equal(families.length, 230);
  assert.equal(new Set(families.map(f => f.id)).size, 230);
  const boundaries = JSON.parse(vm.runInContext('JSON.stringify([18,24,25,34,35,44,45,54,55,64,65,74,75].map(a=>pfBandOf(a)))', context));
  assert.deepEqual(boundaries, [0,0,1,1,2,2,3,3,4,4,5,5,6]);
  const manifest = { schema: "republic.portrait-refinement/1", sourceCommit: SOURCE_COMMIT, inventorySha256: INVENTORY_SHA256, sourceBindings: bindings, ageBands: BANDS, technicalStatus: options.verifyBytes ? "byte-verified; browser decode pending" : "metadata-only; original bytes not read", artisticStatus: "unreviewed", families: [] };
  for (const family of families) {
    assert(family.explicit, "Missing explicit chronology: " + family.id);
    assert.equal(family.order.length, 7);
    assert.equal(new Set(family.order).size, 7);
    const stages = [...family.order].map((suffix, index) => {
      const file = "assets/portraits/" + family.id + suffix + ".webp";
      assert.match(inventory[file] || "", /^[a-f0-9]{64}$/, "Missing stage: " + file);
      if (options.verifyBytes) assert.equal(sha(read(root, file)), inventory[file], "Changed original: " + file);
      return { ageBand: BANDS[index], bandIndex: index, suffix, file, sha256: inventory[file], technicalStatus: options.verifyBytes ? "byte-verified; browser decode pending" : "metadata-only", artisticStatus: "unreviewed" };
    });
    manifest.families.push({ id: family.id, order: family.order, artisticStatus: "unreviewed", stages });
  }
  const stages = manifest.families.flatMap(f => f.stages);
  assert.equal(stages.length, 1610);
  assert.equal(new Set(stages.map(s => s.sha256)).size, 1610);
  assert.deepEqual(stages.map(s => s.file).sort(), Object.keys(inventory).filter(f => /^assets\/portraits\/.*\.webp$/.test(f)).sort());
  return manifest;
}
function gallery(manifest) {
  const data = JSON.stringify(manifest).replace(/</g, "\\u003c");
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Republic portrait review — frozen #574</title><style>body{margin:24px;background:#111820;color:#eee;font:16px system-ui}h1{font-size:28px}header{max-width:1100px}label,input,button{font:inherit}input{width:22em;max-width:70%;padding:8px}button{padding:8px;margin:8px}section{margin:28px 0;border:1px solid #586574;padding:14px}h2{margin:0 0 12px}.row{display:grid;grid-template-columns:repeat(7,minmax(110px,1fr));gap:10px;max-width:1850px}figure{margin:0}img{display:block;width:100%;height:280px;object-fit:contain;background:#080c10}figcaption{font-size:13px;overflow-wrap:anywhere;margin-top:8px}.status{color:#ffc777}a{color:#a7d1ff}code{overflow-wrap:anywhere}#counter{margin:12px 0}@media print{input,button{display:none}section{break-inside:avoid}}</style><header><h1>Republic — all-family portrait review</h1><p>Frozen source <code>${manifest.sourceCommit}</code>. 230 identities / 1,610 paintings. Every image below is an unmodified original. Ages follow the actual game chronology, which is often different from filename order. Open a painting to inspect native pixels.</p><p class="status">Artistic status: UNREVIEWED. Successful file hashing or decoding does not approve art. Each seven-age family needs an explicit review; any held stage blocks its whole family.</p><p><a href="manifest.json">Source-bound manifest</a> · <a href="README.md">Launch and review instructions</a></p><label for="query">Find identity </label><input id="query" placeholder="studio2038, c102_08, unique05"><button id="prev">Previous</button><button id="next">Next</button><div id="counter"></div></header><main id="families"></main><script>const manifest=${data};let page=0;const size=4;const q=document.getElementById("query"),host=document.getElementById("families");function draw(){const all=manifest.families.filter(f=>f.id.toLowerCase().includes(q.value.toLowerCase().trim()));page=Math.max(0,Math.min(page,Math.ceil(all.length/size)-1));host.replaceChildren();for(const f of all.slice(page*size,page*size+size)){const section=document.createElement("section"),h=document.createElement("h2"),row=document.createElement("div");h.textContent=f.id+" · unreviewed · age order "+f.order;row.className="row";for(const s of f.stages){const fig=document.createElement("figure"),a=document.createElement("a"),im=document.createElement("img"),cap=document.createElement("figcaption");a.href="desktop-preview/"+s.file;a.target="_blank";a.rel="noopener";im.src=a.href;im.alt=f.id+", age "+s.ageBand;im.loading="eager";im.addEventListener("error",()=>{cap.textContent="DECODE FAILURE: "+s.file;cap.className="status"});a.append(im);cap.textContent=s.ageBand+" · "+f.id+s.suffix+" · SHA256 "+s.sha256.slice(0,12);fig.append(a,cap);row.append(fig)}section.append(h,row);host.append(section)}document.getElementById("counter").textContent=all.length+" matching families · page "+(page+1)+" / "+Math.max(1,Math.ceil(all.length/size));document.getElementById("prev").disabled=page===0;document.getElementById("next").disabled=(page+1)*size>=all.length}q.addEventListener("input",()=>{page=0;draw()});document.getElementById("prev").onclick=()=>{page--;draw()};document.getElementById("next").onclick=()=>{page++;draw()};draw();</script></html>`;
}
function packageAudit(repo, output) {
  const actual = cp.execFileSync("git", ["-C", repo, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  assert.equal(actual, SOURCE_COMMIT, "Checkout must be frozen #574");
  assert(!fs.existsSync(output), "Refusing to overwrite an existing artifact directory");
  const root = path.join(repo, "desktop-preview");
  const manifest = sourceManifest(root, { verifyBytes: true });
  const inventory = JSON.parse(read(root, "tools/runtime-profile/inventory.json"));
  for (const [file, digest] of Object.entries(inventory)) assert.equal(sha(read(root, file)), digest, "Changed runtime file: " + file);
  fs.mkdirSync(output, { recursive: true });
  fs.cpSync(root, path.join(output, "desktop-preview"), { recursive: true, filter: file => !file.split(path.sep).includes("node_modules") });
  for (const relative of ["tools/combined/ch132-age-corrections", "tools/combined/ch133-age-corrections", "tools/combined/ch134-age-correction"]) {
    fs.cpSync(path.join(repo, relative), path.join(output, relative), { recursive: true });
  }
  fs.writeFileSync(path.join(output, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  fs.writeFileSync(path.join(output, "index.html"), gallery(manifest));
  fs.writeFileSync(path.join(output, "README.md"), `# Frozen #574 portrait review\n\nSource: ${SOURCE_COMMIT}\n\nOpen index.html in a desktop browser for all 230 families in true age order. Click any painting for its original native file. All stages start UNREVIEWED. Six correction proposals are copied separately under tools/combined; they are not activated.\n\n## Run the exact desktop game\n\nWith Node.js installed, run from this artifact directory:\n\n\`\`\`sh\nnode -e "const path=require('node:path');const root=path.resolve('desktop-preview');const app=require(path.join(root,'tools/runtime-profile/launch.cjs')).start(root,{desktop:true});app.listen().then(()=>console.log(app.url));"\n\`\`\`\n\nThe original launcher verifies its 1807-file inventory before binding localhost. Use the printed URL and a separate temporary browser profile for testing. Keep existing save files untouched. This artifact is an audit snapshot, not a merge or production release.\n`);
  console.log(JSON.stringify({ sourceCommit: SOURCE_COMMIT, families: manifest.families.length, paintings: manifest.families.reduce((n, f) => n + f.stages.length, 0), runtimeFiles: Object.keys(inventory).length, output, artisticStatus: "unreviewed" }));
  return manifest;
}
if (require.main === module) {
  assert(process.argv[2] && process.argv[3], "Usage: node package.cjs <pinned-repository> <new-output-directory>");
  packageAudit(path.resolve(process.argv[2]), path.resolve(process.argv[3]));
}
module.exports = { SOURCE_COMMIT, INVENTORY_SHA256, BANDS, SOURCES, sha, sourceManifest, gallery, packageAudit };
