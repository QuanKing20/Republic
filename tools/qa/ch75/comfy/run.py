#!/usr/bin/env python3
"""Local ComfyUI handoff for the portrait queue (docs/ch75/portrait-queue.json). Standard library for the network side; Pillow only for `finalize`.
Free and offline: it talks ONLY to a ComfyUI server on this computer (loopback host, no redirects, no proxy) and never calls a paid or remote service.

  plan      list exactly what would be queued (no network, no files written)
  check     contact the server; verify the checkpoint, the node classes the templates need and the templates themselves
  bases     queue stage b (text-to-image) for the first N identities; results are DOWNLOADED from the server into the staging folder
  approve   mark identities whose b image you looked at and accept (nothing else is queued from an unapproved base)
  ages      queue stages a, c, d, e (image-to-image) for approved identities; the approved b PNG is UPLOADED to ComfyUI's input folder first
  finalize  crop to 4:5, resize 640x800, write cx75NNN[a-e].webp + contact sheets; then run tools/qa/ch75/art-import.py validate on the output

Every command is resumable: state lives in <stage-dir>/<id>/state.json, finished stages are never queued again, interrupted ones are re-polled by prompt id.
`--dry-run` on bases/ages prints the requests without sending them. Exit code 2 = refused (fail closed), 1 = usage/IO error."""
import argparse, hashlib, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request, uuid

H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(H, "..", "..", "..", ".."))
QUEUE = os.path.join(ROOT, "docs/ch75/portrait-queue.json"); LIB = os.path.join(ROOT, "assets/portraits/index.js")
LETTER = "abcde"; TOKEN = re.compile(r"^__[A-Z]+__$")
ALLOWED_CLASSES = {"CheckpointLoaderSimple", "CLIPTextEncode", "EmptyLatentImage", "KSampler", "VAEDecode", "SaveImage", "LoadImage", "VAEEncode"}
NEEDS = {"txt2img.api.json": {"__CHECKPOINT__", "__PROMPT__", "__NEGATIVE__", "__SEED__", "__OUT__"}, "img2img.api.json": {"__CHECKPOINT__", "__PROMPT__", "__NEGATIVE__", "__SEED__", "__OUT__", "__INIT__", "__STRENGTH__"}}

class Refused(Exception): pass

def local_base(url):
    """Parse the server address exactly; only http on the loopback interface is accepted. Returns the normalised base URL."""
    try: u = urllib.parse.urlsplit(url); port = u.port
    except ValueError as e: raise Refused("unparseable server address: %s" % e)
    if u.scheme != "http": raise Refused("server must be plain http on this computer, got scheme %r" % u.scheme)
    if u.username is not None or u.password is not None: raise Refused("credentials in the server address are not allowed")
    if (u.hostname or "").lower() not in ("127.0.0.1", "localhost", "::1"): raise Refused("refusing non-local server host %r (no remote or paid service is allowed)" % u.hostname)
    if u.path not in ("", "/") or u.query or u.fragment: raise Refused("server address must be just host and port")
    host = "[::1]" if u.hostname == "::1" else u.hostname
    return "http://%s:%d" % (host, port or 8188)

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl): raise Refused("server tried to redirect to %s; refused" % newurl)
OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect)

def call(base, path, data=None, ctype=None, timeout=30):
    req = urllib.request.Request(base + path, data=data, headers={"Content-Type": ctype} if ctype else {})
    try:
        with OPENER.open(req, timeout=timeout) as r: return r.read()
    except Refused: raise
    except urllib.error.HTTPError as e: raise SystemExit("server error %s on %s: %s" % (e.code, path, e.read()[:200]))
    except urllib.error.URLError as e: raise SystemExit("cannot reach ComfyUI at %s (%s). Start it first." % (base, e.reason))
def jget(base, path): return json.loads(call(base, path))

