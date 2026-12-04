"""Generate the portrait library specification: 2 genders x 5 skin groups x 3 age bands x 7 variants = 210 characters.
Deterministic: the same call always yields the same list. Usage: python3 gen_specs.py > specs.json"""
import json, random, sys

SKIN = [  # tone (melanin), race weights (african, asian, european), hair colours by weight
  dict(k=0, tone=.05, race=(0, 0, 1), hc=["blond", "brown", "darkbrown", "auburn", "black", "red"], hw=[3, 4, 3, 2, 1, 1]),
  dict(k=1, tone=.20, race=(0, .15, .85), hc=["brown", "darkbrown", "black", "blond", "auburn"], hw=[4, 4, 2, 1, 1]),
  dict(k=2, tone=.40, race=(.1, .45, .45), hc=["black", "darkbrown", "brown"], hw=[5, 4, 2]),
  dict(k=3, tone=.62, race=(.55, .05, .4), hc=["black", "darkbrown", "brown"], hw=[6, 3, 1]),
  dict(k=4, tone=.85, race=(1, 0, 0), hc=["black", "black", "darkbrown"], hw=[6, 3, 1]),
]
AGES = [dict(k=0, a=.545, gray=(0, .12)), dict(k=1, a=.69, gray=(.2, .55)), dict(k=2, a=.835, gray=(.65, 1.0))]
MSTYLE = ["short", "side", "comb", "crop", "curly", "bald", "short"]
FSTYLE = ["bob", "long", "wavy", "pixie", "long", "curly", "bob"]
MFACE = ["", "stubble", "moustache", "goatee", "short", "full", "", ""]
JACKETS = [(30, 34, 50), (42, 44, 50), (24, 26, 30), (58, 64, 82), (72, 40, 52), (36, 58, 54), (80, 74, 68), (46, 40, 62), (20, 40, 78), (96, 60, 48)]
TIES = [(120, 20, 30), (30, 60, 110), (80, 80, 90), (30, 90, 70), (110, 70, 20), (60, 30, 90)]
SHIRTS = [(238, 240, 244), (210, 225, 240), (245, 240, 232), (232, 214, 220), (222, 232, 226)]
EXPR = ["neutral", "warm", "smile", "stern", "warm", "neutral", "smile"]

def gen():
    out = []
    for g in (0, 1):
        for sk in SKIN:
            for ag in AGES:
                rnd = random.Random(1000 * g + 100 * sk["k"] + 10 * ag["k"] + 7)
                for v in range(7):
                    fem = g == 0
                    style = (FSTYLE if fem else MSTYLE)[v]
                    if sk["k"] >= 3 and style in ("long", "wavy", "pixie", "bob") and rnd.random() < .5: style = "curly" if rnd.random() < .6 else style
                    if sk["k"] <= 1 and style == "curly" and rnd.random() < .6: style = "wavy" if fem else "side"
                    gl = rnd.random() < (.18 if ag["k"] == 0 else .3 if ag["k"] == 1 else .42)
                    sp = dict(id="p%d%d%d%d" % (g, sk["k"], ag["k"], v), g=.07 if fem else .93, age=ag["a"] + rnd.uniform(-.025, .03), race=list(sk["race"]),
                              tone=sk["tone"] + rnd.uniform(-.05, .05), seed=rnd.randint(1, 10 ** 6), expr=EXPR[(v + ag["k"]) % 7], exs=rnd.uniform(.75, 1.0),
                              hair=style, hair_color=rnd.choices(sk["hc"], sk["hw"])[0], gray=round(rnd.uniform(*ag["gray"]), 2) if style != "bald" or True else 0,
                              jacket=list(rnd.choice(JACKETS)), shirt=list(rnd.choice(SHIRTS)), mus=rnd.uniform(.35, .6), wt=rnd.uniform(.35, .62),
                              brow=rnd.uniform(.85, 1.2), part=rnd.choice([-1.0, 1.0]), red=rnd.uniform(.2, .8), flush=rnd.uniform(.2, .6),
                              iris=rnd.choice([(.18, .10, .05), (.12, .07, .04), (.20, .13, .06), (.12, .22, .38), (.12, .26, .22), (.30, .22, .12), (.20, .28, .42)] if sk["k"] <= 1 else [(.12, .07, .04), (.18, .10, .05), (.20, .13, .06)]))
                    if not fem:
                        sp["tie"] = list(rnd.choice(TIES)) if rnd.random() < .75 else None
                        sp["facial"] = MFACE[(v + ag["k"] + sk["k"]) % len(MFACE)] or None
                        if ag["k"] == 2 and sp["facial"] and rnd.random() < .6: sp["gray"] = max(sp["gray"], .8)
                    else:
                        sp["tie"] = None
                    if gl: sp["glasses"] = rnd.choice(["round", "rect", "rect", "half"])
                    # face shape modifiers: a few random but moderate tweaks so faces differ beyond skin and age
                    mods = []
                    for grp, nm in [("nose", "nose-scale-horiz"), ("nose", "nose-scale-vert"), ("nose", "nose-point-width"), ("chin", "chin-height"), ("chin", "chin-prominent"), ("cheek", "l-cheek-bones"),
                                    ("forehead", "forehead-scale-vert"), ("head", "head-oval"), ("head", "head-round"), ("head", "head-square"), ("mouth", "mouth-scale-horiz"), ("eyes", "l-eye-scale")]:
                        if rnd.random() < .45: mods.append([grp, nm, round(rnd.uniform(-.55, .55), 2)])
                    sp["mods"] = mods
                    out.append(sp)
    return out

if __name__ == "__main__":
    json.dump(gen(), sys.stdout, indent=0)
