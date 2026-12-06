"""Read-only function and image integrity ledger. No game code execution or image publication."""
import ast
import hashlib
import io
import json
import subprocess
import pathlib
import re
import warnings
from PIL import Image, ImageOps, ImageStat, ImageDraw
ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "qa-report" / "exhaustive-audit"
OUT.mkdir(parents=True, exist_ok=True)
def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)
def dump(name, value):
    (OUT / name).write_text(json.dumps(value, indent=2, ensure_ascii=True), encoding="utf-8")
def digest(b):
    return hashlib.sha256(b).hexdigest()
def blob(oid):
    if not re.fullmatch(r"[0-9a-f]{40,64}", oid):
        raise ValueError("Invalid Git object")
    return git("cat-file", "blob", oid)
sources = json.loads((OUT / "python-source-blobs.json").read_text())
functions, parse_errors = [], []
for rec in sources:
    try:
        data = blob(rec["oid"])
        tree = ast.parse(data)
        rows = []
        for n in ast.walk(tree):
            if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.Lambda)):
                source = ast.get_source_segment(data.decode("utf-8-sig"), n)
                rows.append(dict(name=getattr(n, "name", "(lambda)"), line=n.lineno,
                    endLine=n.end_lineno, sha256=digest((source or ast.dump(n)).encode()),
                    parameters=len(n.args.args)+len(n.args.posonlyargs)+len(n.args.kwonlyargs),
                    asyncFunction=isinstance(n, ast.AsyncFunctionDef), semanticReview="unreviewed"))
        functions.append(dict(**rec, functions=rows))
    except Exception as exc:
        parse_errors.append(dict(**rec, reason=type(exc).__name__))
dump("python-functions.json", dict(blobs=functions, failures=parse_errors))
branches = json.loads((OUT / "branches.json").read_text())["branches"]
# Include unique image blobs at every fetched branch tip; include historical image paths
# under assets/ and qa/ in all reachable commits. Git history is never rewritten.
exts = {".png", ".webp", ".jpg", ".jpeg", ".gif", ".bmp", ".tiff", ".tif", ".ico", ".avif", ".svg"}
images = {}
def add(oid, p, where):
    if pathlib.PurePosixPath(p).suffix.lower() not in exts:
        return
    row = images.setdefault(oid, dict(oid=oid, paths=set(), tipRefs=set(), historical=False))
    row["paths"].add(p)
    if where == "history":
        row["historical"] = True
    else:
        row["tipRefs"].add(where)
for b in branches:
    for line in git("ls-tree", "-r", "-z", b["sha"]).split(b"\0"):
        if not line:
            continue
        meta, p = line.split(b"\t", 1)
        _, kind, oid = meta.decode().split()
        if kind == "blob":
            add(oid, p.decode("utf-8", "replace"), b["ref"])
for line in git("rev-list", "--objects", "--all", "--", "assets", "qa").decode("utf-8", "replace").splitlines():
    oid, sep, p = line.partition(" ")
    if sep:
        add(oid, p, "history")
# Decode each unique blob once; bound memory for malformed or unusually large inputs.
# SVG parsing is structural only and does not evaluate scripts or external links.
import xml.etree.ElementTree as ET
results = []
sheet_dir = OUT / "contact-sheets"
sheet_dir.mkdir(exist_ok=True)
sheet = None
sheet_number = 0
cells = 0
def save_sheet():
    if sheet is not None:
        sheet.save(sheet_dir / f"sheet-{sheet_number:03d}.jpg", quality=88, optimize=True)
for i, row in enumerate(images.values(), 1):
    rec = dict(oid=row["oid"], paths=sorted(row["paths"]), tipRefs=sorted(row["tipRefs"]), historical=row["historical"])
    try:
        size = int(git("cat-file", "-s", row["oid"]))
        rec["bytes"] = size
        if size > 64 * 1024 * 1024:
            rec["integrity"] = "manual-size-review"
        else:
            data = blob(row["oid"])
            rec["sha256"] = digest(data)
            if all(p.lower().endswith(".svg") for p in rec["paths"]):
                node = ET.fromstring(data)
                if node.tag.split("}")[-1] != "svg":
                    raise ValueError("Not an SVG root")
                rec.update(integrity="svg-xml-valid", format="SVG")
            else:
                with warnings.catch_warnings():
                    warnings.simplefilter("error", Image.DecompressionBombWarning)
                    with Image.open(io.BytesIO(data)) as im:
                        rec.update(format=im.format, width=im.width, height=im.height, frames=getattr(im, "n_frames", 1))
                        im.verify()
                    with Image.open(io.BytesIO(data)) as im:
                        for frame in range(im.n_frames if hasattr(im, "n_frames") else 1):
                            im.seek(frame)
                            im.load()
                rec["integrity"] = "decoded"
                with Image.open(io.BytesIO(data)) as im:
                    im.seek(0)
                    thumb = im.convert("RGB")
                    thumb.thumbnail((180, 135))
                    gray = ImageOps.grayscale(thumb)
                    stats = ImageStat.Stat(gray)
                    tiny = gray.resize((9, 8))
                    pix = list(tiny.getdata())
                    bits = sum((pix[y*9+x] > pix[y*9+x+1]) << (y*8+x) for y in range(8) for x in range(8))
                    rec.update(luminanceMean=round(stats.mean[0], 2), luminanceStddev=round(stats.stddev[0], 2), differenceHash=f"{bits:016x}")
                    if cells % 48 == 0:
                        save_sheet()
                        sheet_number += 1
                        sheet = Image.new("RGB", (1536, 1008), "#14212c")
                    col, rr = cells % 48 % 8, cells % 48 // 8
                    x, y = col*192, rr*168
                    sheet.paste(thumb, (x+(192-thumb.width)//2, y+(138-thumb.height)//2))
                    draw = ImageDraw.Draw(sheet)
                    draw.text((x+6, y+139), f"{i:04d} {row['oid'][:10]}", fill="#ffffff")
                    rec.update(reviewSheet=f"contact-sheets/sheet-{sheet_number:03d}.jpg", reviewCell=cells%48+1)
                    cells += 1
    except Exception as exc:
        rec.update(integrity="failed", reason=type(exc).__name__)
    rec["artisticReview"] = "unreviewed"
    rec["licenseReview"] = "unreviewed"
    results.append(rec)
    if i % 250 == 0:
        print("Image objects examined:", i, flush=True)
save_sheet()
dump("asset-ledger.json", dict(images=results, scope="all fetched branch-tip image blobs plus historical assets/ and qa/ image paths"))
summary = dict(pythonBlobs=len(functions), pythonFunctions=sum(len(x["functions"]) for x in functions),
    pythonParseFailures=len(parse_errors), uniqueImageBlobs=len(results), imageDecoded=sum(x["integrity"]=="decoded" for x in results),
    svgValid=sum(x["integrity"]=="svg-xml-valid" for x in results),
    imageFailures=sum(x["integrity"]=="failed" for x in results),
    imageManualReview=sum(x["integrity"]=="manual-size-review" for x in results),
    contactSheets=sheet_number, artisticReviewCompleted=0, licenseReviewCompleted=0)
dump("asset-function-summary.json", summary)
print(json.dumps(summary), flush=True)
if parse_errors or any(x["integrity"] in ("failed","manual-size-review") for x in results):
    raise SystemExit(1)
