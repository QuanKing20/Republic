"""Finishing for sketch-guided portraits (the layout sketch already fixed the framing): crop to 4:5, replace the backdrop with one shared navy gradient,
write WebP 256x320. The backdrop is found by colour: the region connected to the picture border whose colour is close to the border's median colour.
Usage: python3 finish2.py <dir> <curation.json> <out_dir> [base_band_letter=b]   (only entries with ok=true are written; 'p0007' becomes p0007b, 'p0007_a' becomes p0007a)"""
import cv2, json, os, sys, numpy as np
W, H = 256, 320
def navy():
    y = np.linspace(0, 1, H)[:, None, None]; x = np.linspace(-1, 1, W)[None, :, None]
    top = np.array([56, 76, 116], np.float32); bot = np.array([14, 22, 40], np.float32)
    return ((top * (1 - y) + bot * y) * (1 - .30 * x * x))[..., ::-1].copy()
def finish(path):
    im = cv2.imread(path); h, w = im.shape[:2]; im = im[:int(w * 1.25)]   # 4:5, dropping the bottom strip where models like to put signatures
    im = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA); lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32)
    edge = np.concatenate([lab[:int(H * .06), :].reshape(-1, 3), lab[:int(H * .5), :int(W * .05)].reshape(-1, 3), lab[:int(H * .5), int(W * .95):].reshape(-1, 3)])
    med = np.median(edge, 0); d = np.sqrt(((lab - med) ** 2).sum(2))
    m = (d < 36).astype(np.uint8); n, lb = cv2.connectedComponents(m, connectivity=4)
    keep = np.zeros_like(m); border = set(lb[0, :]) | set(lb[:int(H * .5), 0]) | set(lb[:int(H * .5), -1])
    for k in border:
        if k: keep[lb == k] = 1
    keep = cv2.morphologyEx(keep, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); keep = cv2.dilate(keep, np.ones((3, 3), np.uint8)).astype(np.float32)   # the dilation eats the colour fringe around hair
    soft = cv2.GaussianBlur(keep, (0, 0), 1.6)[..., None]
    out = im.astype(np.float32) * (1 - soft) + navy() * soft
    band = np.concatenate([keep[:int(H * .08), :].ravel(), keep[:int(H * .55), :int(W * .14)].ravel(), keep[:int(H * .55), int(W * .86):].ravel()])
    return out.clip(0, 255).astype(np.uint8), float(keep.mean()), float(1 - band.mean())   # last: share of the outer upper picture that is NOT backdrop (patches, hair or hands near the edge)
if __name__ == "__main__":
    d, cj, od = sys.argv[1:4]; bb = sys.argv[4] if len(sys.argv) > 4 else 'b'; os.makedirs(od, exist_ok=True); cur = json.load(open(cj)); n = 0
    for k, v in cur.items():
        if not v["ok"]: continue
        img, bg, leak = finish(os.path.join(d, k + ".png"))
        if not (.12 < bg < .75) or leak > .12: print("rejected", k, round(bg, 2), round(leak, 2)); continue   # backdrop not found, or it swallowed the figure
        cv2.imwrite(os.path.join(od, (k.replace("_", "") if "_" in k else k + bb) + ".webp"), img, [cv2.IMWRITE_WEBP_QUALITY, 88]); n += 1
    print(n, "portraits written")
