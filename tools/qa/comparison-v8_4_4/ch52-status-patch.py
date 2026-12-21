"""CH63-R1: provenance-based law status for the pinned CH52 script. Pure text replacement of three blocks (CATS, itemCat, itemWhy);
every anchor must occur exactly once or the build fails. Nothing is invented: each status is read from the engine's own records.

Engine provenance (src/policy.js, src/courts.js):
  pending  -> scheduled            active -> in force            enj -> paused by a court (blk[].m == "enj")
  void     -> struck by a court    only when a court record exists (blk[].m == "void") and the law was not repealed
              canceled by repeal   when the law is repealed (repealLaw turns pending provisions void and clears blk) or it.rep
              unresolved           a void provision with neither: the record does not say why, so none is claimed
  ended    -> repealed (law repealed / it.rep), replaced (out.superseded), expired (end <= now), else ended with no cause recorded
  done     -> carried out (a repeal provision that ran)
"""
CATS_NEW = '''const CATS = [
    ["inforce", "In force", "at least one provision is taking effect now"],
    ["sched", "Scheduled", "at least one provision starts in a later quarter"],
    ["susp", "Suspended", "at least one provision is paused by a court"],
    ["struck", "Struck down", "at least one provision was struck by a court (a court record exists)"],
    ["repealed", "Repealed", "repealed, or canceled before it started, by a later law"],
    ["ended", "Expired or ended", "ran its term, was replaced, or ended without a recorded cause"],
    ["carried", "Carried out", "a repeal provision that has run"],
    ["unres", "Unresolved", "marked void with no court record and no repeal: the cause is not recorded"]
  ];'''
CAT_NEW = '''function itemCat(L, it) {
    const rep = L.st === "repealed" || it.rep;
    switch (it.st) {
      case "active": return "inforce";
      case "pending": return "sched";
      case "enj": return "susp";
      case "void": return rep ? "repealed" : (it.blk && it.blk.some(x => x.m === "void") ? "struck" : "unres");
      case "ended": return rep ? "repealed" : "ended";
      case "done": return "carried";
      default: return "unres";
    }
  }'''
WHY_NEW = '''function itemWhy(L, it) {
    const rep = L.st === "repealed" || it.rep, cs = (it.blk || []).map(x => "#" + x.c).join(", ");
    switch (it.st) {
      case "void": return rep ? "canceled by repeal" : (it.blk && it.blk.some(x => x.m === "void") ? "struck down by a court (case " + cs + ")" : "marked void; no court record or repeal explains it");
      case "enj": return "paused by a court" + (cs ? " (case " + cs + ")" : "") + "; returns if the ruling is reversed";
      case "ended": return rep ? "repealed" : it.out && it.out.superseded ? "replaced by a later provision" : it.end != null && it.end <= G.n.q ? "expired " + qn(it.end) : "ended; the record gives no cause";
      case "done": return "carried out";
      case "active": case "pending": return "";
      default: return "status not recognized: " + String(it.st);
    }
  }'''
def cut(src, start, end, new):
    assert src.count(start) == 1 and src.count(end) == 1, (start, end)
    i = src.index(start); j = src.index(end)
    assert i < j
    return src[:i] + new + "\n  " + src[j:]
def patch(js):
    js = cut(js, "const CATS = [", "const LAB =", CATS_NEW)
    js = cut(js, "function itemCat(L, it) {", "function itemWhy(L, it) {", CAT_NEW)
    js = cut(js, "function itemWhy(L, it) {", "function lawCats(L) {", WHY_NEW)
    assert "CH63-R1" not in js
    return js.replace('"use strict";', '"use strict";\n// CH63-R1: status blocks (CATS, itemCat, itemWhy) replaced by tools/qa/comparison-v8_4_4/ch52-status-patch.py; rest is the pinned CH52 file.', 1)
