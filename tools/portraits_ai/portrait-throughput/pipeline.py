#!/usr/bin/env python3
"""Shared ComfyUI client, acceptance gate and resource monitor for the portrait throughput benchmark.

Fixed model and quality settings come from the existing local portrait factory
(`tools/combined/portrait-factory/generate.py` at commit
8881b2b422ac5c954bcfdc38bbce61033d179817, branch `freebuff/portrait-factory-ch120`).
Only the already-installed local ComfyUI models are used. No downloads, model
changes, runtime edits or asset writes are performed here.

Run with the existing ComfyUI embedded Python (Pillow is installed there):
  D:/Documents/Republic/ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/python_embeded/python.exe
"""
import hashlib
import io
import json
import os
import statistics
import subprocess
import threading
import time
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

from PIL import Image

CKPT = "sd_xl_base_1.0.safetensors"
CLIP = "CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors"
IPADAPTER = "ip-adapter_sdxl_vit-h.safetensors"
WEBP_QUALITY = 90
WEBP_METHOD = 6
COLORFULNESS_MIN = 8.0
REQUIRED_NODES = (
    "CheckpointLoaderSimple", "CLIPTextEncode", "LoadImage", "ImageScale",
    "VAEEncode", "EmptyLatentImage", "CLIPVisionLoader", "IPAdapterModelLoader",
    "IPAdapterAdvanced", "KSampler", "VAEDecode", "SaveImage",
)


class PipelineError(RuntimeError):
    pass


class MissingDependency(PipelineError):
    pass


def utcnow():
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def sha_bytes(data):
    return hashlib.sha256(data).hexdigest()


def sha_file(path):
    return sha_bytes(Path(path).read_bytes())


