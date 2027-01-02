#!/usr/bin/env python3
"""Builds desktop-preview/src/names.js from public name counts (docs/research/names.md).

  python3 -I tools/names/build.py <folder with the downloads> > desktop-preview/src/names.js

The folder holds: Names_2010Census.csv (Census surnames), baby.csv (Social Security first names by year),
first_names_race.csv (first names by group), states.csv (Census state population), cur.json / hist.json / ex.json
(members of Congress and Presidents, only used to keep their full names out of the game)."""
import csv, json, os, sys, collections
D = sys.argv[1].rstrip("/") + "/"
G = "WBHA"                       # White, Black, Hispanic, Asian or Pacific Islander: the Census surname file's four largest groups
KEEP = {"W": 2200, "B": 900, "H": 800, "A": 400}
FIRST = {"W": 170, "B": 110, "H": 110, "A": 90}
# Words that read as something else in a political story, and surnames so tied to one recent national figure that they distract.
DROP = set("house senate bill justice judge law speaker governor major senator congress court campaign party state union dick hooker butts cocks gay coon crapper outlaw hitler trump biden obama clinton reagan nixon pence cheney harris-walz vance kennedy stjohn stclair stpierre pierrelouis laws main will power".split())
OLD_F = set("Dana Robin Elena Priya Grace Hannah Nora Carmen Ingrid Maya Rosa Tamika Leah Imani Celeste Ada Noor Wendy Lila Joan Beth Yasmin Opal Thea Marisol Frances".split())
OLD_M = set("Marcus Tomas Omar Luis Jerome Walter Felix Dwight Harold Gus Victor Ray Boris Calvin Silas Andre Mateo Kofi Raul Cliff Hugo Stan Dev".split())
NEUTRAL = set("Alex Jordan Casey Morgan Riley Taylor Chris Sam Pat Lee Jamie Avery Quinn Devon".split())
SHORT = {"Michael": "Mike", "Thomas": "Tom", "James": "Jim", "Robert": "Rob", "William": "Will", "Daniel": "Dan", "David": "Dave", "Steven": "Steve", "Joseph": "Joe", "Timothy": "Tim", "Kenneth": "Ken",
         "Richard": "Rick", "Gregory": "Greg", "Jeffrey": "Jeff", "Ronald": "Ron", "Donald": "Don", "Matthew": "Matt", "Anthony": "Tony", "Edward": "Ed", "Douglas": "Doug", "Susan": "Sue", "Deborah": "Debbie", "Katherine": "Kate", "Elizabeth": "Liz", "Margaret": "Maggie", "Jennifer": "Jenny", "Cynthia": "Cindy", "Kimberly": "Kim"}
SHARE = .3                       # part of a name's bearers who go by the short form (our choice)

def sur():
    out = {g: [] for g in G}
    col = {"W": "pctwhite", "B": "pctblack", "H": "pcthispanic", "A": "pctapi"}
    for r in csv.DictReader(open(D + "Names_2010Census.csv")):
        n = r["name"]
        if n == "ALL OTHER NAMES" or not n.isalpha() or len(n) < 3 or n.lower() in DROP: continue
        if n[0] == "O" and len(n) > 4 and n[1:] in IRISH: continue        # the file prints O'Brien as OBRIEN
        nice = n.capitalize()
        if n.startswith("MC") and len(n) > 4: nice = "Mc" + n[2:].capitalize()
        for g in G:
            p = float(r[col[g]]) if r[col[g]] not in ("(S)", "") else 0
            # Hispanic and Asian names must belong mostly to that group; the other two share many names.
            if p >= {"W": 35, "B": 15, "H": 55, "A": 55}[g]: out[g].append((int(r["count"]) * p / 100, nice))
    return {g: [n for _, n in sorted(v, reverse=True)[:KEEP[g]]] for g, v in out.items()}
IRISH = set("BRIEN CONNOR NEAL NEIL NEILL CONNELL DONNELL HARA KEEFE LEARY MALLEY REILLY ROURKE SHEA SULLIVAN TOOLE DELL BRYAN BRYANT DAY DONOGHUE DONOVAN DOWD DRISCOLL DWYER FARRELL FLAHERTY GRADY HEARN KANE KEEFFE LOUGHLIN MALLEY MARA MEARA RILEY ROURKE RIORDAN BANNON BOYLE BERRY CALLAGHAN CONNER GORMAN HAGAN HARE HARRA HERN LAUGHLIN MALLY REAR STEEN TOOLE QUINN".split())

