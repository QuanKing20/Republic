#!/usr/bin/env python3
"""DINOv3 embeddings for the Courts visual bench, in an isolated environment.

    python tools/qa/art-director/dinov3.py --in=QA/screenshots/courts-visual/bench/dinov3-in.json \
                                         --out=QA/screenshots/courts-visual/bench/dinov3.json

The script never trains anything and never calls a hosted API: it loads the gated DINOv3 weights with the token already
stored by `huggingface-cli login` on this machine, embeds the images the bench names, and writes cosine similarities.
It is an optional arm: the Node bench runs without it and reads the output only when it exists and matches the record.

Two views per image:
  * the whole first screen, which moves when the layout or the palette moves;
  * the artwork band (10 %–38 % of the frame), which moves when the painting is replaced or blurred.

The comparison is against the approved capture, exactly like the perceptual instrument, so the output is a reference
similarity and not an opinion about taste.
"""

import argparse
import json
import os
import sys
import time

MODEL = "facebook/dinov3-vitb16-pretrain-lvd1689m"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--in", dest="src", required=True)
    ap.add_argument("--out", dest="dst", required=True)
    ap.add_argument("--model", default=MODEL)
    ap.add_argument("--band", default="0.10,0.38")
    args = ap.parse_args()

    import torch
    from PIL import Image
    from transformers import AutoImageProcessor, AutoModel

    y0, y1 = (float(x) for x in args.band.split(","))
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
    man = json.load(open(args.src, encoding="utf-8"))

    t0 = time.time()
    processor = AutoImageProcessor.from_pretrained(args.model)
    model = AutoModel.from_pretrained(args.model).eval()
    load_ms = round((time.time() - t0) * 1000)

    def embed(paths):
        images = []
        for p in paths:
            im = Image.open(os.path.join(root, p)).convert("RGB")
            images.append(im)
        views = []
        for im in images:
            w, h = im.size
            views.append(im)
        with torch.no_grad():
            out = []
            for im in views:
                batch = processor(images=[im], return_tensors="pt")
                got = model(**batch)
                v = getattr(got, "pooler_output", None)
                if v is None:
                    v = got.last_hidden_state[:, 0]
                out.append(torch.nn.functional.normalize(v, dim=-1)[0])
            return torch.stack(out)

    def band_embed(paths):
        images = []
        for p in paths:
            im = Image.open(os.path.join(root, p)).convert("RGB")
            w, h = im.size
            images.append(im.crop((0, int(h * y0), w, int(h * y1))))
        with torch.no_grad():
            out = []
            for im in images:
                batch = processor(images=[im], return_tensors="pt")
                got = model(**batch)
                v = getattr(got, "pooler_output", None)
                if v is None:
                    v = got.last_hidden_state[:, 0]
                out.append(torch.nn.functional.normalize(v, dim=-1)[0])
            return torch.stack(out)

    rows = {}
    for item in man["items"]:
        paths = [item["ref"], item["a"], item["b"]]
        whole = embed(paths)
        band = band_embed(paths)
        rows[item["id"]] = {
            "whole": {"ref_a": round(float(whole[0] @ whole[1]), 4), "ref_b": round(float(whole[0] @ whole[2]), 4),
                      "a_b": round(float(whole[1] @ whole[2]), 4)},
            "band": {"ref_a": round(float(band[0] @ band[1]), 4), "ref_b": round(float(band[0] @ band[2]), 4),
                     "a_b": round(float(band[1] @ band[2]), 4)},
        }
        print(item["id"], rows[item["id"]], flush=True)

    report = {
        "schema": "republic.courts.dinov3/1",
        "model": args.model,
        "at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "band": [y0, y1],
        "loadMs": load_ms,
        "record": man.get("record"),
        "cases": man.get("cases"),
        "rows": rows,
        "note": "Cosine similarity of DINOv3 embeddings against the approved capture. Reference-aware, like the "
                "perceptual instrument; scored on the bench and never used as a verdict on its own.",
    }
    os.makedirs(os.path.dirname(os.path.abspath(args.dst)), exist_ok=True)
    with open(args.dst, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=1)
        f.write("\n")
    print("wrote", args.dst, "in", round(time.time() - t0, 1), "s", file=sys.stderr)


if __name__ == "__main__":
    main()
