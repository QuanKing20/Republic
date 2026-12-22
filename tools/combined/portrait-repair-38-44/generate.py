"""One-queued-job repair generator for portrait stages 38-44.

  python generate.py <queue.json> <work_dir> <out_dir> [--port 8189]
                     [--only studio0038a ...] [--idle-timeout 3600]

Uses the installed local ComfyUI SDXL base + ViT-H IP-Adapter. It waits for the
shared ComfyUI queue to be empty before each submission (coordination with
Freebuff 1 on the same GPU) and never has more than one job of its own queued.
Raw PNGs and receipts stay in work_dir; accepted WebPs are written to
out_dir/studio/<file>. No runtime, catalog, network or paid-service use.
"""
import argparse
import hashlib
import io
import json
import time
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

from PIL import Image

CKPT = "sd_xl_base_1.0.safetensors"
CLIP = "CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors"
IPADAPTER = "ip-adapter_sdxl_vit-h.safetensors"


def sha_bytes(data):
    return hashlib.sha256(data).hexdigest()


def sha_file(path):
    return sha_bytes(Path(path).read_bytes())


def atomic(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_bytes(data)
    tmp.replace(path)


class Comfy:
    def __init__(self, port):
        self.url = f"http://127.0.0.1:{port}"
        info = self.get("/object_info")
        ck = info["CheckpointLoaderSimple"]["input"]["required"]["ckpt_name"][0]
        if CKPT not in ck:
            raise RuntimeError(f"Checkpoint missing: {CKPT}")
        self.version = None
        try:
            self.version = self.get("/system_stats")["system"].get("comfyui_version")
        except Exception:
            pass

    def request(self, path, data=None, headers=None, timeout=60):
        req = urllib.request.Request(self.url + path, data=data, headers=headers or {})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.read()

    def get(self, path, timeout=30):
        req = urllib.request.Request(self.url + path)
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read())

    def queue_state(self):
        q = self.get("/queue")
        return len(q.get("queue_running", [])), len(q.get("queue_pending", []))

    def wait_idle(self, timeout):
        start = time.monotonic()
        announced = False
        while True:
            try:
                running, pending = self.queue_state()
            except Exception as exc:
                running, pending = -1, -1
                if not announced:
                    print(f"shared queue probe failed ({exc}); retrying", flush=True)
                    announced = True
            if running == 0 and pending == 0:
                return time.monotonic() - start
            if time.monotonic() - start > timeout:
                raise TimeoutError(f"shared queue busy for {timeout}s")
            if not announced:
                print(f"shared GPU queue busy (running={running}, pending={pending}); waiting...", flush=True)
                announced = True
            time.sleep(4.0)

    def upload(self, path):
        path = Path(path)
        boundary = uuid.uuid4().hex
        name = "republic_repair_" + sha_file(path)[:20] + path.suffix
        body = (f"--{boundary}\r\nContent-Disposition: form-data; name=\"image\"; filename=\"{name}\"\r\n"
                f"Content-Type: image/png\r\n\r\n").encode() + path.read_bytes() + f"\r\n--{boundary}--\r\n".encode()
        r = json.loads(self.request("/upload/image", body,
                                    {"Content-Type": f"multipart/form-data; boundary={boundary}"}, 120))
        return (r.get("subfolder", "") + "/" if r.get("subfolder") else "") + r["name"]

    def generate(self, job, raw_path):
        def node(cls, **inputs):
            return dict(class_type=cls, inputs=inputs)
        w, h = job["width"], job["height"]
        gh = ((h + 15) // 16) * 16
        graph = {
            "1": node("CheckpointLoaderSimple", ckpt_name=CKPT),
            "2": node("CLIPTextEncode", clip=["1", 1], text=job["prompt"]),
            "3": node("CLIPTextEncode", clip=["1", 1], text=job["negative"]),
        }
        init_path = job.get("init")
        if init_path:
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
            "13": node("SaveImage", images=["12", 0],
                       filename_prefix="republic_repair_" + job["id"] + "_" + job["stage"]),
        })
        wait_s = self.wait_idle(self.idle_timeout)
        submit_start = time.monotonic()
        submit_utc = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        resp = json.loads(self.request("/prompt", json.dumps({"prompt": graph, "client_id": uuid.uuid4().hex}).encode(),
                                       {"Content-Type": "application/json"}))
        pid = resp["prompt_id"]
        depth = None
        try:
            depth = self.queue_state()
        except Exception:
            pass
        start = time.monotonic()
        while time.monotonic() - start < 1800:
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
                            raise RuntimeError(f"Unexpected image size {im.size}")
                        rgb = im.convert("RGB")
                        if gh != h:
                            top = (gh - h) // 2
                            rgb = rgb.crop((0, top, w, top + h))
                    atomic(raw_path, data)
                    buf = io.BytesIO()
                    rgb.save(buf, "WEBP", quality=90, method=6)
                    exec_s = time.monotonic() - start
                    return buf.getvalue(), exec_s, wait_s, submit_utc, time.strftime(
                        "%Y-%m-%dT%H:%M:%SZ", time.gmtime()), depth
            time.sleep(1.5)
        raise TimeoutError("ComfyUI job timed out")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("queue", type=Path)
    ap.add_argument("work", type=Path)
    ap.add_argument("out", type=Path)
    ap.add_argument("--port", type=int, default=8189)
    ap.add_argument("--only", nargs="*", default=None)
    ap.add_argument("--idle-timeout", type=int, default=3600)
    args = ap.parse_args()
    qpath = args.queue.resolve()
    q = json.loads(qpath.read_text(encoding="utf-8"))
    args.work.mkdir(parents=True, exist_ok=True)
    raw_dir = args.work / "raw"
    ref_dir = args.work / "reference_png"
    raw_dir.mkdir(parents=True, exist_ok=True)
    ref_dir.mkdir(parents=True, exist_ok=True)
    rec_path = args.work / "receipts.json"
    receipts = json.loads(rec_path.read_text(encoding="utf-8")) if rec_path.exists() else {}
    comfy = None
    done = 0
    selected = args.only or [j["file"] for j in q["jobs"]]
    for job in q["jobs"]:
        if job["file"] not in selected:
            continue
        out_path = args.out / "studio" / job["file"]
        raw_path = raw_dir / (job["file"][:-5] + ".png")
        init_src = (qpath.parent / job["init"]).resolve() if job.get("init") else None
        anchor_src = (qpath.parent / (job.get("anchor") or job["init"])).resolve() if job.get("anchor") else None
        init_png = anchor_png = None
        if init_src:
            if not init_src.exists():
                raise RuntimeError(f"missing reference {init_src}")
            init_png = ref_dir / (init_src.stem + ".png")
            if not init_png.exists():
                Image.open(init_src).convert("RGB").save(init_png)
            anchor_png = init_png
            if anchor_src and anchor_src.resolve() != init_src.resolve():
                anchor_png = ref_dir / (anchor_src.stem + ".png")
                if not anchor_png.exists():
                    Image.open(anchor_src).convert("RGB").save(anchor_png)
        run_job = dict(job, init=str(init_png) if init_png else None,
                       anchor=str(anchor_png) if anchor_png else None)
        sig = dict(prompt=job["prompt"], negative=job["negative"], seed=job["seed"], width=job["width"],
                   height=job["height"], denoise=job["denoise"], ip_weight=job.get("ip_weight", 0),
                   steps=job["steps"], cfg=job["cfg"],
                   init=sha_file(init_png) if init_png else None,
                   anchor=sha_file(anchor_png) if anchor_png else None, checkpoint=CKPT)
        if out_path.exists() and job["file"] in receipts and receipts[job["file"]].get("inputs") == sig \
                and receipts[job["file"]].get("sha256") == sha_file(out_path):
            continue
        if comfy is None:
            comfy = Comfy(args.port)
            comfy.idle_timeout = args.idle_timeout
        data, exec_s, wait_s, submit_utc, done_utc, depth = comfy.generate(run_job, raw_path)
        with Image.open(io.BytesIO(data)) as chk:
            if chk.format != "WEBP" or chk.size != (job["width"], job["height"]):
                raise RuntimeError("bad final image")
        atomic(out_path, data)
        receipts[job["file"]] = dict(
            file=job["file"], id=job["id"], stage=job["stage"], target_age=job["target_age"],
            kind=job.get("kind"), starting_sha256=job.get("starting_sha256"),
            source_verdict=job.get("source_verdict"), source_fix=job.get("source_fix"),
            inputs=sig, prompt=job["prompt"], negative=job["negative"],
            seed=job["seed"], steps=job["steps"], cfg=job["cfg"],
            sampler="dpmpp_2m", scheduler="karras",
            width=job["width"], height=job["height"], denoise=job["denoise"],
            ip_weight=job["ip_weight"], raw_png=raw_path.name,
            init_source=init_src.relative_to(qpath.parent).as_posix() if init_src else None,
            anchor_source=anchor_src.relative_to(qpath.parent).as_posix() if anchor_src else None,
            init_source_sha256=sha_file(init_src) if init_src else None,
            anchor_source_sha256=sha_file(anchor_src) if anchor_src else None,
            checkpoint=CKPT, clip_vision=CLIP, ipadapter=IPADAPTER,
            server_port=args.port, comfyui_version=comfy.version,
            shared_queue_idle_wait_seconds=round(wait_s, 3),
            queue_depth_after_submit=list(depth) if depth else None,
            submitted_utc=submit_utc, generated_utc=done_utc,
            seconds=round(exec_s, 2), bytes=len(data), sha256=sha_bytes(data),
            raw_sha256=sha_file(raw_path), raw_bytes=Path(raw_path).stat().st_size,
            webp_quality=90, webp_method=6, format="WEBP",
            review="pending",
        )
        atomic(rec_path, (json.dumps(receipts, indent=2) + "\n").encode())
        done += 1
        print(f"{job['file']} {exec_s:.1f}s {len(data)}B sha={sha_bytes(data)[:16]} "
              f"wait={wait_s:.1f}s", flush=True)
    print(f"done={done} receipts={len(receipts)}", flush=True)


if __name__ == "__main__":
    main()