def load_queue():
    q = json.load(open(QUEUE)); lib = open(LIB, encoding="utf8").read(); seen = set(); errs = []
    for i in q["identities"]:
        if not re.fullmatch(r"cx75\d{3}", i["id"]): errs.append("bad id %s" % i["id"])
        if i["id"] in seen: errs.append("duplicate queue id %s" % i["id"])
        seen.add(i["id"])
        if '"%s"' % i["id"] in lib or ("'%s'" % i["id"]) in lib: errs.append("%s already exists in the shipped library" % i["id"])
        if [s["stage"] for s in i["stages"]] != [0, 1, 2, 3, 4] or i["stageFiles"] != [i["id"] + l + ".webp" for l in LETTER]: errs.append("%s does not have exactly the 5 stages a-e" % i["id"])
        if len({s["seed"] for s in i["stages"]}) != 5: errs.append("%s repeats a seed" % i["id"])
    if errs: raise Refused("queue invalid: " + "; ".join(errs[:6]))
    return q

def template(name):
    t = json.load(open(os.path.join(H, name))); found = set(); ids = set(t)
    def walk(o):
        if isinstance(o, dict): [walk(v) for v in o.values()]
        elif isinstance(o, list): [walk(v) for v in o]
        elif isinstance(o, str) and TOKEN.match(o): found.add(o)
    for k, n in t.items():
        if not isinstance(n, dict) or n.get("class_type") not in ALLOWED_CLASSES or not isinstance(n.get("inputs"), dict): raise Refused("%s node %s is not an allowed node" % (name, k))
        for v in n["inputs"].values():
            if isinstance(v, list) and (len(v) != 2 or str(v[0]) not in ids): raise Refused("%s node %s links to a missing node" % (name, k))
    walk(t)
    if found != NEEDS[name]: raise Refused("%s placeholders %s differ from the required %s" % (name, sorted(found), sorted(NEEDS[name])))
    return t

def sub(o, m):
    if isinstance(o, dict): return {k: sub(v, m) for k, v in o.items()}
    if isinstance(o, list): return [sub(v, m) for v in o]
    if isinstance(o, str) and TOKEN.match(o):
        if o not in m: raise Refused("no value for " + o)
        return m[o]
    return o

def state_path(sd, i): return os.path.join(sd, i, "state.json")
def load_state(sd, i):
    p = state_path(sd, i)
    return json.load(open(p)) if os.path.exists(p) else {"id": i, "stages": {}, "approved": False}
def save_state(sd, i, s):
    os.makedirs(os.path.join(sd, i), exist_ok=True); p = state_path(sd, i); json.dump(s, open(p + ".tmp", "w"), indent=1); os.replace(p + ".tmp", p)
def sha(b): return hashlib.sha256(b).hexdigest()
def is_png(b): return b[:8] == b"\x89PNG\r\n\x1a\n"

def multipart(fields, fname, data):
    b = uuid.uuid4().hex; out = b""
    for k, v in fields.items(): out += ("--%s\r\nContent-Disposition: form-data; name=\"%s\"\r\n\r\n%s\r\n" % (b, k, v)).encode()
    out += ("--%s\r\nContent-Disposition: form-data; name=\"image\"; filename=\"%s\"\r\nContent-Type: image/png\r\n\r\n" % (b, fname)).encode() + data + ("\r\n--%s--\r\n" % b).encode()
    return out, "multipart/form-data; boundary=" + b

def check(base, ckpt):
    stats = jget(base, "/system_stats"); info = jget(base, "/object_info/CheckpointLoaderSimple")
    names = info["CheckpointLoaderSimple"]["input"]["required"]["ckpt_name"][0]
    if ckpt not in names: raise Refused("checkpoint %r is not installed on the server (it has: %s)" % (ckpt, ", ".join(names[:8]) or "none"))
    for c in sorted(ALLOWED_CLASSES):
        if c not in jget(base, "/object_info/" + c): raise Refused("server lacks node class " + c)
    return stats

