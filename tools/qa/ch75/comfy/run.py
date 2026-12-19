#!/usr/bin/env python3
"""CH75 local ComfyUI runner (standard library only). Reads docs/ch75/portrait-queue.json and submits jobs to a ComfyUI server on THIS computer.
  python3 tools/qa/ch75/comfy/run.py --checkpoint <file in ComfyUI models/checkpoints> --first 5 [--server http://127.0.0.1:8188]
Order per identity: stage b (text-to-image), you approve it by eye, then stages a, c, d, e (image-to-image from b). Refuses any non-local server. Free and offline; no API key.
Outputs land in ComfyUI's output folder as cx75NNN<stage>_00001_.png; convert to 4:5 WebP (640x800) and put them in one folder for `art-import.py validate`.
NOT run against a live ComfyUI in CH75 (none was available): treat the two workflow templates as a starting point and check the first image by eye."""
import argparse, json, os, sys, time, urllib.request
ap = argparse.ArgumentParser(); ap.add_argument("--checkpoint", required=True); ap.add_argument("--first", type=int, default=5); ap.add_argument("--server", default="http://127.0.0.1:8188"); ap.add_argument("--stage", default="b", help="b = bases first; a,c,d,e = ageing after you approved the bases")
a = ap.parse_args(); H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(H, "..", "..", "..", ".."))
if not a.server.startswith(("http://127.0.0.1", "http://localhost")): sys.exit("refusing non-local server (no paid or remote service is allowed)")
q = json.load(open(os.path.join(ROOT, "docs/ch75/portrait-queue.json")))
def sub(o, m):
    if isinstance(o, dict): return {k: sub(v, m) for k, v in o.items()}
    if isinstance(o, str) and o in m: return m[o]
    return o
for ident in q["identities"][: a.first]:
    for st in ident["stages"]:
        L = "abcde"[st["stage"]]
        if L != a.stage: continue
        tpl = json.load(open(os.path.join(H, "txt2img.api.json" if st["mode"] == "text-to-image" else "img2img.api.json")))
        m = {"__CHECKPOINT__": a.checkpoint, "__PROMPT__": st["prompt"], "__NEGATIVE__": st["negative"], "__SEED__": st["seed"], "__OUT__": ident["id"] + L, "__INIT__": ident["id"] + "b_00001_.png", "__STRENGTH__": st["strength"]}
        req = urllib.request.Request(a.server + "/prompt", json.dumps({"prompt": sub(tpl, m)}).encode(), {"Content-Type": "application/json"})
        print(ident["id"] + L, urllib.request.urlopen(req, timeout=30).read().decode()[:80]); time.sleep(.2)
