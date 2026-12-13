"""Windows qualification controller. Standard library only. Each GPU job has its own interpreter."""

import argparse
import base64
import hashlib
import http.client
import json
import math
import os
import re
import shutil
import statistics
import subprocess
import sys
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import urlopen

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from qualify_art import checkpoints, sdxl_candidate

WEIGHTS = "4610ad75edef83e75afdebf162d148dc628045ea6cbb83d67d4708c709c4f91d"
FIXTURES = "996f7ea326760c94c48896ae85ae4b33f163e78d650604879dd20d7a639f6304"

LOCK = "f02cc8e10cfe650e381c71063c5603e540e08a17d77ccc122f9a1f22b9ff3888"
BASE = "8cab1f6979619a428f01e4ad0b299aab14ac2fbc"
CONFIG = "462165984030d82259a11f4367a4eed129e94a7b"
MODELS = {
    "qwen3-vl:4b-instruct": "84f7ed8042fa7cdbd902f7dcb7d0370e032095047cc3244179f263b77b5bc318",
    "qwen3-vl:8b-instruct": "70e58e37beb15464e19aa903dedb2cba828b89c0fb186f75ff2738c7347b96eb",
}
ROLES = ("primary", "comfy", "candidate")
ALERTS = ("dependabot", "code-scanning", "secret-scanning")
ROOT = Path(os.environ.get("LOCALAPPDATA", Path.home())) / "RepublicQualification"
HOME = Path(os.environ.get("REPUBLIC_HOME", r"D:\Documents\Republic"))
LOCKFILE = HERE / "requirements-gpu.txt"


def hashtext(p):
    return hashlib.sha256(p.read_bytes().replace(b"\r\n", b"\n")).hexdigest()


def collect_alerts():
    # Return only numeric IDs. No raw alerts or secret values go to disk.
    output = dict.fromkeys(ALERTS)
    gh = shutil.which("gh.exe")
    if not gh:
        return output
    for kind in ALERTS:
        try:
            endpoint = (
                f"repos/QuanKing20/Republic/{kind}/alerts?state=open&per_page=100"
            )
            r = subprocess.run(
                [
                    gh,
                    "api",
                    "--hostname",
                    "github.com",
                    "--paginate",
                    endpoint,
                    "--jq",
                    ".[].number",
                ],
                env=dict(os.environ, GH_PROMPT_DISABLED="1", GH_NO_UPDATE_NOTIFIER="1"),
                timeout=45,
                stdin=subprocess.DEVNULL,
                stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,
                check=True,
            )
            ids = [int(s) for s in r.stdout.splitlines()]
            if all(0 < i < 10**9 for i in ids):
                output[kind] = sorted(set(ids))
        except (ValueError, OSError, subprocess.SubprocessError):
            pass
    return output


def local(port, path, payload=None):
    c = http.client.HTTPConnection("127.0.0.1", port, timeout=180 if payload else 5)
    try:
        c.request(
            "POST" if payload else "GET",
            path,
            json.dumps(payload) if payload else None,
            {"Content-Type": "application/json"},
        )
        r = c.getresponse()
        if r.status != 200:
            raise ValueError()
        raw = r.read(8_388_609)
        if len(raw) > 8_388_608:
            raise ValueError()
        return json.loads(raw)
    except ConnectionRefusedError:
        return None
    finally:
        c.close()


def idle():
    try:
        q = local(8188, "/queue")
        if q is not None and (q["queue_running"] != [] or q["queue_pending"] != []):
            return False
        ps = local(11434, "/api/ps")
        if ps is not None and ps["models"] != []:
            return False
        values = subprocess.check_output(
            [
                "nvidia-smi.exe",
                "--query-gpu=memory.free,utilization.gpu,temperature.gpu",
                "--format=csv,noheader,nounits",
            ],
            timeout=10,
            stderr=subprocess.DEVNULL,
            text=True,
        )
        free, load, temp = map(int, values.strip().split(","))
        return free >= 5120 and 0 <= load <= 15 and 0 < temp < 83
    except Exception:
        return False


def ready():
    for delay in (0, 4, 8):
        time.sleep(delay)
        if idle():
            return True
    return False