def wait_result(base, pid, max_wait, poll):
    t0 = time.time()
    while time.time() - t0 < max_wait:
        h = jget(base, "/history/" + pid)
        if pid in h:
            r = h[pid]
            if r.get("status", {}).get("status_str") == "error": raise SystemExit("ComfyUI reported an error for prompt " + pid)
            imgs = [im for o in r.get("outputs", {}).values() for im in o.get("images", []) if im.get("type", "output") == "output"]
            if imgs: return imgs
        time.sleep(poll)
    raise SystemExit("timed out waiting for prompt %s (re-run the same command to resume)" % pid)

def fetch(base, im):
    q = urllib.parse.urlencode({"filename": im["filename"], "subfolder": im.get("subfolder", ""), "type": im.get("type", "output")})
    return call(base, "/view?" + q, timeout=120)

def run_stage(a, base, sd, ident, st, state, init_name=None):
    L = LETTER[st["stage"]]; rec = state["stages"].get(L, {})
    raw = os.path.join(sd, ident["id"], "raw", ident["id"] + L + ".png")
    if rec.get("status") == "done" and os.path.exists(raw) and sha(open(raw, "rb").read()) == rec.get("sha256"): print(ident["id"] + L, "already done"); return
    tpl = template("txt2img.api.json" if st["mode"] == "text-to-image" else "img2img.api.json")
    m = {"__CHECKPOINT__": a.checkpoint, "__PROMPT__": st["prompt"], "__NEGATIVE__": st["negative"], "__SEED__": st["seed"], "__OUT__": ident["id"] + L}
    if st["mode"] != "text-to-image": m.update({"__INIT__": init_name or "<approved b image>", "__STRENGTH__": st["strength"]})
    body = {"prompt": sub(tpl, m)}
    if a.dry_run: print("DRY-RUN would queue", ident["id"] + L, st["mode"], "seed", st["seed"], "init", m.get("__INIT__")); return
    pid = rec.get("prompt_id")
    if not pid or rec.get("status") != "queued":
        pid = json.loads(call(base, "/prompt", json.dumps(body).encode(), "application/json"))["prompt_id"]
        state["stages"][L] = {"status": "queued", "prompt_id": pid}; save_state(sd, ident["id"], state)
    imgs = wait_result(base, pid, a.max_wait, a.poll); im = imgs[0]; data = fetch(base, im)
    if not is_png(data): raise SystemExit("server returned a non-PNG for %s" % (ident["id"] + L))
    os.makedirs(os.path.dirname(raw), exist_ok=True); open(raw, "wb").write(data)
    state["stages"][L] = {"status": "done", "prompt_id": pid, "returned": {k: im.get(k) for k in ("filename", "subfolder", "type")}, "sha256": sha(data)}; save_state(sd, ident["id"], state)
    print(ident["id"] + L, "done as", im["filename"])

