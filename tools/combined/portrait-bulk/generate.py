"""Resumable offline ComfyUI producer for the bulk-portrait lane.

  python generate.py <queue.json> <work_dir> <out_art_dir> [--only ID ...]
                     [--kind new|c102] [--port 8189] [--limit N]

Uses only the already installed local SDXL checkpoint and IP-Adapter; no
network download and no game/runtime edits. Raw model output is kept in
work_dir/raw as PNG; accepted lane WebPs are written to out_art_dir/<kind>/.
Every output is recorded with its inputs and SHA-256 in work_dir/receipts.json.
"""
import argparse, hashlib, io, json, time, urllib.parse, urllib.request, uuid
from pathlib import Path
from PIL import Image

CKPT = "sd_xl_base_1.0.safetensors"
CLIP = "CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors"
IPADAPTER = "ip-adapter_sdxl_vit-h.safetensors"


def sha_bytes(b):
    return hashlib.sha256(b).hexdigest()


def sha_file(p):
    return sha_bytes(Path(p).read_bytes())


def atomic(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_bytes(data)
    tmp.replace(path)


class Comfy:
    def __init__(self, port):
        self.url = f"http://127.0.0.1:{port}"
        q = self.get("/queue")
        if q.get("queue_running") or q.get("queue_pending"):
            raise RuntimeError("ComfyUI queue is not idle")
        info = self.get("/object_info")
        ck = info["CheckpointLoaderSimple"]["input"]["required"]["ckpt_name"][0]
        if CKPT not in ck:
            raise RuntimeError(f"Checkpoint missing: {CKPT} in {ck}")

    def request(self, path, data=None, headers=None, timeout=60):
        req = urllib.request.Request(self.url + path, data=data, headers=headers or {})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.read()

    def get(self, path):
        return json.loads(self.request(path))

    def upload(self, path):
        path = Path(path)
        boundary = uuid.uuid4().hex
        name = "republic_bulk_" + sha_file(path)[:20] + path.suffix
        body = (f"--{boundary}\r\nContent-Disposition: form-data; name=\"image\"; filename=\"{name}\"\r\n"
                f"Content-Type: image/png\r\n\r\n").encode() + path.read_bytes() + f"\r\n--{boundary}--\r\n".encode()
        r = json.loads(self.request("/upload/image", body, {"Content-Type": f"multipart/form-data; boundary={boundary}"}, 120))
        return (r.get("subfolder", "") + "/" if r.get("subfolder") else "") + r["name"]

    def generate(self, job, raw_path):
        def node(cls, **inputs):
            return dict(class_type=cls, inputs=inputs)
        w, h = job["width"], job["height"]
        gh = ((h + 15) // 16) * 16  # SDXL latent grid; final image is center-cropped to h
        graph = {
            "1": node("CheckpointLoaderSimple", ckpt_name=CKPT),
            "2": node("CLIPTextEncode", clip=["1", 1], text=job["prompt"]),
            "3": node("CLIPTextEncode", clip=["1", 1], text=job["negative"]),
        }
        init_path = job.get("init")
        if init_path:
            init_img = Image.open(init_path).convert("RGB")
            # Use generated raw PNG when one is available in work/raw (keeps full precision).
            init_name = self.upload(init_path)
            anchor_path = job.get("anchor") or init_path
            anchor_name = self.upload(anchor_path) if Path(anchor_path) != Path(init_path) else init_name
            graph.update({
                "4": node("LoadImage", image=anchor_name),
                "5": node("LoadImage", image=init_name),
                "6": node("ImageScale", image=["5", 0], upscale_method="lanczos", width=w, height=gh, crop="disabled"),
                "7": node("VAEEncode", pixels=["6", 0], vae=["1", 2]),
            })
            model = ["1", 0]
            if job.get("ip_weight", 0) > 0:
                graph.update({
                    "20": node("CLIPVisionLoader", clip_name=CLIP),
                    "21": node("IPAdapterModelLoader", ipadapter_file=IPADAPTER),
                    "22": node("IPAdapterAdvanced", model=["1", 0], ipadapter=["21", 0], image=["4", 0],
                               weight=job["ip_weight"], weight_type="linear", combine_embeds="concat",
                               start_at=0.0, end_at=1.0, embeds_scaling="V only", clip_vision=["20", 0]),
                })
                model = ["22", 0]
            latent = ["7", 0]
        else:
            graph.update({"6": node("EmptyLatentImage", width=w, height=gh, batch_size=1)})
            model = ["1", 0]
            if job.get("anchor") and job.get("ip_weight", 0) > 0:
                anchor_name = self.upload(job["anchor"])
                graph.update({
                    "4": node("LoadImage", image=anchor_name),
                    "20": node("CLIPVisionLoader", clip_name=CLIP),
                    "21": node("IPAdapterModelLoader", ipadapter_file=IPADAPTER),
                    "22": node("IPAdapterAdvanced", model=["1", 0], ipadapter=["21", 0], image=["4", 0],
                               weight=job["ip_weight"], weight_type="linear", combine_embeds="concat",
                               start_at=0.0, end_at=1.0, embeds_scaling="V only", clip_vision=["20", 0]),
                })
                model = ["22", 0]
            latent = ["6", 0]
        graph.update({
            "11": node("KSampler", model=model, seed=job["seed"], steps=job["steps"], cfg=job["cfg"],
                       sampler_name="dpmpp_2m", scheduler="karras", positive=["2", 0], negative=["3", 0],
                       latent_image=latent, denoise=job["denoise"]),
            "12": node("VAEDecode", samples=["11", 0], vae=["1", 2]),
            "13": node("SaveImage", images=["12", 0], filename_prefix="republic_bulk_" + job["id"] + "_" + job["stage"]),
        })
        resp = json.loads(self.request("/prompt", json.dumps({"prompt": graph, "client_id": uuid.uuid4().hex}).encode(),
                                       {"Content-Type": "application/json"}))
        pid = resp["prompt_id"]
        start = time.monotonic()
        while time.monotonic() - start < 1200:
            hist = self.get("/history/" + pid).get(pid)
            if hist:
                if hist.get("status", {}).get("status_str") == "error":
                    raise RuntimeError(json.dumps(hist.get("status"))[:2000])
                imgs = hist.get("outputs", {}).get("13", {}).get("images", [])
                if imgs:
                    data = self.request("/view?" + urllib.parse.urlencode(imgs[0]), timeout=120)
                    with Image.open(io.BytesIO(data)) as im:
                        im.load()
                        if im.size != (w, gh):
                            raise RuntimeError(f"Unexpected image size {im.size} for {job['file']}")
                        rgb = im.convert("RGB")
                        if gh != h:
                            top = (gh - h) // 2
                            rgb = rgb.crop((0, top, w, top + h))
                    atomic(raw_path, data)
                    buf = io.BytesIO()
                    rgb.save(buf, "WEBP", quality=90, method=6)
                    return buf.getvalue(), time.monotonic() - start
            time.sleep(1.5)
        raise TimeoutError("ComfyUI job timed out")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("queue", type=Path)
    ap.add_argument("work", type=Path)
    ap.add_argument("out", type=Path)
    ap.add_argument("--only", nargs="*", default=None)
    ap.add_argument("--kind", choices=["new", "c102"], default=None)
    ap.add_argument("--port", type=int, default=8189)
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--stages", nargs="*", default=None)
    args = ap.parse_args()
    q = json.loads(args.queue.read_text(encoding="utf-8"))
    args.work.mkdir(parents=True, exist_ok=True)
    raw_dir = args.work / "raw"
    raw_dir.mkdir(parents=True, exist_ok=True)
    rec_path = args.work / "receipts.json"
    receipts = json.loads(rec_path.read_text(encoding="utf-8")) if rec_path.exists() else {}

    def keep(j):
        return not args.stages or j.get("stage") in args.stages
    jobs = []
    if args.kind in (None, "new"):
        for ent in q["new"]:
            i = ent["entry"]["i"]
            if args.only and i not in args.only:
                continue
            jobs.extend(j for j in ent["stages"] if keep(j))
    if args.kind in (None, "c102"):
        for j in q["repairs"]:
            if args.only and j["id"] not in args.only:
                continue
            if keep(j):
                jobs.append(j)

    comfy = None
    done = 0
    for job in jobs:
        kind = "c102" if job["file"].startswith("c102_") else "studio"
        out_path = args.out / kind / job["file"]
        raw_path = raw_dir / (job["file"][:-5] + ".png")
        init_for_sig = job.get("init")
        anchor_for_sig = job.get("anchor") or init_for_sig
        # For age edits, prefer the generated raw PNG of the source stage if it exists.
        init_file = None
        if init_for_sig and Path(init_for_sig).exists():
            init_file = init_for_sig
            anchor_file = anchor_for_sig
        elif init_for_sig:
            src_raw = raw_dir / init_for_sig
            if src_raw.exists():
                init_file = str(src_raw)
                anchor_raw = raw_dir / job["anchor"]
                anchor_file = str(anchor_raw) if anchor_raw.exists() else init_file
            else:
                raise RuntimeError(f"Source stage not generated yet: {init_for_sig}")
        else:
            init_file = None
            anchor_file = None
            if anchor_for_sig:
                src_raw = raw_dir / anchor_for_sig
                if src_raw.exists():
                    anchor_file = str(src_raw)
                else:
                    raise RuntimeError(f"Anchor stage not generated yet: {anchor_for_sig}")
        run_job = dict(job, init=init_file, anchor=anchor_file)
        sig = dict(prompt=job["prompt"], negative=job["negative"], seed=job["seed"], width=job["width"],
                   height=job["height"], denoise=job["denoise"], ip_weight=job.get("ip_weight", 0),
                   steps=job["steps"], cfg=job["cfg"], init=sha_file(init_file) if init_file else None,
                   anchor=sha_file(anchor_file) if anchor_file and anchor_file != init_file else None,
                   checkpoint=CKPT)
        if out_path.exists() and job["file"] in receipts and receipts[job["file"]].get("inputs") == sig \
                and receipts[job["file"]].get("sha256") == sha_file(out_path):
            continue
        if args.limit and done >= args.limit:
            break
        if comfy is None:
            comfy = Comfy(args.port)
        data, secs = comfy.generate(run_job, raw_path)
        with Image.open(io.BytesIO(data)) as chk:
            if chk.size != (job["width"], job["height"]):
                raise RuntimeError("bad final size")
        atomic(out_path, data)
        receipts[job["file"]] = dict(kind=job.get("kind"), id=job["id"], stage=job["stage"], inputs=sig,
                                     sha256=sha_file(out_path), bytes=len(data), raw_sha256=sha_file(raw_path),
                                     seconds=round(secs, 2), generated_utc=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                                     review="pending")
        atomic(rec_path, (json.dumps(receipts, indent=2) + "\n").encode())
        done += 1
        print(f"{job['file']} {secs:.1f}s {len(data)}B", flush=True)
    print(f"done={done} remaining={sum(1 for j in jobs if not (args.out / ('c102' if j['file'].startswith('c102_') else 'studio') / j['file']).exists())}", flush=True)


if __name__ == "__main__":
    main()
