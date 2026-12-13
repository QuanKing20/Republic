"""Match sanitized inventories to local OSV bulk archives. No network or installation."""
import argparse
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re
import zipfile
from packaging.version import Version, InvalidVersion


def name(s):
    return re.sub(r"[-_.]+", "-", s.lower())


def status(item, version, ecosystem):
    # CUDA local tags are not separate upstream releases. The npm inventory
    # has stable x.y.z versions. Flag prerelease boundaries for manual review.
    v = version.split("+")[0]
    if v in item.get("versions", []):
        return "listed"
    uncertain = not (item.get("ranges") or item.get("versions"))
    for r in item.get("ranges", []):
        if r["type"] not in ("ECOSYSTEM", "SEMVER"):
            uncertain |= not bool(item.get("versions"))
            continue
        events = r["events"]
        # Some PyTorch PYSEC upper bounds use -NA or -cu124. Only
        # discard when strictly beyond *every* such inclusive upper bound.
        ends = [ev["last_affected"] for ev in events if "last_affected" in ev]
        if (ecosystem == "PyPI" and name(item["package"]["name"]) == "torch"
                and events[:1] == [{"introduced": "0"}] and len(ends) == len(events)-1
                and ends and all(re.fullmatch(r"\d+\.\d+\.\d+-(NA|cu\d+)", e) for e in ends)):
            if Version(v) > max(Version(e.split("-")[0]) for e in ends):
                continue
            uncertain = True
            continue
        inside = False
        try:
            for event in r["events"]:
                key, val = next(iter(event.items()))
                if ecosystem == "npm" and any("-" in t for t in (v, val)):
                    raise ValueError("review npm prereleases")
                if key == "introduced":
                    inside |= val == "0" or Version(v) >= Version(val)
                elif key in ("fixed", "limit"):
                    if val != "*" and Version(v) >= Version(val):
                        inside = False
                elif key == "last_affected":
                    if Version(v) > Version(val):
                        inside = False
                else:
                    uncertain = True
            if inside:
                return "range"
        except (InvalidVersion, ValueError):
            uncertain = True
    return "review" if uncertain else None


def scan(path, ecosystem, inventory):
    targets = defaultdict(set)
    for env, pkgs in inventory.items():
        for pkg, version in pkgs:
            targets[name(pkg)].add((env, version))
    findings = defaultdict(list)
    with zipfile.ZipFile(path) as archive:
        for member in archive.infolist():
            record = json.loads(archive.read(member))
            if record.get("withdrawn"):
                continue
            for item in record.get("affected", []):
                p = item.get("package", {})
                if p.get("ecosystem") != ecosystem:
                    continue
                pkg = name(p["name"])
                for env, version in targets.get(pkg, []):
                    match = status(item, version, ecosystem)
                    if match:
                        findings[env].append(dict(package=pkg, version=version, match=match,
                            advisory=record["id"], aliases=record.get("aliases", [])))
    return dict(archive=sha256(path.read_bytes()).hexdigest(), counts={k:len(v) for k,v in inventory.items()},
                findings=dict(findings))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ("inventory", "pypi", "npm"):
        parser.add_argument(key, type=Path)
    args = parser.parse_args()
    report = json.loads(args.inventory.read_text(encoding="utf-8-sig"))
    if report["schema"] != 1:
        raise ValueError("unknown inventory format")
    output = {"observedAt":report["observedAt"]}
    for eco, key, path in [("PyPI","pythonEnvs",args.pypi), ("npm","nodeEnvs",args.npm)]:
        inventory = {e["label"]:[(p["name"], p["version"]) for p in e["packages"]]
                     for e in report[key]}
        if eco == "PyPI":
            pins = []
            for line in Path(__file__).with_name("requirements-gpu.txt").read_text().splitlines():
                if not line or line.startswith(("#","--")):
                    continue
                if " @ " in line:
                    pkg, url = line.split(" @ ")
                    pins.append((pkg, url.split("/")[-1].split("-")[1].split("%")[0]))
                else:
                    pins.append(line.split()[0].split("=="))
            inventory["proposed-windows"] = pins
            inventory["preview-direct"] = [("torch","2.13.0"),("torchvision","0.28.0"),
                ("transformers","5.27.1"),("Pillow","13.0.0"),("CairoSVG","2.9.1"),("numpy","2.2.6")]
        output[eco] = scan(path, eco, inventory)
    print(json.dumps(output, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
