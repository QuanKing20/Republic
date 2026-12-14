"""Offline positive control and fail-closed mutations. No GPU or network required."""

import json, sys, tempfile, unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))
import qualify as q


def fixture():
    data = dict(
        schema=1,
        lock=q.LOCK,
        base=q.BASE,
        installed=True,
        smoke=dict(complete=True),
        comfyNodes=True,
        vision={
            m: dict(digest=q.MODELS[m], correct=True, seconds=2, tokensPerSecond=12)
            for m in q.MODELS
        },
        art=dict(compare={}),
    )
    for role in q.ROLES:
        data[role] = dict(
            versions=dict(
                python="3.12.10",
                packages=dict(
                    torch="2.13.0+cu130",
                    torchvision="0.28.0+cu130",
                    transformers="5.27.1",
                    diffusers="0.43.0",
                    filelock="4.5.3",
                ),
            ),
            kernels=dict(
                device="5070-laptop",
                capability="12.0",
                total=8000,
                cuda="13.0",
                ms={"torch." + n: 1 for n in ("float32", "float16", "bfloat16")},
            ),
            dino=dict(
                weights=q.WEIGHTS,
                fixtures=q.FIXTURES,
                stable=True,
                times=[2, 2, 2],
                reserved=224,
                holdout=dict(
                    tp=96, fn=0, fp=4, tn=27, abstainNegative=65, abstainPositive=0
                ),
            ),
        )
    for role in ("primary", "candidate", "tiled"):
        data["art"][role] = dict(
            checkpoint="1" * 64,
            config="6d7b93508390ab91ac5bfbe4aeb4dc2d83f7bb1b05fb069d714b5b0c75f70d44",
            images=[
                dict(
                    sha="2" * 64,
                    spread=0.2,
                    clipped=0.05,
                    allocated=4000,
                    reserved=5100,
                    seconds=10,
                    seed=x,
                )
                for x in (781201, 781203, 781201, 781202)
            ],
        )
        data["art"]["compare"][role] = dict(mae=[0] * 4, repeat=0)
    data["art"]["compare"]["tiled_vs_candidate"] = dict(mae=[0] * 4, repeat=0)
    return data


