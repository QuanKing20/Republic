"""Benign process contention and restart control, confined to a fresh temporary directory."""

import json
import subprocess
import sys
import tempfile
from pathlib import Path

import filelock
from huggingface_hub.utils import WeakFileLock

if len(sys.argv) == 2:
    with WeakFileLock(Path(sys.argv[1]), timeout=5):
        print("locked", flush=True)
        sys.stdin.readline()
else:
    with tempfile.TemporaryDirectory() as temp:
        lock = Path(temp) / "test.lock"
        for stop in ["normal", "terminated"]:
            with subprocess.Popen(
                [sys.executable, "-I", "-B", __file__, str(lock)],
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                text=True,
            ) as proc:
                try:
                    assert proc.stdout.readline().strip() == "locked"
                    try:
                        with WeakFileLock(lock, timeout=0.25):
                            raise RuntimeError("overlap")
                    except filelock.Timeout:
                        pass
                    if stop == "normal":
                        proc.stdin.write("\n")
                        proc.stdin.flush()
                    else:
                        proc.terminate()
                    proc.wait(timeout=5)
                finally:
                    if proc.poll() is None:
                        proc.kill()
            with WeakFileLock(lock, timeout=2):
                pass
        print(
            json.dumps(
                {
                    "filelock": filelock.__version__,
                    "contention": "blocked",
                    "normal": "reacquired",
                    "terminated": "reacquired",
                }
            )
        )
