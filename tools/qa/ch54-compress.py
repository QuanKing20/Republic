# Converts ch54-shots.js PNGs to JPEG (2560 captures to 1600 px wide) so the evidence folder stays small.
import sys, glob, os
from PIL import Image
d = sys.argv[1] if len(sys.argv) > 1 else "qa/ch54"
for f in glob.glob(d + "/*.png"):
    im = Image.open(f).convert("RGB")
    if "-2560" in f: im = im.resize((1600, int(im.height * 1600 / im.width)), Image.LANCZOS)
    im.save(f[:-4] + ".jpg", quality=72); os.remove(f)