def vision(name, out):
    try:
        models = local(11434, "/api/tags")["models"]
        tag = next(r for r in models if r["name"] == name)
        if (
            tag["digest"] != MODELS[name]
            or tag.get("remote_host")
            or tag.get("remote_model")
        ):
            return {"error": "remote-or-changed-digest"}
        if not ready():
            return {"error": "busy"}
        image = (out / "vision.png").read_bytes()
        start = time.perf_counter()
        res = local(
            11434,
            "/api/generate",
            dict(
                model=name,
                images=[base64.b64encode(image).decode()],
                prompt="Classify this image. Reply only PORTRAIT or LANDSCAPE.",
                stream=False,
                keep_alive=0,
                options=dict(seed=7, temperature=0, num_predict=16, num_ctx=2048),
            ),
        )
        return dict(
            digest=tag["digest"],
            correct=res["done"] is True
            and res["response"].strip().upper() == "PORTRAIT",
            seconds=time.perf_counter() - start,
            tokensPerSecond=res["eval_count"] * 1e9 / res["eval_duration"],
        )
    except Exception:
        return {"error": "local-vision"}


def worker(exe, mode, out, checkpoint=None):
    if not exe or not exe.is_file():
        return {"error": "missing-python"}
    env = {
        k: v
        for k, v in os.environ.items()
        if not re.search(r"TOKEN|SECRET|PASSWORD|API_KEY|CREDENTIAL", k, re.I)
    }
    env.update(
        HF_HUB_OFFLINE="1",
        HF_HUB_DISABLE_TELEMETRY="1",
        HF_HUB_DISABLE_IMPLICIT_TOKEN="1",
        TRANSFORMERS_OFFLINE="1",
        TORCH_FORCE_WEIGHTS_ONLY_LOAD="1",
        DO_NOT_TRACK="1",
    )
    try:
        p = subprocess.run(
            [
                str(exe),
                "-I",
                "-B",
                str(HERE / "qualify_worker.py"),
                mode,
                str(out),
                str(checkpoint),
            ],
            cwd=out,
            env=env,
            timeout=1800,
            stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            check=True,
        )
        line = p.stdout.splitlines()[-1]
        if line.startswith(b"REPUBLIC_RESULT "):
            return json.loads(line[16:])
    except subprocess.TimeoutExpired:
        return {"error": "timeout"}
    except (OSError, ValueError, IndexError, subprocess.SubprocessError):
        pass
    return {"error": "worker"}


def config_files(out):
    if (
        hashtext(HERE / "sdxl-config.json")
        != "b5a8c27f1b57c611250c36d4535796a6062df49198f05fa83e95e2c2c3d88044"
    ):
        raise ValueError()
    for name, expected in json.loads((HERE / "sdxl-config.json").read_text()).items():
        if not re.fullmatch(r"[a-z0-9_]+(?:/[a-z0-9_]+)?\.(?:json|txt)", name):
            raise ValueError()
        p = out / "config" / name
        p.parent.mkdir(exist_ok=True, parents=True)
        url = f"https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0/resolve/{CONFIG}/{name}"
        with urlopen(url, timeout=45) as r:
            data = r.read(2_000_000)
        if hashlib.sha256(data).hexdigest() != expected:
            raise ValueError()
        p.write_bytes(data)


def install(out):
    target = out / "candidate"
    exe = target / "Scripts/python.exe"
    if hashtext(LOCKFILE) != LOCK or target.exists():
        raise ValueError()
    for command in [
        [sys.executable, "-I", "-m", "venv", str(target)],
        [
            exe,
            "-I",
            "-m",
            "pip",
            "--isolated",
            "install",
            "--disable-pip-version-check",
            "--no-input",
            "--only-binary=:all:",
            "--require-hashes",
            "--no-cache-dir",
            "-r",
            str(LOCKFILE),
        ],
        [exe, "-I", "-m", "pip", "--isolated", "check"],
    ]:
        subprocess.run(
            command,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=True,
            timeout=2700,
        )
    return exe


def rollback(run):
    if not re.fullmatch("[0-9a-f]{32}", run):
        raise ValueError()
    out = ROOT / run
    src = out / "candidate"
    if (
        not src.is_dir()
        or any(p.is_symlink() or p.is_junction() for p in (ROOT, out, src))
        or (out / "owner").read_text() != run + LOCK
    ):
        raise ValueError()
    if (out / "disabled").exists():
        raise ValueError()
    src.rename(out / "disabled")


def discover(explicit, paths):
    if explicit:
        return Path(explicit).resolve()
    found = {p.resolve() for p in paths if p.is_file()}
    return found.pop() if len(found) == 1 else None


