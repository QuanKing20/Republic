"""Turns curated 448x576 candidates into game-ready portraits: one canonical head-and-shoulders frame (face width 50% of the frame, face centre 44% from the top),
a navy backdrop blend (so every portrait shares one backdrop colour), and a WebP at 256x320.
Usage: python3 finish.py <dir> <curation.json> <out_dir>"""
import cv2, json, os, sys, numpy as np
W, H = 256, 320
def navy():
    y = np.linspace(0, 1, H)[:, None, None]; x = np.linspace(-1, 1, W)[None, :, None]
    top = np.array([52, 72, 112], np.float32); bot = np.array([14, 22, 38], np.float32)
    return ((top * (1 - y) + bot * y) * (1 - .30 * x * x))[..., ::-1].copy()
cas = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
def frame(path):
    im = cv2.imread(path); h, w = im.shape[:2]; g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    f = cas.detectMultiScale(g, 1.1, 6, minSize=(int(w * .18), int(w * .18)))
    if len(f) != 1: return None
    x, y, fw, fh = f[0]; fcx, fcy = x + fw / 2, y + fh / 2 + fh * .05
    s = (W * .50) / fw  # scale so the face is 40% of the frame width
    ty = H * .44 - fcy * s
    ty = min(0, max(ty, H - s * h))   # keep the picture's bottom edge (the shoulders) on the frame bottom, and never leave a gap at the top
    M = np.float32([[s, 0, W * .5 - fcx * s], [0, s, ty]])
    big = cv2.warpAffine(im, M, (W, H), flags=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0))
    cover = cv2.warpAffine(np.ones((h, w), np.float32), M, (W, H), flags=cv2.INTER_LINEAR, borderValue=0)
    # vignette: the original backdrop fades into one navy backdrop toward the edges
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); r = np.sqrt(((xx - W * .5) / (W * .62)) ** 2 + ((yy - H * .46) / (H * .66)) ** 2)
    keep = np.clip(1.30 - r * 1.45, 0, 1)[..., None] ** 0.8
    keep = np.maximum(keep, 0)  # centre kept, edges navy
    # shoulders must not fade away at the bottom: keep the lower middle
    keep = np.maximum(keep, np.clip((yy - H * .70) / (H * .16), 0, 1)[..., None] * np.clip(1.5 - np.abs(xx - W * .5) / (W * .5) * 1.1, 0, 1)[..., None])
    soft = cv2.GaussianBlur(cv2.erode(cover, np.ones((9, 9), np.uint8)), (0, 0), 7)   # feather the picture's own edges into the navy
    a = keep * soft[..., None]
    out = big.astype(np.float32) * a + navy() * (1 - a)
    return out.clip(0, 255).astype(np.uint8), float(cover.mean())
if __name__ == "__main__":
    d, cj, od = sys.argv[1:4]; os.makedirs(od, exist_ok=True); cur = json.load(open(cj)); n = 0
    for k, v in cur.items():
        if not v["ok"]: continue
        r = frame(os.path.join(d, k + ".png"))
        if r is None or r[1] < .72: continue   # not enough original picture to fill the frame without visible padding
        cv2.imwrite(os.path.join(od, k + ".webp"), r[0], [cv2.IMWRITE_WEBP_QUALITY, 88]); n += 1
    print(n, "portraits written")