def pick(q, a):
    ids = a.ids or [i["id"] for i in q["identities"][: a.first]]; have = {i["id"]: i for i in q["identities"]}
    for i in ids:
        if i not in have: raise Refused("%s is not in the queue" % i)
    return [have[i] for i in ids]

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["plan", "check", "bases", "approve", "ages", "finalize"]); ap.add_argument("names", nargs="*", help="identity ids for `approve`")
    ap.add_argument("--server", default="http://127.0.0.1:8188"); ap.add_argument("--checkpoint"); ap.add_argument("--first", type=int, default=5); ap.add_argument("--ids", nargs="*")
    ap.add_argument("--stage-dir", default=os.path.join(ROOT, "dist", "ch77-art-stage")); ap.add_argument("--out", default=None); ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--max-wait", type=float, default=900); ap.add_argument("--poll", type=float, default=2.0)
    a = ap.parse_args(); q = load_queue(); [template(n) for n in NEEDS]
    if a.cmd == "plan":
        for i in pick(q, a): print(i["id"], "g=%d sk=%s" % (i["g"], i["sk"]), "order", "".join(i["group"]["order"]), "seeds", [s["seed"] for s in i["stages"]])
        print("plan only: nothing sent, nothing written. 5 stages per identity, base b first, approval before a/c/d/e."); return
    if a.cmd == "approve":
        for n in a.names:
            raw = os.path.join(a.stage_dir, n, "raw", n + "b.png"); s = load_state(a.stage_dir, n)
            if s["stages"].get("b", {}).get("status") != "done" or not os.path.exists(raw): raise Refused("%s has no finished b image to approve" % n)
            s["approved"] = True; s["approved_sha256"] = s["stages"]["b"]["sha256"]; save_state(a.stage_dir, n, s); print("approved", n)
        return
    if a.cmd == "finalize": return finalize(a, q)
    base = local_base(a.server)
    if a.cmd == "check":
        if not a.checkpoint: raise Refused("--checkpoint is required")
        check(base, a.checkpoint); print("OK: server reachable at", base, "checkpoint", a.checkpoint, "templates valid"); return
    if not a.checkpoint: raise Refused("--checkpoint is required")
    if not a.dry_run: check(base, a.checkpoint)
    for ident in pick(q, a):
        s = load_state(a.stage_dir, ident["id"])
        if a.cmd == "bases": run_stage(a, base, a.stage_dir, ident, ident["stages"][1], s)
        else:
            braw = os.path.join(a.stage_dir, ident["id"], "raw", ident["id"] + "b.png")
            if not s.get("approved") and not a.dry_run: print(ident["id"], "skipped: base not approved (run `approve`)"); continue
            init = None
            if not a.dry_run:
                data = open(braw, "rb").read()
                if sha(data) != s.get("approved_sha256"): raise Refused("%s base changed after approval; approve again" % ident["id"])
                body, ct = multipart({"type": "input", "overwrite": "true"}, ident["id"] + "b.png", data)
                r = json.loads(call(base, "/upload/image", body, ct)); init = (r.get("subfolder") + "/" if r.get("subfolder") else "") + r["name"]
            for st in ident["stages"]:
                if st["stage"] != 1: s = load_state(a.stage_dir, ident["id"]); run_stage(a, base, a.stage_dir, ident, st, s, init)

def finalize(a, q):
    from PIL import Image
    out = a.out or os.path.join(a.stage_dir, "webp"); os.makedirs(out, exist_ok=True); sheets = os.path.join(a.stage_dir, "contact"); os.makedirs(sheets, exist_ok=True); done = []
    for ident in q["identities"]:
        s = load_state(a.stage_dir, ident["id"]); raws = [os.path.join(a.stage_dir, ident["id"], "raw", ident["id"] + l + ".png") for l in LETTER]
        if not all(os.path.exists(r) for r in raws) or any(s["stages"].get(l, {}).get("status") != "done" for l in LETTER): continue
        ims = []
        for l, r in zip(LETTER, raws):
            b = open(r, "rb").read()
            if sha(b) != s["stages"][l]["sha256"]: raise Refused("%s%s changed since it was downloaded" % (ident["id"], l))
            im = Image.open(r).convert("RGB"); w, h = im.size; tw = int(round(h * .8))
            if tw <= w: x = (w - tw) // 2; im = im.crop((x, 0, x + tw, h))
            else: th = int(round(w / .8)); y = (h - th) // 2; im = im.crop((0, y, w, y + th))
            im = im.resize((640, 800), Image.LANCZOS); im.save(os.path.join(out, ident["id"] + l + ".webp"), "WEBP", quality=90); ims.append(im)
        sheet = Image.new("RGB", (5 * 160, 200)); [sheet.paste(im.resize((160, 200)), (k * 160, 0)) for k, im in enumerate(ims)]; sheet.save(os.path.join(sheets, ident["id"] + ".jpg"), quality=85); done.append(ident["id"])
    print("finalized %d identities -> %s (contact sheets in %s: LOOK at them: one face, ageing left to right)" % (len(done), out, sheets))
    print("next: python3 tools/qa/ch75/art-import.py validate %s --identity-qa --emit entries.json --report report.json" % out)

if __name__ == "__main__":
    try: main()
    except Refused as e: print("REFUSED:", e); sys.exit(2)