def evaluate(data):
    """Recompute acceptance from measurements, ignoring saved verdicts."""
    actions = []

    if data.get("error") == "busy-or-no-telemetry":
        actions.append(
            "Let ComfyUI and Ollama go idle. Check nvidia-smi, available VRAM and temperature."
        )
    if data.get("error") == "install-or-pip-check":
        actions.append(
            "Check free disk, Python x64 and wheel access. Never bypass hashes."
        )
    if (
        isinstance(data.get("art", {}), dict)
        and data.get("art", {}).get("error") == "supply-one-trusted-sdxl-base"
    ):
        actions.append(
            "Supply -Checkpoint with a trusted local SDXL base safetensors path."
        )
    for label in ROLES:
        if not isinstance(data.get(label), dict):
            continue
        code = (
            (data[label].get("dino") or {}).get("error")
            if isinstance(data[label].get("dino"), dict)
            else None
        )
        if code == "cache-or-file":
            actions.append(
                "Check HF_HOME and access to the pinned local DINOv3 snapshot."
            )
        if (
            isinstance(data[label].get("versions"), dict)
            and data[label]["versions"].get("error") == "missing-python"
        ):
            actions.append("Set the explicit " + label + " interpreter path.")

    def require(ok, msg):
        if not ok:
            actions.append(msg)

    def positive(v):
        return type(v) in (float, int) and v > 0 and math.isfinite(v)

    def phase(name, fn):
        try:
            fn()
        except (
            KeyError,
            TypeError,
            ValueError,
            IndexError,
            AttributeError,
            OverflowError,
            ZeroDivisionError,
        ):
            actions.append(
                f"{name} incomplete. Check cache, dependencies, GPU availability and stage error."
            )

    def setup():
        require(
            data["schema"] == 1
            and data["lock"] == LOCK
            and data["base"] == BASE
            and data["installed"] is True
            and data["smoke"]["complete"] is True,
            "Rebuild the isolated environment and verify the lock.",
        )
        p = data["candidate"]["versions"]
        require(
            p["python"].startswith("3.12.")
            and all(
                p["packages"][k] == v
                for k, v in dict(
                    torch="2.13.0+cu130",
                    torchvision="0.28.0+cu130",
                    transformers="5.27.1",
                    diffusers="0.43.0",
                    filelock="4.5.3",
                ).items()
            ),
            "Candidate version drift. Rebuild.",
        )

    phase("Setup", setup)
    for role in ROLES:

        def check():
            item = data[role]
            k = item["kernels"]
            require(
                k["device"] == "5070-laptop"
                and k["capability"] == "12.0"
                and 7400 <= k["total"] <= 8300
                and (role != "candidate" or k["cuda"] == "13.0")
                and all(
                    positive(k["ms"]["torch." + d])
                    for d in ("float32", "float16", "bfloat16")
                ),
                role + " CUDA mismatch. Check driver and kernels.",
            )
            d = item["dino"]
            require(
                d["weights"] == WEIGHTS
                and d["fixtures"] == FIXTURES
                and d["stable"] is True,
                role + " DINO drift. Verify cached snapshot.",
            )
            h = d["holdout"]
            require(
                h["tp"] == 96
                and h["fn"] == h["abstainPositive"] == 0
                and h["tn"] >= 27
                and h["fp"] <= 4
                and h["abstainNegative"] <= 65
                and all(
                    type(x) is int and x >= 0
                    for x in [h["tn"], h["fp"], h["abstainNegative"]]
                )
                and h["tn"] + h["fp"] + h["abstainNegative"] == 96,
                role + " DINO holdout regression. Retain production.",
            )
            require(
                len(d["times"]) == 3
                and all(map(positive, d["times"]))
                and positive(d["reserved"])
                and d["reserved"] < 7168,
                role + " invalid DINO timing or memory.",
            )

        phase(role, check)

    def compare():
        c = data["candidate"]["dino"]
        for role in ("primary", "comfy"):
            b = data[role]["dino"]
            require(
                statistics.median(c["times"]) <= 1.15 * statistics.median(b["times"])
                and c["reserved"] <= b["reserved"] + 256,
                f"DINO slower or larger vs {role}. Repeat idle and compare SDPA.",
            )

    phase("DINO comparison", compare)

    def art():
        a = data["art"]
        for role in ["primary", "candidate"]:
            r = a[role]
            require(
                re.fullmatch("[0-9a-f]{64}", r["checkpoint"])
                and r["checkpoint"] == a["primary"]["checkpoint"]
                and r["config"]
                == "6d7b93508390ab91ac5bfbe4aeb4dc2d83f7bb1b05fb069d714b5b0c75f70d44",
                "Use the same SDXL checkpoint and config.",
            )
            require(
                [i["seed"] for i in r["images"]] == [781201, 781203, 781201, 781202],
                "Restore all four SDXL fixtures.",
            )
            for i in r["images"]:
                require(
                    positive(i["seconds"])
                    and 0 < i["allocated"] <= i["reserved"] <= 7168
                    and 0.04 < i["spread"] <= 0.51
                    and 0 <= i["clipped"] < 0.25
                    and re.fullmatch("[0-9a-f]{64}", i["sha"]),
                    role + " SDXL output or VRAM failed. Inspect PNGs and offload.",
                )
            diff = a["compare"][role]
            require(
                0 <= diff["repeat"] <= 0.005
                and len(diff["mae"]) == 4
                and all(0 <= x <= 0.08 for x in diff["mae"]),
                role + " image drift. Review matched pairs.",
            )
        require(
            all(
                y["seconds"] <= 1.2 * x["seconds"]
                and y["reserved"] <= x["reserved"] + 512
                for x, y in zip(a["primary"]["images"], a["candidate"]["images"])
            ),
            "SDXL regression. Compare tiling before switching.",
        )

    phase("SDXL", art)
    for model in MODELS:

        def vl():
            m = data["vision"][model]
            require(
                m["correct"] is True
                and positive(m["tokensPerSecond"])
                and positive(m["seconds"])
                and m["digest"] == MODELS[model],
                model + " failed. Inspect local Ollama.",
            )

        phase(model, vl)
    phase(
        "ComfyUI",
        lambda: require(
            data["comfyNodes"] is True, "Verify running ComfyUI core nodes."
        ),
    )
    return dict(
        status="HOLD" if actions else "VISUAL_REVIEW_REQUIRED",
        actions=list(dict.fromkeys(actions)),
        migration=False,
    )