def first():
    # Share of births in each decade, 1950s to 1990s: everybody in the game in 2027 is about 27 to 77.
    W = collections.defaultdict(lambda: [0.0] * 5); sex = collections.defaultdict(lambda: [0.0, 0.0])
    for r in csv.DictReader(open(D + "baby.csv")):
        y, p = int(r["year"]), float(r["percent"])
        if not 1950 <= y <= 1999: continue
        W[(r["name"], r["sex"])][(y - 1950) // 10] += p; sex[r["name"]][r["sex"] == "girl"] += p
    race = {r["name"]: {"W": float(r["probability_white"]), "B": float(r["probability_black"]), "H": float(r["probability_hispanic"]), "A": float(r["probability_asian"])} for r in csv.DictReader(open(D + "first_names_race.csv"))}
    out = {}
    for s, girl in (("f", 1), ("m", 0)):
        for g in G:
            L = []
            for (n, sx), w in W.items():
                if (sx == "girl") != bool(girl) or sex[n][girl] < .97 * sum(sex[n]) or n in NEUTRAL or n in (OLD_M if girl else OLD_F) or n.lower() in DROP or len(n) < 3 or n in ("Cruz", "Salina", "Tai", "Long", "Van", "Sunny", "Micheal", "Shelia", "Jessy"): continue
                q = race.get(n.lower())
                if not q: continue
                # The geometric mean over the decades keeps names every age can carry and drops the ones of one decade only.
                v = 1.0
                for x in w: v *= x + 2e-4
                v = v ** .2 * q[g]
                if q[g] < {"W": .5, "B": .03, "H": .04, "A": .02}[g]: continue
                sh = SHORT.get(n)
                if sh: L.append((v * SHARE, sh)); v *= 1 - SHARE
                L.append((v, n))
            L.sort(reverse=True); seen = []; [seen.append(n) for _, n in L if n not in seen]
            out[s + g] = seen[:FIRST[g]]
    return out

def states():
    fips = {"Alabama":"AL","Alaska":"AK","Arizona":"AZ","Arkansas":"AR","California":"CA","Colorado":"CO","Connecticut":"CT","Delaware":"DE","Florida":"FL","Georgia":"GA","Hawaii":"HI","Idaho":"ID","Illinois":"IL","Indiana":"IN","Iowa":"IA","Kansas":"KS","Kentucky":"KY","Louisiana":"LA","Maine":"ME","Maryland":"MD","Massachusetts":"MA","Michigan":"MI","Minnesota":"MN","Mississippi":"MS","Missouri":"MO","Montana":"MT","Nebraska":"NE","Nevada":"NV","New Hampshire":"NH","New Jersey":"NJ","New Mexico":"NM","New York":"NY","North Carolina":"NC","North Dakota":"ND","Ohio":"OH","Oklahoma":"OK","Oregon":"OR","Pennsylvania":"PA","Rhode Island":"RI","South Carolina":"SC","South Dakota":"SD","Tennessee":"TN","Texas":"TX","Utah":"UT","Vermont":"VT","Virginia":"VA","Washington":"WA","West Virginia":"WV","Wisconsin":"WI","Wyoming":"WY"}
    T = collections.defaultdict(collections.Counter)
    for r in csv.DictReader(open(D + "states.csv")):
        if r["SEX"] != "0" or int(r["AGE"]) < 18 or r["NAME"] not in fips: continue
        k, v = None, int(r["POPESTIMATE2023"])
        if r["ORIGIN"] == "2": k = "H"
        elif r["ORIGIN"] == "1": k = {"1": "W", "2": "B", "4": "A", "5": "A"}.get(r["RACE"])
        if k: T[fips[r["NAME"]]][k] += v; T["US"][k] += v
    return {s: [round(100 * c[g] / sum(c.values()), 1) for g in G] for s, c in sorted(T.items())}

def real(S, F):
    last = {n for v in S.values() for n in v}; fst = {n for v in F.values() for n in v}; out = set()
    for f in ("cur.json", "hist.json", "ex.json"):
        for m in json.load(open(D + f)):
            if m["terms"][-1]["end"] < "1985": continue
            n = m["name"]; l = n["last"].split()[-1]
            for a in {n["first"], n.get("nickname") or n["first"], (n.get("official_full") or n["first"]).split()[0]}:
                if a in fst and l in last: out.add(a + " " + l)
    # Governors, Vice Presidents, Cabinet members and justices who served since 1985 (famous.txt, from Wikidata), with the short or long form of the first name as well.
    LONG = {v: k for k, v in SHORT.items()}
    for n in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "famous.txt"), encoding="utf8").read().splitlines():
        w = n.split(); f, l = w[0], w[-1]
        for a in {f, SHORT.get(f, f), LONG.get(f, f)}:
            if a in fst and l in last: out.add(a + " " + l)
    return sorted(out)

S, F = sur(), first(); R = real(S, F)
print('"use strict";')
print("// Names for the people of new careers (G.fnm 2 and later). GENERATED by tools/names/build.py; sources, dates and simplifications: docs/research/names.md.")
print("// Each list runs from the most common name to the least. Groups as in the Census surname file: W White, B Black, H Hispanic, A Asian or Pacific Islander.")
print("const NMS={" + ",\n ".join(f'{g}:"{" ".join(S[g])}"' for g in G) + "},")
print(" NMG={" + ",\n ".join(f'{k}:"{" ".join(v)}"' for k, v in F.items()) + "},")
print("// Adults of each state in percent, W B H A (Census estimates for 2023)")
print(" NMST=" + json.dumps(states(), separators=(",", ":")) + ",")
print("// Full names of people who have sat in Congress, or been President, Vice President, a governor, a Cabinet member or a Supreme Court justice, since 1985: nobody in the game is given one of them")
print(' NMREAL=new Set("' + "|".join(R) + '".split("|"));')
