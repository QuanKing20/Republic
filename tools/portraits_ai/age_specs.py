"""Makes the ageing jobs for gen.py. For every curated base portrait it asks for the two other age bands (about 34, 52 and 69) by image-to-image from the base,
so the face stays recognizable while hair greys and skin ages.
Usage: python3 age_specs.py <bases.json> <out_specs.json>   bases.json: [{"id","png","spec":{...}}] (see build_lib.py)"""
import json, re, sys
AGE = {0: "34 year old", 1: "52 year old", 2: "69 year old"}
STRENGTH = {0: .55, 1: .50, 2: .58}
HAIR = {"black": "dark black hair", "brown": "brown hair", "red": "auburn hair", "blond": "light brown hair", "grey": "dark brown hair"}
def retarget(prompt, tags, to):
    p = re.sub(r"\d\d year old", AGE[to], prompt)
    m = re.search(r"with (.+?)(?=, wearing|, with a short)", p)
    hair = m.group(1) if m else ""
    bun = "bun" in hair; curls = "curl" in hair; bob = "bob" in hair; long_ = "long" in hair or "shoulder" in hair
    shape = "in a bun" if bun else "in short natural curls" if curls else "in a bob" if bob else "long" if long_ else "short"
    base = HAIR.get(tags["hc"] if tags["hc"] != "grey" else "brown", "brown hair")
    if to == 0: new = base
    elif to == 1: new = "grey-streaked " + base
    else: new = "white hair"
    new = (new + " " + shape) if shape.startswith("in ") else (shape + " " + new if shape in ("long", "short") else new)
    if m: p = p.replace("with " + hair, "with " + new, 1)
    p = p.replace("short trimmed beard", {0: "short trimmed beard", 1: "short trimmed grey-flecked beard", 2: "short trimmed white beard"}[to])
    extra = {0: "youthful smooth skin", 1: "faint lines around the eyes", 2: "deep wrinkles, aged skin"}[to]
    return p.replace(", neutral calm expression", ", " + extra + ", neutral calm expression")
if __name__ == "__main__":
    bases = json.load(open(sys.argv[1])); out = []
    for b in bases:
        t = b["spec"]["tags"]
        for to in (0, 1, 2):
            if to == t["band"]: continue
            out.append({"id": f"{b['id']}_{'abc'[to]}", "init": b["png"], "strength": STRENGTH[to], "prompt": retarget(b["spec"]["prompt"], t, to),
                        "neg": b["spec"]["neg"], "seed": b["spec"]["seed"] + 7000 + to})
    json.dump(out, open(sys.argv[2], "w"), indent=1); print(len(out), "ageing jobs")
