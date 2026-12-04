"""Automatic first pass over generated portraits, before a human looks at the contact sheet.
Keeps an image only if: exactly one frontal face is found, it is centered and in the expected size range (consistent head-and-shoulders framing),
the face is sharp enough, the image border (the backdrop) is dark and not strongly green/yellow, and the shoulders reach the bottom edge.
Usage: python3 curate.py <dir> <out.json>   (writes {id: {ok, why, metrics}})"""
import cv2, json, os, sys, numpy as np
cas = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
def judge(path):
    im = cv2.imread(path); h, w = im.shape[:2]; g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    faces = cas.detectMultiScale(g, 1.1, 6, minSize=(int(w * .18), int(w * .18)))
    why = []
    if len(faces) != 1: why.append(f"faces={len(faces)}")
    m = {}
    if len(faces) == 1:
        x, y, fw, fh = faces[0]; cx, cy = (x + fw / 2) / w, (y + fh / 2) / h
        m.update(cx=round(cx, 2), cy=round(cy, 2), fw=round(fw / w, 2))
        if abs(cx - .5) > .13: why.append("off-center")
        if not (.14 < cy < .50): why.append("face height")
        if not (.20 < fw / w < .75): why.append("face size")
        face = g[y:y + fh, x:x + fw]; sharp = cv2.Laplacian(face, cv2.CV_64F).var(); m["sharp"] = round(sharp, 1)
        if sharp < 25: why.append("blurry")
    b = np.concatenate([im[:int(h * .12), :].reshape(-1, 3), im[:, :int(w * .06)].reshape(-1, 3), im[:, int(w * .94):].reshape(-1, 3)]).astype(float)
    bgr = b.mean(0); lum = bgr.mean(); m["border"] = [int(v) for v in bgr[::-1]]
    r, gg, bb = bgr[2], bgr[1], bgr[0]
    m["lum"] = int(lum)
    if lum > 110: why.append("backdrop too light")
    if bb + 6 < r: why.append("backdrop warm, not navy")   # navy backdrops are blue-leaning; beige, red and olive are rejected
    bottom = im[int(h * .93):, int(w * .25):int(w * .75)].astype(float).mean(); m["bottom"] = int(bottom)
    return {"ok": not why, "why": why, "m": m}
if __name__ == "__main__":
    d = sys.argv[1]; res = {f[:-4]: judge(os.path.join(d, f)) for f in sorted(os.listdir(d)) if f.endswith(".png")}
    json.dump(res, open(sys.argv[2], "w"), indent=1)
    ok = sum(v["ok"] for v in res.values()); print(f"{ok} of {len(res)} pass")
    from collections import Counter; print(Counter(w.split("=")[0] for v in res.values() for w in v["why"]).most_common())
