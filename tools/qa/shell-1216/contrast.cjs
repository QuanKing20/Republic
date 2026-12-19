// Pixel contrast of shell chrome text: screenshot each text element, take the dominant (background) colour and the
// computed text colour, report WCAG ratio. Anything under 4.5 is listed.
const L = require("./lib.cjs"), fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
(async () => {
  const b = await L.chromium.launch({ args: ["--allow-file-access-from-files"] }), res = {};
  for (const v of [0, 1, 2]) for (const role of ["governor", "citizen"]) {
    const { p } = await L.open(b, role, v, [1440, 900]); await p.mouse.move(700, 300);
    const items = await p.evaluate(() => [...document.querySelectorAll(".rail *, .dossier-ribbon *, #bar *")].filter(e => !e.children.length && e.textContent.trim() && e.getBoundingClientRect().width > 4 && e.getBoundingClientRect().height > 4).map(e => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim().slice(0, 28), x: r.x, y: r.y, w: r.width, h: r.height, c: getComputedStyle(e).color, o: +getComputedStyle(e).opacity } }));
    const fails = [];
    for (const it of items) {
      const f = `/tmp/c.png`; await p.screenshot({ path: f, clip: { x: Math.max(0, it.x), y: Math.max(0, it.y), width: Math.max(2, it.w), height: Math.max(2, it.h) } });
      const r = execFileSync("python3", ["-I", "-c", `
import sys
from PIL import Image
from collections import Counter
im=Image.open('/tmp/c.png').convert('RGB');px=list(im.getdata());bg=Counter(px).most_common(1)[0][0]
def lum(c):
    o=[]
    for x in c:
        x/=255;o.append(x/12.92 if x<=.03928 else ((x+.055)/1.055)**2.4)
    return .2126*o[0]+.7152*o[1]+.0722*o[2]
# text colour = pixel farthest in luminance from bg (antialiasing safe): use computed colour from argv
import re
fg=[float(x) for x in re.findall(r'[\\d.]+',sys.argv[1])[:3]]
a,b=lum(fg),lum(bg);print(round((max(a,b)+.05)/(min(a,b)+.05),2))`, it.c]).toString().trim();
      if (+r < 4.5) fails.push(`${it.t} ${r}`);
    }
    res[`v${v}-${role}`] = { checked: items.length, below4_5: fails }; await p.close();
  }
  fs.writeFileSync(path.join(L.ROOT, "qa", "shell-1216", "contrast.json"), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1)); await b.close();
})();
