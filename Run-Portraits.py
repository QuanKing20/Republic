"""User-invoked launcher for Republic's private GPU tooling branch."""
import argparse, base64, hashlib, json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FACTORY = ROOT / "Republic-Portrait-Factory.py"
API = "repos/QuanKing20/Republic/contents/Republic-Portrait-Factory.py"
BRANCH = "art-tools/local-gpu"

def gh(*args, payload=None):
    result = subprocess.run(["gh", "api", *args], input=payload,
                            text=True, encoding="utf-8", capture_output=True)
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or "GitHub request failed")
    return json.loads(result.stdout)

def validate(data):
    compile(data, str(FACTORY), "exec")
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()

def fetch_factory():
    info = gh(API + "?ref=art-tools%2Flocal-gpu")
    if info.get("encoding") != "base64":
        raise RuntimeError("Unexpected GitHub file encoding")
    data = base64.b64decode(info["content"])
    if validate(data) != info["sha"]:
        raise RuntimeError("Factory content hash mismatch")
    return data, info["sha"]

def setup():
    if not FACTORY.is_file():
        raise RuntimeError("Save the original Republic-Portrait-Factory.py beside this launcher first.")
    data = FACTORY.read_bytes()
    sha = validate(data)
    try:
        remote, remote_sha = fetch_factory()
    except RuntimeError as exc:
        if "404" not in str(exc):
            raise
        payload = json.dumps({"branch": BRANCH, "message": "Seed verified local portrait factory",
                              "content": base64.b64encode(data).decode("ascii")})
        gh("--method", "PUT", API, "--input", "-", payload=payload)
        remote, remote_sha = fetch_factory()
    if remote_sha != sha:
        raise RuntimeError("A different factory already exists on GitHub. Setup will not overwrite it. Run without --setup to retrieve it.")
    print("SETUP COMPLETE: factory version", sha[:12], flush=True)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--setup", action="store_true")
    args, rest = parser.parse_known_args()
    if args.setup:
        setup()
        return
    data, sha = fetch_factory()
    if not FACTORY.is_file() or FACTORY.read_bytes() != data:
        if FACTORY.is_file():
            backup = FACTORY.with_name("Republic-Portrait-Factory.previous.py")
            backup.write_bytes(FACTORY.read_bytes())
        temp = FACTORY.with_suffix(".download")
        temp.write_bytes(data)
        temp.replace(FACTORY)
        print("Updated factory from GitHub.", flush=True)
    print("Factory version:", sha[:12], flush=True)
    raise SystemExit(subprocess.call([sys.executable, str(FACTORY), "--offline", *rest], cwd=ROOT))

if __name__ == "__main__":
    try:
        main()
    except (OSError, RuntimeError, ValueError, SyntaxError) as exc:
        print("Portrait launcher stopped:", exc, file=sys.stderr)
        raise SystemExit(1)
