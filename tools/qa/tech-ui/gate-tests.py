"""Negative and positive controls for gate.py. Usage: python3 gate-tests.py RECEIPT.json OUT.json"""
import json, sys, copy, pathlib, shutil, tempfile
sys.path.insert(0, str(pathlib.Path(__file__).parent)); import gate
from PIL import Image
rp = pathlib.Path(sys.argv[1]); base = rp.parent; rec = json.loads(rp.read_text())
def mut(fn, expect, setup=None):
    r = copy.deepcopy(rec); b = base
    if setup: td = pathlib.Path(tempfile.mkdtemp()); shutil.copytree(base / "shots", td / "shots"); b = td; setup(r, td)
    fn(r); e = gate.check(r, b); return {"expect": expect, "errors": len(e), "ok": (not e) if expect is None else any(expect in x for x in e)}
def blank(r, td): c = r["cases"][0]; Image.new("RGB", (c["w"], 800), (16, 21, 28)).save(td / c["shot"])
def rm(r, td): (td / r["cases"][1]["shot"]).unlink()
T = {
 "positive control (real receipt)": mut(lambda r: None, None),
 "empty receipt": mut(lambda r: r.update(cases=[], required={}), "no cases"),
 "zero rows": mut(lambda r: r.update(cases=[]), "no cases"),
 "dropped case": mut(lambda r: r["cases"].pop(5), "missing 1 cases"),
 "duplicate case": mut(lambda r: r["cases"].append(copy.deepcopy(r["cases"][0])), "duplicate case"),
 "screenshot deleted": mut(lambda r: None, "screenshot missing", rm),
 "screenshot blank": mut(lambda r: None, "near-blank", blank),
 "component dropped": mut(lambda r: r["cases"][3]["comps"].remove("roster"), "components missing"),
 "no text measured": mut(lambda r: r["cases"][2].update(textNodes=0), "too little text"),
 "contrast pairs unmeasured": mut(lambda r: r["cases"][2].update(pairCount=0), "contrast pairs"),
 "failure field dropped": mut(lambda r: r["cases"][4].pop("tiny"), "field tiny absent"),
 "portrait gap hidden in failure demo": mut(lambda r: [c.update(portraitMissing=0) for c in r["cases"] if c["state"] == "failure"], "control not detected"),
 "portrait gap in normal state": mut(lambda r: r["cases"][0].update(portraitMissing=1), "outside the failure demo"),
 "recorded failure": mut(lambda r: r["cases"][1].update(failures=["tiny"]), "['tiny']"),
 "keyboard block missing": mut(lambda r: r.pop("keyboard"), "keyboard."),
 "keyboard trap": mut(lambda r: r["keyboard"].update(noTrap=False), "keyboard.noTrap"),
 "page error": mut(lambda r: r.update(errors=["x"]), "page errors"),
 "negative control flag false": mut(lambda r: r.update(negativeControlDetected=False), "negative control"),
}
res = {"controls": T, "pass": all(v["ok"] for v in T.values())}
pathlib.Path(sys.argv[2]).write_text(json.dumps(res, indent=1)); print(json.dumps({k: v["ok"] for k, v in T.items()}, indent=1)); sys.exit(0 if res["pass"] else 1)
