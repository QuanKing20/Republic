#!/usr/bin/env python3
"""Local MOCK of the few ComfyUI endpoints the portrait runner uses (tests only). It produces synthetic gradient PNGs; it is NOT art and proves nothing about image quality.
  python3 tools/qa/ch77/mock_comfy.py --root <dir> [--redirect] [--no-checkpoint]    prints the chosen port on the first line.
It keeps ComfyUI's real folder split: SaveImage writes to <root>/output with a server-chosen counter suffix (name_00007_.png), LoadImage reads ONLY from <root>/input."""
import argparse, json, os, random, re, sys, threading, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from PIL import Image

ap = argparse.ArgumentParser(); ap.add_argument("--root", required=True); ap.add_argument("--redirect", action="store_true"); ap.add_argument("--no-checkpoint", action="store_true"); ap.add_argument("--counter", type=int, default=7)
A = ap.parse_args(); OUT = os.path.join(A.root, "output"); INP = os.path.join(A.root, "input"); os.makedirs(OUT, exist_ok=True); os.makedirs(INP, exist_ok=True)
HIST = {}; LOCK = threading.Lock(); N = [A.counter]; LOG = os.path.join(A.root, "requests.log")

def synth(seed, base=None):
    r = random.Random(seed); small = Image.new("RGB", (8, 10))
    for y in range(10):
        for x in range(8): small.putpixel((x, y), (r.randint(20, 235), r.randint(20, 235), r.randint(20, 235)))
    im = small.resize((640, 800), Image.BICUBIC)
    if base is not None: im = Image.blend(base.convert("RGB").resize((640, 800)), im, .04)
    return im

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _j(self, o, code=200): b = json.dumps(o).encode(); self.send_response(code); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def _log(self, s): open(LOG, "a").write(s + "\n")
    def do_GET(self):
        u = urllib.parse.urlsplit(self.path); self._log("GET " + u.path)
        if A.redirect: self.send_response(302); self.send_header("Location", "http://evil.example.invalid/steal"); self.end_headers(); return
        if u.path == "/system_stats": return self._j({"system": {"os": "mock"}})
        if u.path.startswith("/object_info/"):
            c = u.path.rsplit("/", 1)[1]
            if c == "CheckpointLoaderSimple": return self._j({c: {"input": {"required": {"ckpt_name": [[] if A.no_checkpoint else ["mock-open-licence.safetensors"]]}}}})
            return self._j({c: {"input": {}}})
        if u.path.startswith("/history/"): pid = u.path.rsplit("/", 1)[1]; return self._j({pid: HIST[pid]} if pid in HIST else {})
        if u.path == "/view":
            q = dict(urllib.parse.parse_qsl(u.query)); d = OUT if q.get("type", "output") == "output" else INP; p = os.path.join(d, q.get("subfolder", ""), os.path.basename(q["filename"]))
            if not os.path.exists(p): return self._j({"error": "no such file"}, 404)
            b = open(p, "rb").read(); self.send_response(200); self.send_header("Content-Type", "image/png"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b); return
        self._j({}, 404)
    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0)); body = self.rfile.read(n); u = urllib.parse.urlsplit(self.path); self._log("POST " + u.path)
        if u.path == "/upload/image":
            m = re.search(rb'filename="([^"]+)"\r\nContent-Type: [^\r\n]+\r\n\r\n', body); data = body[m.end(): body.rindex(b"\r\n--")]; name = os.path.basename(m.group(1).decode())
            open(os.path.join(INP, name), "wb").write(data); return self._j({"name": name, "subfolder": "", "type": "input"})
        if u.path == "/prompt":
            p = json.loads(body)["prompt"]; txt = json.dumps(p)
            if "__" in txt and re.search(r'"__[A-Z]+__"', txt): return self._j({"error": "unreplaced placeholder"}, 400)
            base = None
            for node in p.values():
                if node["class_type"] == "LoadImage":
                    f = os.path.join(INP, node["inputs"]["image"])
                    if not os.path.exists(f): return self._j({"error": "LoadImage: %s is not in the input folder" % node["inputs"]["image"]}, 400)
                    base = Image.open(f)
            seed = [x for x in p.values() if x["class_type"] == "KSampler"][0]["inputs"]["seed"]; prefix = [x for x in p.values() if x["class_type"] == "SaveImage"][0]["inputs"]["filename_prefix"]
            with LOCK: N[0] += 1; k = N[0]
            fn = "%s_%05d_.png" % (prefix, k); synth(seed, base).save(os.path.join(OUT, fn)); pid = "mock-%d" % k
            HIST[pid] = {"status": {"status_str": "success"}, "outputs": {"7": {"images": [{"filename": fn, "subfolder": "", "type": "output"}]}}}
            return self._j({"prompt_id": pid, "number": k})
        self._j({}, 404)

s = ThreadingHTTPServer(("127.0.0.1", 0), H); print(s.server_address[1], flush=True); s.serve_forever()