class Controls(unittest.TestCase):
    def test_pass_requires_review(self):
        d = fixture()
        self.assertEqual(
            q.evaluate(d),
            dict(status="VISUAL_REVIEW_REQUIRED", actions=[], review=[], migration=False),
        )
        self.assertEqual(q.experiment(d)["decision"], "leave tiling off")
        for img in d["art"]["tiled"]["images"]:
            img["reserved"] = 4500
        self.assertEqual(q.experiment(d)["decision"], "inspect seams")
        self.assertEqual(q.evaluate({})["status"], "HOLD")

    def test_mutations(self):
        for key, value in [
            ("base", ""),
            ("lock", ""),
            ("installed", False),
            ("smoke.complete", False),
            ("candidate.versions.python", "3.15"),
            ("candidate.kernels.ms", {}),
            ("primary.kernels.total", 4096),
            ("candidate.kernels.cuda", "12.1"),
            ("comfy.dino", {}),
            ("primary.dino.fixtures", ""),
            ("candidate.dino.weights", ""),
            ("candidate.dino.stable", False),
            ("candidate.dino.times", [3, 3, 3]),
            ("primary.dino.times", [1, float("nan"), 2]),
            ("candidate.dino.holdout.fp", 5),
            ("candidate.dino.holdout.abstainNegative", 0),
            ("candidate.dino.holdout.tp", 95),
            ("candidate.dino.reserved", 8192),
            ("art.primary.checkpoint", "0" * 64),
            ("art.candidate.images", []),
            ("art.compare.candidate.repeat", 0.09),
            ("art.compare.tiled_vs_candidate.mae", [0.12] * 4),
            ("vision", {}),
            ("comfyNodes", False),
        ]:
            d = fixture()
            item = d
            *path, name = key.split(".")
            for k in path:
                item = item[k]
            item[name] = value
            d["assessment"] = {"status": "PASS"}
            with self.subTest(key=key):
                self.assertEqual(q.evaluate(d)["status"], "HOLD")
        for k, v in dict(
            seconds=13, clipped=0.9, spread=0.01, reserved=7500, allocated=0, seed=0
        ).items():
            d = fixture()
            d["art"]["candidate"]["images"][0][k] = v
            with self.subTest(key=k):
                self.assertEqual(q.evaluate(d)["status"], "HOLD")

    def test_cross_runtime_drift_is_reviewed_not_failed(self):
        # Different CUDA builds change the sampling trajectory. The pairs still need human review,
        # but pixel difference alone is not a qualification failure.
        d = fixture()
        d["art"]["compare"]["candidate"]["mae"] = [0.2] * 4
        r = q.evaluate(d)
        self.assertEqual(r["status"], "VISUAL_REVIEW_REQUIRED")
        self.assertEqual(r["actions"], [])
        self.assertEqual(len(r["review"]), 1)
        self.assertIn("candidate", r["review"][0])
        d["art"]["compare"]["candidate"]["repeat"] = 0.2
        self.assertEqual(q.evaluate(d)["status"], "HOLD")

    def test_lock(self):
        self.assertEqual(q.hashtext(q.LOCKFILE), q.LOCK)
        self.assertEqual(len(json.loads((q.HERE / "sdxl-config.json").read_text())), 14)

    def test_rollback(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(q, "ROOT", Path(tmp)):
            run = "b" * 32
            p = Path(tmp) / run
            (p / "candidate").mkdir(parents=True)
            for invalid in ("../", run, "A" * 32):
                with self.assertRaises((ValueError, OSError)):
                    q.rollback(invalid)
            (p / "owner").write_text(run + q.LOCK)
            q.rollback(run)
            self.assertTrue((p / "disabled").is_dir())

    def test_missing_auth(self):
        with patch.object(q.shutil, "which", return_value=None):
            self.assertEqual(q.collect_alerts(), dict.fromkeys(q.ALERTS))
        with (
            patch.object(q.shutil, "which", return_value="gh"),
            patch.object(q.subprocess, "run") as r,
        ):
            r.return_value.stdout = b"private output"
            self.assertEqual(q.collect_alerts(), dict.fromkeys(q.ALERTS))
            r.return_value.stdout = b"17\n18\n"
            self.assertEqual(q.collect_alerts()["dependabot"], [17, 18])
            self.assertNotIn("private", json.dumps(q.collect_alerts()))

    def test_changed_vision_model(self):
        name = next(iter(q.MODELS))
        d = fixture()
        d["vision"][name]["digest"] = "b" * 64
        self.assertEqual(q.evaluate(d)["status"], "HOLD")
        with patch.object(
            q, "local", return_value={"models": [dict(name=name, digest="b" * 64)]}
        ) as api:
            self.assertIn("error", q.vision(name, Path(".")))
            self.assertEqual(api.call_count, 1)

    def test_wrong_checkpoint(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "x.safetensors"
            from qualify_art import sdxl_candidate

            for payload in [b"", b"x" * 8192, (2).to_bytes(8, "little") + b"{}"]:
                p.write_bytes(payload)
                self.assertFalse(sdxl_candidate(p))

    def test_worker(self):
        with tempfile.TemporaryDirectory() as tmp:
            r = q.worker(Path(sys.executable), "versions", Path(tmp))
            self.assertIn("python", r)
            self.assertNotIn(tmp, json.dumps(r))
            self.assertEqual(
                q.worker(None, "dino", Path(tmp)), {"error": "missing-python"}
            )

    def test_resume_plan(self):
        d = fixture()
        self.assertEqual(q.pending(d), [])
        self.assertEqual(q.completed(d), (15, 15))
        d["candidate"]["dino"] = {"error": "timeout", "seconds": 900}
        self.assertEqual(q.pending(d), ["candidate:dino"])
        self.assertEqual(q.completed(d), (14, 15))
        d["art"].pop("tiled")
        d["art"].pop("compare")
        self.assertEqual(set(d["art"]), {"primary", "candidate"})
        self.assertEqual(q.pending(d, {"art:tiled"}), ["art:tiled"])
        self.assertEqual(q.pending(d, {"vision:qwen3-vl:4b-instruct"}), [])

    def test_partial_and_failed_stages_are_not_reused(self):
        d = fixture()
        d["art"]["primary"]["images"] = d["art"]["primary"]["images"][:3]
        d["primary"]["kernels"] = {"error": "busy"}
        d["vision"] = {}
        self.assertEqual(
            q.pending(d),
            [
                "primary:kernels",
                "art:primary",
                "vision:qwen3-vl:4b-instruct",
                "vision:qwen3-vl:8b-instruct",
            ],
        )

    def test_worker_timeout_keeps_its_log(self):
        with tempfile.TemporaryDirectory() as tmp:
            r = q.worker(Path(sys.executable), "versions", Path(tmp), timeout=0)
            self.assertEqual(r["error"], "timeout")
            self.assertTrue((Path(tmp) / "stages" / "versions.log").is_file())

    def test_streaming_loader_guard(self):
        # Without low_cpu_mem_usage the 6.9 GB checkpoint plus copies exhausts 16 GB of RAM and the
        # first denoising step stalls until the stage timeout (run 8948: three 30-minute timeouts).
        src = (q.HERE / "qualify_art.py").read_text(encoding="utf-8")
        self.assertIn("low_cpu_mem_usage=True", src)

    def test_idle(self):
        with patch.object(
            q, "local", return_value={"queue_pending": [1], "queue_running": []}
        ):
            self.assertFalse(q.idle())
        with (
            patch.object(q, "local", return_value=None),
            patch.object(q.subprocess, "check_output", return_value="6000, 0, 85"),
        ):
            self.assertFalse(q.idle())


if __name__ == "__main__":
    unittest.main()