def reconcile(data):
    notes = []
    for k in ALERTS:
        values = data.get("alerts", {}).get(k)
        if values is None:
            notes.append(
                k + " visibility unknown. Verify GitHub CLI alert read permission."
            )
        elif values:
            notes.append(
                f"{k} has {len(values)} open IDs. Review on GitHub before closing."
            )
    for role in ROLES:
        p = data.get(role, {}).get("versions", {}).get("packages", {})
        if not p:
            notes.append(role + " inventory unavailable.")
        for key, v in [
            ("filelock", "4.2.4"),
            ("setuptools", "78.1.0"),
            ("torch", "2.11.0"),
        ]:
            if p.get(key, "").split("+")[0] == v:
                notes.append(
                    role
                    + " historical version present. Isolate and rescan "
                    + key
                    + " "
                    + v
                    + "."
                )
        if (
            "torchaudio" in p
            and p["torchaudio"].split("+")[0] != p.get("torch", "").split("+")[0]
        ):
            notes.append(
                role + " audio version differs. Verify matching wheels in a clone."
            )
    return notes


def experiment(data):
    try:
        a = data["art"]
        c, t = a["candidate"], a["tiled"]
        pairs = list(zip(c["images"], t["images"], strict=True))
        if (
            len(pairs) != 4
            or c["checkpoint"] != t["checkpoint"]
            or c["config"] != t["config"]
            or any(x["seed"] != y["seed"] for x, y in pairs)
        ):
            raise ValueError()
        seconds = sum(y["seconds"] for x, y in pairs) / sum(
            x["seconds"] for x, y in pairs
        )
        saved = max(x["reserved"] for x, y in pairs) - max(
            y["reserved"] for x, y in pairs
        )
        metrics = a["compare"]["tiled"]
        review = (
            0 < seconds <= 1.1
            and saved >= 256
            and 0 <= metrics["repeat"] <= 0.005
            and len(metrics["mae"]) == 4
            and all(0 <= x <= 0.08 for x in metrics["mae"])
            and all(
                0.04 < y["spread"] <= 0.51
                and 0 <= y["clipped"] < 0.25
                and 0 < y["reserved"] <= 7168
                for x, y in pairs
            )
        )
        return dict(
            timeRatio=seconds,
            savedMiB=saved,
            decision="inspect seams" if review else "leave tiling off",
        )
    except (KeyError, TypeError, ValueError, ZeroDivisionError, AttributeError):
        return {"decision": "unmeasured"}


def save(data, out):
    data["tiling"] = experiment(data)
    data["assessment"] = evaluate(data)
    data["securityReview"] = reconcile(data)
    tmp = out / "partial"
    tmp.write_text(json.dumps(data, indent=2, allow_nan=False), encoding="utf8")
    tmp.replace(out / "report.json")