def atomic_write(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_bytes(data)
    tmp.replace(path)


def colorfulness(im):
    im = im.convert("RGB").resize((64, 80))
    px = list(im.getdata())
    return round(sum(max(r, g, b) - min(r, g, b) for r, g, b in px) / len(px), 2)


def gpu_info():
    out = subprocess.check_output(
        ["nvidia-smi", "--query-gpu=name,memory.total,memory.used,memory.free", "--format=csv,noheader,nounits"],
        text=True, timeout=10,
    ).strip().splitlines()[0]
    parts = [p.strip() for p in out.split(",")]
    return {
        "name": parts[0],
        "total_mib": int(float(parts[1])),
        "initial_used_mib": int(float(parts[2])),
        "initial_free_mib": int(float(parts[3])),
    }


def nvidia_sample():
    out = subprocess.check_output(
        ["nvidia-smi", "--query-gpu=memory.used,memory.total", "--format=csv,noheader,nounits"],
        text=True, timeout=10,
    ).strip().splitlines()[0]
    used, total = [int(float(x.strip())) for x in out.split(",")]
    return used, total


def validate_and_encode(raw_bytes, job):
    """Decode raw ComfyUI PNG (640x816), center-crop to 640x800 and encode WebP q90 m6.

    Mirrors portrait-factory/generate.py and the automated checks in verify.py
    (WebP VP8/VP8L, 640x800, colorfulness >= 8).
    """
    w, h = int(job["width"]), int(job["height"])
    gh = ((h + 15) // 16) * 16
    with Image.open(io.BytesIO(raw_bytes)) as im:
        im.load()
        raw_size = im.size
        if raw_size != (w, gh):
            raise PipelineError("Unexpected raw image size %s for %s (expected %s)" % (raw_size, job["file"], (w, gh)))
        rgb = im.convert("RGB")
    if gh != h:
        top = (gh - h) // 2
        rgb = rgb.crop((0, top, w, top + h))
    buf = io.BytesIO()
    rgb.save(buf, "WEBP", quality=WEBP_QUALITY, method=WEBP_METHOD)
    data = buf.getvalue()
    if len(data) < 16 or data[8:12] != b"WEBP" or data[12:16] not in (b"VP8 ", b"VP8L"):
        raise PipelineError("Encoded output is not VP8/VP8L WebP for " + job["file"])
    with Image.open(io.BytesIO(data)) as chk:
        chk.load()
        if chk.size != (w, h):
            raise PipelineError("Encoded size %s != %s for %s" % (chk.size, (w, h), job["file"]))
        c = colorfulness(chk)
    if c < COLORFULNESS_MIN:
        raise PipelineError("Desaturated/grayscale proxy %s < %s for %s" % (c, COLORFULNESS_MIN, job["file"]))
    return data, {
        "width": w, "height": h, "bytes": len(data), "sha256": sha_bytes(data),
        "colorfulness": c, "raw_bytes": len(raw_bytes), "raw_sha256": sha_bytes(raw_bytes),
        "raw_size": list(raw_size),
    }


class ComfyClient:
    def __init__(self, port):
        self.url = "http://127.0.0.1:%d" % port
        self.port = port
        self.object_info = self.get("/object_info")
        for name in REQUIRED_NODES:
            if name not in self.object_info:
                raise PipelineError("ComfyUI node unavailable: " + name)
        ck = self.object_info["CheckpointLoaderSimple"]["input"]["required"]["ckpt_name"][0]
        if CKPT not in ck:
            raise PipelineError("Checkpoint missing: %s in %s" % (CKPT, ck))
        clip = self.object_info["CLIPVisionLoader"]["input"]["required"]["clip_name"][0]
        if CLIP not in clip:
            raise PipelineError("CLIP vision missing: %s in %s" % (CLIP, clip))
        ipa = self.object_info["IPAdapterModelLoader"]["input"]["required"]["ipadapter_file"][0]
        if IPADAPTER not in ipa:
            raise PipelineError("IP-Adapter missing: %s in %s" % (IPADAPTER, ipa))

    def request(self, path, data=None, headers=None, timeout=120):
        req = urllib.request.Request(self.url + path, data=data, headers=headers or {})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as exc:
            raise PipelineError("ComfyUI %s failed: %s" % (path, exc))

    def get(self, path):
        body = self.request(path)
        return json.loads(body) if body else {}

    def post_json(self, path, payload, timeout=120):
        body = self.request(
            path, json.dumps(payload).encode("utf-8"),
            {"Content-Type": "application/json"}, timeout=timeout,
        )
        return json.loads(body) if body else {}

    def upload(self, path):
        path = Path(path)
        boundary = uuid.uuid4().hex
        name = "republic_throughput_" + sha_file(path)[:20] + path.suffix
        body = (
            ("--%s\r\nContent-Disposition: form-data; name=\"image\"; filename=\"%s\"\r\n"
             "Content-Type: image/png\r\n\r\n" % (boundary, name)).encode()
            + path.read_bytes()
            + ("\r\n--%s\r\nContent-Disposition: form-data; name=\"type\"\r\n\r\ninput\r\n" % boundary).encode()
            + ("--%s\r\nContent-Disposition: form-data; name=\"overwrite\"\r\n\r\ntrue\r\n" % boundary).encode()
            + ("--%s--\r\n" % boundary).encode()
        )
        reply = json.loads(self.request(
            "/upload/image", body, {"Content-Type": "multipart/form-data; boundary=" + boundary}, 180
        ))
        return (reply.get("subfolder", "") + "/" if reply.get("subfolder") else "") + reply["name"]

    def build_graph(self, job, init_name, anchor_name):
        def node(cls, **inputs):
            return dict(class_type=cls, inputs=inputs)
        w, h = int(job["width"]), int(job["height"])
        gh = ((h + 15) // 16) * 16
        graph = {
            "1": node("CheckpointLoaderSimple", ckpt_name=CKPT),
            "2": node("CLIPTextEncode", clip=["1", 1], text=job["prompt"]),
            "3": node("CLIPTextEncode", clip=["1", 1], text=job["negative"]),
        }
        init_path = job.get("init")
        if init_name:
            graph.update({
                "4": node("LoadImage", image=anchor_name or init_name),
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
            if anchor_name and job.get("ip_weight", 0) > 0:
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
                       filename_prefix="republic_throughput_" + job["id"] + "_" + job["stage"]),
        })
        return graph

    def submit(self, graph):
        reply = self.post_json("/prompt", {"prompt": graph, "client_id": uuid.uuid4().hex})
        pid = reply.get("prompt_id")
        if not pid:
            raise PipelineError("ComfyUI returned no prompt_id: %s" % json.dumps(reply)[:500])
        return pid

    def history(self, pid):
        return self.get("/history/" + urllib.parse.quote(pid)).get(pid)

    def queue_state(self):
        return self.get("/queue")

    def interrupt(self):
        return self.post_json("/interrupt", {})

    def fetch_output(self, hist, job):
        outputs = hist.get("outputs", {}).get("13", {}).get("images", [])
        chosen = None
        for item in outputs:
            if item.get("type") == "output":
                chosen = item
                break
        if not chosen:
            raise PipelineError("Expected output image missing from ComfyUI history for " + job["file"])
        query = urllib.parse.urlencode({"filename": chosen["filename"],
                                        "subfolder": chosen.get("subfolder", ""),
                                        "type": chosen.get("type", "output")})
        return self.request("/view?" + query, timeout=180)


def classify_history(hist):
    if not hist:
        return "running", ""
    status = hist.get("status") or {}
    messages = status.get("messages") or []
    events = []
    for item in messages:
        if isinstance(item, (list, tuple)) and len(item) >= 2:
            events.append(item[0])
    status_str = str(status.get("status_str", "")).lower()
    if "execution_interrupted" in events:
        return "interrupted", "execution_interrupted"
    if status_str == "error" or "execution_error" in events:
        return "error", status_str or "execution_error"
    if status.get("completed") or status_str == "success" or "execution_success" in events:
        imgs = (hist.get("outputs", {}).get("13", {}) or {}).get("images", [])
        if any(x.get("type") == "output" for x in imgs):
            return "success", ""
        return "error", "completed without output"
    return "running", ""


def execution_timings(hist):
    status = (hist or {}).get("status") or {}
    messages = status.get("messages") or []
    start = end = None
    events = []
    for item in messages:
        if not (isinstance(item, (list, tuple)) and len(item) >= 2):
            continue
        event, data = item[0], item[1]
        events.append(event)
        ts = data.get("timestamp") if isinstance(data, dict) else None
        if event == "execution_start" and isinstance(ts, (int, float)):
            start = ts
        if event in ("execution_success", "execution_error", "execution_interrupted") and isinstance(ts, (int, float)):
            end = ts
    seconds = round((end - start) / 1000.0, 3) if start is not None and end is not None and end >= start else None
    return {"events": events, "execution_start_ms": start, "execution_end_ms": end,
            "execution_seconds": seconds}


class VramMonitor(threading.Thread):
    def __init__(self, interval=0.5, log_path=None):
        super().__init__(daemon=True)
        self.interval = interval
        self.log_path = Path(log_path) if log_path else None
        self.samples = []
        self.invalid = []
        self._stop = threading.Event()
        self._lock = threading.Lock()
        self.error = None

    def run(self):
        while not self._stop.is_set():
            try:
                used, total = nvidia_sample()
                if 0 <= used <= total:
                    with self._lock:
                        self.samples.append({"t": round(time.monotonic(), 3), "utc": utcnow(),
                                             "used_mib": used, "total_mib": total})
                else:
                    # The Windows WDDM driver occasionally returns a garbage counter
                    # during VRAM oversubscription (for example 17592181858407 MiB).
                    with self._lock:
                        self.invalid.append({"t": round(time.monotonic(), 3), "utc": utcnow(),
                                             "raw_used_mib": used, "total_mib": total})
            except Exception as exc:  # keep sampling; record error once
                self.error = str(exc)
            self._stop.wait(self.interval)

    def stop(self):
        self._stop.set()
        self.join(timeout=5)
        if self.log_path:
            self.log_path.parent.mkdir(parents=True, exist_ok=True)
            with self.log_path.open("w", encoding="utf-8") as fh:
                for s in self.samples:
                    fh.write(json.dumps(s) + "\n")
                for s in self.invalid:
                    fh.write(json.dumps({"invalid": True, **s}) + "\n")

    def snapshot(self):
        with self._lock:
            return list(self.samples)

    def summary(self):
        data = self.snapshot()
        with self._lock:
            invalid = list(self.invalid)
        base = {"invalid_sample_count": len(invalid), "invalid_used_examples": [x["raw_used_mib"] for x in invalid[:5]]}
        if not data:
            return {"sample_count": 0, "peak_vram_mib": None, "baseline_vram_mib": None,
                    "peak_delta_mib": None, "min_free_vram_mib": None, "peak_vram_percent": None,
                    **base}
        used = [s["used_mib"] for s in data]
        total = data[-1]["total_mib"]
        baseline = data[0]["used_mib"]
        peak = max(used)
        free = [s["total_mib"] - s["used_mib"] for s in data]
        return {
            "sample_count": len(data),
            "baseline_vram_mib": baseline,
            "peak_vram_mib": peak,
            "peak_delta_mib": peak - baseline,
            "mean_vram_mib": round(sum(used) / len(used), 1),
            "min_free_vram_mib": min(free),
            "total_vram_mib": total,
            "peak_vram_percent": round(100.0 * peak / total, 2),
            "sampling_interval_seconds": self.interval,
            "sampler_error": self.error,
            **base,
        }


def stats(values):
    if not values:
        return {"count": 0, "sum": 0.0, "mean": None, "median": None, "min": None, "max": None, "p90": None}
    ordered = sorted(values)
    idx = min(len(ordered) - 1, int(round(0.9 * (len(ordered) - 1))))
    return {
        "count": len(values),
        "sum": round(sum(values), 3),
        "mean": round(statistics.mean(values), 3),
        "median": round(statistics.median(values), 3),
        "min": round(min(values), 3),
        "max": round(max(values), 3),
        "p90": round(ordered[idx], 3),
    }


class PipelineRunner:
    """Resumable, dependency-aware producer using the fixed portrait-factory queue."""

    def __init__(self, queue_path, work_dir, port, queue_depth=1, only=None, stages=None, vram_interval=0.5):
        self.queue_path = Path(queue_path)
        self.queue = json.loads(self.queue_path.read_text(encoding="utf-8"))
        self.work = Path(work_dir)
        self.raw_dir = self.work / "raw"
        self.out_dir = self.work / "out" / "studio"
        self.raw_dir.mkdir(parents=True, exist_ok=True)
        self.out_dir.mkdir(parents=True, exist_ok=True)
        self.receipts_path = self.work / "receipts.json"
        self.pending_path = self.work / "pending.json"
        self.receipts = json.loads(self.receipts_path.read_text(encoding="utf-8")) if self.receipts_path.exists() else {}
        self.pending = json.loads(self.pending_path.read_text(encoding="utf-8")) if self.pending_path.exists() else {}
        self.queue_depth = queue_depth
        self.port = port
        self.only = set(only) if only else None
        self.stages = set(stages) if stages else None
        self.vram_interval = vram_interval
        self.client = None
        self.model_cfg = self.queue.get("model") or {}
        self.jobs = []
        for job in self.queue["jobs"]:
            if self.only and job["id"] not in self.only:
                continue
            if self.stages and job["stage"] not in self.stages:
                continue
            if int(job["steps"]) != 28 or float(job["cfg"]) != 6.5:
                raise PipelineError("Queue job does not match fixed settings: " + job["file"])
            if int(job["width"]) != 640 or int(job["height"]) != 800:
                raise PipelineError("Queue job does not match fixed 640x800 size: " + job["file"])
            self.jobs.append(job)
        self.events = []

    def event(self, kind, **data):
        entry = {"utc": utcnow(), "event": kind}
        entry.update(data)
        self.events.append(entry)

    def out_path(self, job):
        return self.out_dir / job["file"]

    def raw_path(self, job):
        return self.raw_dir / (job["file"][:-5] + ".png")

    def save_receipts(self):
        atomic_write(self.receipts_path, (json.dumps(self.receipts, indent=2, sort_keys=True) + "\n").encode())

    def save_pending(self):
        atomic_write(self.pending_path, (json.dumps(self.pending, indent=2, sort_keys=True) + "\n").encode())

    def resolve_sources(self, job):
        """Return existing raw init/anchor paths or raise MissingDependency."""
        init_for_sig = job.get("init")
        anchor_for_sig = job.get("anchor") or init_for_sig
        init_file = None
        anchor_file = None
        if init_for_sig:
            candidate = Path(init_for_sig)
            if candidate.exists():
                init_file = candidate
                anchor_file = Path(anchor_for_sig) if anchor_for_sig else candidate
                if not anchor_file.exists():
                    raise MissingDependency(anchor_for_sig)
            else:
                src_raw = self.raw_dir / init_for_sig
                if not src_raw.exists():
                    raise MissingDependency(init_for_sig)
                init_file = src_raw
                anchor_raw = self.raw_dir / anchor_for_sig if anchor_for_sig else src_raw
                anchor_file = anchor_raw if anchor_raw.exists() else src_raw
        else:
            if anchor_for_sig:
                anchor_raw = self.raw_dir / anchor_for_sig
                if not anchor_raw.exists():
                    raise MissingDependency(anchor_for_sig)
                anchor_file = anchor_raw
        return init_file, anchor_file

    def signature(self, job, init_file, anchor_file):
        return {
            "prompt": job["prompt"], "negative": job["negative"], "seed": job["seed"],
            "width": job["width"], "height": job["height"], "denoise": job["denoise"],
            "ip_weight": job.get("ip_weight", 0), "steps": job["steps"], "cfg": job["cfg"],
            "init": sha_file(init_file) if init_file else None,
            "anchor": sha_file(anchor_file) if anchor_file and anchor_file != init_file else None,
            "checkpoint": CKPT, "clip_vision": CLIP, "ipadapter": IPADAPTER,
        }

    def valid_existing(self, job):
        try:
            init_file, anchor_file = self.resolve_sources(job)
        except MissingDependency:
            return False, None, None
        sig = self.signature(job, init_file, anchor_file)
        rec = self.receipts.get(job["file"])
        out_path = self.out_path(job)
        raw_path = self.raw_path(job)
        if not isinstance(rec, dict) or not rec.get("accepted"):
            return False, sig, (init_file, anchor_file)
        if rec.get("inputs") != sig or not out_path.exists() or not raw_path.exists():
            return False, sig, (init_file, anchor_file)
        if sha_file(out_path) != rec.get("sha256") or sha_file(raw_path) != rec.get("raw_sha256"):
            return False, sig, (init_file, anchor_file)
        return True, sig, (init_file, anchor_file)

    def accept_completed(self, job, hist, sig, submit_monotonic, submit_utc, queue_depth, recovered=False, prompt_id=None):
        raw_bytes = self.client.fetch_output(hist, job)
        data, meta = validate_and_encode(raw_bytes, job)
        raw_path = self.raw_path(job)
        out_path = self.out_path(job)
        atomic_write(raw_path, raw_bytes)
        atomic_write(out_path, data)
        timings = execution_timings(hist)
        completion_monotonic = time.monotonic()
        rec = {
            "kind": job.get("kind"), "id": job["id"], "stage": job["stage"],
            "inputs": sig, "sha256": meta["sha256"], "bytes": meta["bytes"],
            "raw_sha256": meta["raw_sha256"], "colorfulness": meta["colorfulness"],
            "accepted": True, "queue_depth": queue_depth, "prompt_id": prompt_id,
            "recovered_from_pending": recovered,
            "generated_utc": utcnow(),
            "submit_utc": submit_utc,
            "completion_utc": utcnow(),
            "completion_seconds": round(completion_monotonic - submit_monotonic, 3) if submit_monotonic else None,
            "execution_seconds": timings.get("execution_seconds"),
            "history_events": timings.get("events"),
        }
        self.receipts[job["file"]] = rec
        self.save_receipts()
        self.pending.pop(job["file"], None)
        self.save_pending()
        self.event("accepted", file=job["file"], sha256=meta["sha256"],
                   execution_seconds=timings.get("execution_seconds"), recovered=recovered,
                   prompt_id=prompt_id)
        return {
            "file": job["file"], "id": job["id"], "stage": job["stage"], "status": "accepted",
            "accepted": True, "skipped": False, "recovered_from_pending": recovered,
            "prompt_id": prompt_id, "sha256": meta["sha256"], "bytes": meta["bytes"],
            "colorfulness": meta["colorfulness"], "width": meta["width"], "height": meta["height"],
            "submit_utc": submit_utc, "completion_utc": utcnow(),
            "submit_monotonic": submit_monotonic, "completion_monotonic": completion_monotonic,
            "completion_seconds": rec["completion_seconds"],
            "execution_seconds": timings.get("execution_seconds"),
            "history_events": timings.get("events"),
        }

    def run(self):
        if not self.jobs:
            raise PipelineError("No jobs selected")
        self.client = ComfyClient(self.port)
        sys_start = self.client.get("/system_stats")
        self.event("run_start", queue_depth=self.queue_depth, jobs=len(self.jobs), port=self.port)
        monitor = VramMonitor(self.vram_interval, self.work / "vram-samples.jsonl")
        monitor.start()
        results = []
        failed = []
        blocked = []
        done = set()
        skipped = 0
        accepted = 0
        in_flight = {}
        first_submit_mono = None
        last_completion_mono = None
        errors = []
        try:
            # Recover pending submissions left by a killed producer before scheduling new work.
            for job in self.jobs:
                entry = self.pending.get(job["file"])
                if not isinstance(entry, dict):
                    continue
                pid = entry.get("prompt_id")
                if not pid:
                    # Uncertain submission without prompt_id: do not silently duplicate.
                    self.event("pending_uncertain", file=job["file"])
                    continue
                hist = self.client.history(pid)
                kind, detail = classify_history(hist)
                sig = entry.get("inputs")
                if kind == "success" and sig:
                    res = self.accept_completed(
                        job, hist, sig, entry.get("submitted_monotonic"),
                        entry.get("submitted_utc"), entry.get("queue_depth", self.queue_depth),
                        recovered=True, prompt_id=pid,
                    )
                    results.append(res)
                    done.add(job["file"])
                    accepted += 1
                    first_submit_mono = res["submit_monotonic"] or first_submit_mono
                    last_completion_mono = max(last_completion_mono or 0, res["completion_monotonic"])
                    continue
                if kind in ("error", "interrupted"):
                    self.pending.pop(job["file"], None)
                    self.save_pending()
                    self.event("pending_cleared", file=job["file"], detail=detail, prompt_id=pid)
                    continue
                q = self.client.queue_state()
                ids = [x[1] for x in q.get("queue_running", []) + q.get("queue_pending", []) if len(x) > 1]
                if pid in ids:
                    in_flight[job["file"]] = {
                        "job": job, "prompt_id": pid, "sig": sig,
                        "submit_monotonic": entry.get("submitted_monotonic") or time.monotonic(),
                        "submit_utc": entry.get("submitted_utc") or utcnow(),
                    }
                else:
                    # History absent and not in queue: safe to resubmit.
                    self.pending.pop(job["file"], None)
                    self.save_pending()
                    self.event("pending_missing", file=job["file"], prompt_id=pid)

            while True:
                # Mark already-valid work as skipped so selective retries touch only the target stage.
                for job in self.jobs:
                    if job["file"] in done or job["file"] in in_flight:
                        continue
                    ok, sig, sources = self.valid_existing(job)
                    if ok:
                        results.append({
                            "file": job["file"], "id": job["id"], "stage": job["stage"],
                            "status": "skipped_valid", "accepted": True, "skipped": True,
                            "sha256": self.receipts[job["file"]]["sha256"],
                        })
                        done.add(job["file"])
                        skipped += 1

                # Fill queue capacity with the first dependency-ready undecided job.
                while len(in_flight) < self.queue_depth:
                    candidate = None
                    for job in self.jobs:
                        if job["file"] in done or job["file"] in in_flight:
                            continue
                        if any(f["file"] == job["file"] for f in failed):
                            continue
                        try:
                            init_file, anchor_file = self.resolve_sources(job)
                        except MissingDependency:
                            continue
                        sig = self.signature(job, init_file, anchor_file)
                        candidate = (job, sig, init_file, anchor_file)
                        break
                    if candidate is None:
                        break
                    job, sig, init_file, anchor_file = candidate
                    init_name = self.client.upload(init_file) if init_file else None
                    anchor_name = self.client.upload(anchor_file) if anchor_file else None
                    graph = self.client.build_graph(job, init_name, anchor_name)
                    submit_mono = time.monotonic()
                    submit_utc = utcnow()
                    self.pending[job["file"]] = {
                        "status": "submitting", "inputs": sig, "queue_depth": self.queue_depth,
                        "submitted_monotonic": submit_mono, "submitted_utc": submit_utc,
                    }
                    self.save_pending()
                    try:
                        pid = self.client.submit(graph)
                    except Exception as exc:
                        self.pending.pop(job["file"], None)
                        self.save_pending()
                        failed.append({"file": job["file"], "id": job["id"], "stage": job["stage"],
                                       "status": "failed", "error": str(exc)})
                        self.event("submit_failed", file=job["file"], error=str(exc))
                        continue
                    self.pending[job["file"]].update({"status": "queued", "prompt_id": pid})
                    self.save_pending()
                    in_flight[job["file"]] = {
                        "job": job, "prompt_id": pid, "sig": sig,
                        "submit_monotonic": submit_mono, "submit_utc": submit_utc,
                    }
                    if first_submit_mono is None:
                        first_submit_mono = submit_mono
                    self.event("submitted", file=job["file"], prompt_id=pid, in_flight=len(in_flight))
                    # If this job was valid (e.g. only raw missing) break to recompute.
                # Poll in-flight jobs.
                completed_any = False
                for fname, info in list(in_flight.items()):
                    job = info["job"]
                    pid = info["prompt_id"]
                    hist = self.client.history(pid)
                    kind, detail = classify_history(hist)
                    if kind == "running":
                        continue
                    completed_any = True
                    if kind == "success":
                        try:
                            res = self.accept_completed(
                                job, hist, info["sig"], info["submit_monotonic"],
                                info["submit_utc"], self.queue_depth, recovered=False, prompt_id=pid,
                            )
                            results.append(res)
                            done.add(fname)
                            accepted += 1
                            last_completion_mono = max(last_completion_mono or 0, res["completion_monotonic"])
                        except Exception as exc:
                            failed.append({"file": job["file"], "id": job["id"], "stage": job["stage"],
                                           "status": "failed", "error": str(exc), "prompt_id": pid})
                            self.event("accept_failed", file=job["file"], error=str(exc))
                            self.pending.pop(job["file"], None)
                            self.save_pending()
                        in_flight.pop(fname, None)
                    else:
                        # error or interrupted: record failed render, clear pending, do not silently retry in this run.
                        failed.append({"file": job["file"], "id": job["id"], "stage": job["stage"],
                                       "status": "failed", "error": detail, "prompt_id": pid,
                                       "history_status": (hist or {}).get("status")})
                        self.event("job_failed", file=job["file"], detail=detail, prompt_id=pid)
                        self.pending.pop(job["file"], None)
                        self.save_pending()
                        in_flight.pop(fname, None)

                if len(done) + len(failed) >= len(self.jobs):
                    break
                if in_flight:
                    if not completed_any:
                        time.sleep(0.3)
                    continue
                # No work in flight: if any undecided job is dependency-ready, loop
                # back to submit it; otherwise the remaining jobs are blocked. Keep
                # only unresolved jobs in `blocked` (transient entries are dropped).
                blocked = []
                ready_left = False
                for job in self.jobs:
                    if job["file"] in done or any(f["file"] == job["file"] for f in failed):
                        continue
                    try:
                        self.resolve_sources(job)
                        ready_left = True
                    except MissingDependency as exc:
                        blocked.append({"file": job["file"], "missing": str(exc)})
                if ready_left:
                    continue
                break
        finally:
            monitor.stop()
            sys_end = None
            try:
                sys_end = self.client.get("/system_stats")
            except Exception:
                pass
            self.event("run_end", accepted=accepted, failed=len(failed), skipped=skipped)

        wall_seconds = None
        if first_submit_mono is not None and last_completion_mono is not None:
            wall_seconds = round(last_completion_mono - first_submit_mono, 3)
        exec_secs = [r["execution_seconds"] for r in results if r.get("execution_seconds") is not None]
        completion_secs = [r["completion_seconds"] for r in results if r.get("completion_seconds") is not None]
        queue_wait = [round(r["completion_seconds"] - r["execution_seconds"], 3)
                      for r in results if r.get("completion_seconds") is not None and r.get("execution_seconds") is not None]
        vram = monitor.summary()
        memory_pressure = bool(
            (vram.get("peak_vram_percent") or 0) >= 98.0 or
            (vram.get("min_free_vram_mib") is not None and vram["min_free_vram_mib"] < 128)
        )
        result = {
            "schema": "republic-portrait-throughput-run/1",
            "generated_utc": utcnow(),
            "arm": "%dq" % self.queue_depth,
            "queue_depth": self.queue_depth,
            "work_dir": str(self.work),
            "port": self.port,
            "queue": {"path": str(self.queue_path), "sha256": sha_file(self.queue_path),
                      "source": self.queue.get("source")},
            "model": self.model_cfg,
            "filter": {"only": sorted(self.only) if self.only else None,
                       "stages": sorted(self.stages) if self.stages else None},
            "gpu": gpu_info(),
            "comfyui": {
                "version": ((sys_start.get("system") or {}).get("comfyui_version")),
                "system_stats_start": {k: (sys_start.get("system") or {}).get(k) for k in ("os", "ram_total", "ram_free")},
                "devices_start": sys_start.get("devices"),
                "system_stats_end": {k: (sys_end.get("system") or {}).get(k) for k in ("os", "ram_total", "ram_free")} if sys_end else None,
            },
            "counts": {
                "selected_jobs": len(self.jobs),
                "accepted_this_run": accepted,
                "skipped_existing": skipped,
                "failed_renders": len(failed),
                "blocked_jobs": len(blocked),
                "total_accepted_present": accepted + skipped,
            },
            "timing": {
                "wall_seconds": wall_seconds,
                "execution_seconds": stats(exec_secs),
                "completion_seconds": stats(completion_secs),
                "queue_wait_seconds": stats(queue_wait),
            },
            "throughput": {
                "accepted_stages_per_hour": round(accepted / (wall_seconds / 3600.0), 2) if wall_seconds and accepted else 0.0,
                "accepted_stages_per_hour_including_skipped": (
                    round((accepted + skipped) / (wall_seconds / 3600.0), 2) if wall_seconds and (accepted + skipped) else 0.0
                ),
                "accepted_stages_per_compute_hour": (
                    round(accepted / (sum(exec_secs) / 3600.0), 2) if exec_secs and accepted else 0.0
                ),
            },
            "vram": vram,
            "memory_pressure": memory_pressure,
            "failed": failed,
            "blocked": blocked,
            "jobs": sorted(results, key=lambda r: r["file"]),
            "events": self.events,
        }
        atomic_write(self.work / "run-result.json", (json.dumps(result, indent=2) + "\n").encode())
        return result
