"""Shared helpers for the portrait acceptance system (free, local tools only: Pillow, numpy, OpenCV, optional mediapipe)."""
import hashlib, json, os, re
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
# PORTRAIT_QC_ROOT points the checker at another checkout's desktop-preview (e.g. a candidate worktree).
_BASE = os.environ.get("PORTRAIT_QC_ROOT") or os.path.join(ROOT, "desktop-preview")
RUNTIME = os.path.join(_BASE, "assets", "portraits")
PFACE = os.path.join(_BASE, "src", "pface.js")
BANDS = ["18-24", "25-34", "35-44", "45-54", "55-64", "65-74", "75+"]


def sha256(path):
    with open(path, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()


def chronology_map(pface=PFACE):
    """Parse the age-stage order per identity straight from pface.js, so the checker can never drift from the game."""
    src = open(pface, encoding="utf-8").read()
    out = {}
    for order, names in re.findall(r'\["([a-g]{7})",\s*"([^"]+)"\]', src):
        for n in names.split():
            out[n] = order
    return out


def stage_order(ident, chron, n=7):
    return chron.get(ident) or ("abcdefg" if n == 7 else "fabgcde" if n == 5 else "deafbcg")


def load(path):
    im = Image.open(path)
    im.load()
    return im.convert("RGB")


def band_files(ident, chron, directory):
    """Return [(band_label, letter, path)] in true age order for an identity inside a directory."""
    order = stage_order(ident, chron)
    return [(BANDS[i], l, os.path.join(directory, f"{ident}{l}.webp")) for i, l in enumerate(order)]