def run(args):
    if os.name != "nt" or sys.version_info[:2] != (3, 12) or sys.maxsize < 2**32:
        raise ValueError()
    run = uuid.uuid4().hex
    out = ROOT / run
    out.mkdir(parents=True, exist_ok=False)
    (out / "owner").write_text(run + LOCK)
    print("Results:", out, flush=True)
    data = dict(
        schema=1,
        run=run,
        started=datetime.now(timezone.utc).isoformat(),
        lock=hashtext(LOCKFILE),
        base=BASE,
        sources={p.name: hashtext(p) for p in HERE.glob("*.py")},
        art={},
        vision={},
        installed=False,
    )
    save(data, out)
    try:
        driver = subprocess.check_output(
            ["nvidia-smi.exe", "--query-gpu=driver_version", "--format=csv,noheader"],
            text=True,
            timeout=10,
            stderr=subprocess.DEVNULL,
        ).strip()
        if re.fullmatch(r"[0-9.]{3,16}", driver):
            data["driver"] = driver
    except (OSError, subprocess.SubprocessError):
        pass
    if args.github:
        data["alerts"] = collect_alerts()
    portable = [
        HOME / "ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable",
        HOME / "ComfyUI_windows_portable",
    ]
    roots = [p / "ComfyUI" for p in portable] + [
        HOME / "ComfyUI",
        Path.home() / "ComfyUI",
    ]
    exes = dict(
        primary=discover(
            args.primary, [Path.home() / "Projects/Republic/.venv/Scripts/python.exe"]
        ),
        comfy=discover(
            args.comfy,
            [p / "python_embeded/python.exe" for p in portable]
            + [r / ".venv/Scripts/python.exe" for r in roots],
        ),
    )
    for role, exe in exes.items():
        data[role] = {"versions": worker(exe, "versions", out)}
    save(data, out)
    print("Installing hash-pinned wheels in a fresh private directory...", flush=True)
    try:
        exes["candidate"] = install(out)
    except Exception:
        data["error"] = "install-or-pip-check"
        save(data, out)
        return data
    data["installed"] = True
    data["candidate"] = {"versions": worker(exes["candidate"], "versions", out)}
    data["smoke"] = worker(exes["candidate"], "smoke", out)
    try:
        nodes = local(8188, "/object_info")
        data["comfyNodes"] = all(
            k in nodes
            for k in (
                "CheckpointLoaderSimple",
                "KSampler",
                "CLIPTextEncode",
                "VAEDecode",
                "EmptyLatentImage",
            )
        )
    except Exception:
        data["comfyNodes"] = False
    save(data, out)
    if not ready():
        data["error"] = "busy-or-no-telemetry"
        save(data, out)
        return data
    for role, exe in exes.items():
        for task in ["kernels", "dino"]:
            print(role, task, flush=True)
            row = worker(exe, task, out) if ready() else {"error": "busy"}
            data[role][task] = row
            save(data, out)
            if "error" in row:
                break
    candidates = [
        p
        for root in roots
        for p in checkpoints(root)
        if re.search(r"sd_?xl.*base", p.stem, re.I) and sdxl_candidate(p)
    ]
    cp = discover(args.checkpoint, candidates)
    if (
        cp
        and cp.is_file()
        and cp.suffix.lower() == ".safetensors"
        and sdxl_candidate(cp)
    ):
        try:
            config_files(out)
            for mode in ["primary", "candidate", "tiled"]:
                role = "candidate" if mode == "tiled" else mode
                if "ms" not in data[role]["kernels"]:
                    continue
                print("SDXL", mode, flush=True)
                data["art"][mode] = (
                    worker(exes[role], mode, out, cp) if ready() else {"error": "busy"}
                )
                save(data, out)
            data["art"]["compare"] = worker(exes["candidate"], "compare", out)
        except Exception:
            data["art"]["error"] = "sdxl-setup"
    else:
        data["art"]["error"] = "supply-one-trusted-sdxl-base"
    for name in MODELS:
        print(name, flush=True)
        data["vision"][name] = vision(name, out)
        save(data, out)
    return data


def main():
    parser = argparse.ArgumentParser()
    for k in ("rollback", "analyze", "primary", "comfy", "checkpoint"):
        parser.add_argument("--" + k)
    parser.add_argument("--github", action="store_true")
    a = parser.parse_args()
    if a.rollback:
        rollback(a.rollback)
        print("Candidate quarantined. Production was never switched.")
        return 0
    if a.analyze:
        d = json.loads(Path(a.analyze).read_text(encoding="utf-8-sig"))
    else:
        d = run(a)
    result = evaluate(d)
    print(
        json.dumps(
            dict(assessment=result, securityReview=reconcile(d), tiling=experiment(d)),
            indent=2,
        )
    )
    return 2 if result["status"] == "HOLD" else 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception:
        print(
            "HOLD. Check Python 3.12 x64, report format, available storage and run ID."
        )
        sys.exit(1)
