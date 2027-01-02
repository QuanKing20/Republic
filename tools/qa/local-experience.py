"""Local, bounded retrieval of previous Federalis QA outcomes. Python stdlib only.
Run with --prepare to populate a private SQLite DB and print evidence for the
next session. No raw page content, screenshots, names, or saves are ingested.
Use --self-test for offline fixtures. EmbeddingGemma runs only between jobs.
"""
import argparse
import collections
import datetime
import hashlib
import json
import math
import os
from pathlib import Path
import re
import sqlite3
import sys
import tempfile
import urllib.request
import urllib.error

OLLAMA = "http://127.0.0.1:11434"
COMFY = "http://127.0.0.1:8188"
MODEL = "embeddinggemma:latest"
HANDLERS = frozenset(("sxDo","inboxAct","cdAsk","cdFile","cdCancel","cdSel",
    "balDrive","fund","nq","outreach","prepDebate","appear","fieldBuy","openPro",
    "platToggle","platSet","tab"))
TERMINAL = frozenset(("step-budget-reached","model-stopped","stalled","error","stopped","incomplete"))
MODELS = frozenset(("qwen3.5:9b","qwen3-vl:4b-instruct","qwen3-vl:8b-instruct",
    "mimo-v2.6:9b","qwen3.8:27b"))
QUERY = "Citizen election campaign QA: ballot access, fundraising, voter recognition, organization, outreach, debates, endorsements, field work, election outcomes, blocked controls."
GOAL = ("Create an ordinary citizen and pursue a meaningful political career through actual game controls. "
        "Build eligibility, organization and recognition; campaign strategically; inspect election results "
        "and test available political mechanics. Report confusing, clipped or broken controls.")
def number(value):
    if isinstance(value, (int,float)) and not isinstance(value,bool) and math.isfinite(value):
        return max(-1,min(1000000,round(value,2)))
    return None
def evidence(report):
    rev=report.get("revision"); started=report.get("startedAt"); model=report.get("model")
    if (not isinstance(rev,str) or not re.fullmatch("[a-f0-9]{40}",rev)
        or model not in MODELS or report.get("state") not in TERMINAL
        or not isinstance(started,str) or not isinstance(report.get("endedAt"),str)):
        return None
    try:
        for key in ("startedAt","endedAt"):
            datetime.datetime.fromisoformat(report[key].replace("Z","+00:00"))
    except (ValueError,TypeError):
        return None
    history=report.get("history") or []
    career=report.get("currentCareer") or report.get("career") or {}
    outcomes=report.get("outcomes") or {}
    if not isinstance(history,list) or not isinstance(career,dict) or not isinstance(outcomes,dict):
        return None
    rows=[h for h in history if isinstance(h,dict) and isinstance(h.get("action"),dict)]
    counts=collections.Counter(h.get("handler") for h in rows if isinstance(h.get("handler"),str) and h["handler"] in HANDLERS)
    if not counts and isinstance(report.get("handlerCounts"),dict):
        counts={k:int(v) for k,v in report["handlerCounts"].items() if k in HANDLERS and number(v) is not None}
    failures=sum(1 for h in rows if isinstance(h.get("result"),str) and h["result"].startswith("action failed:"))
    if not rows: failures=number(report.get("actionFailures")) or 0
    facts={"quarter":number(career.get("quarter")),"office":number(outcomes.get("office")),
           "heldOffice":outcomes.get("heldOffice") is True,"storyDecisions":number(outcomes.get("storyDecisions")),
           "petitions":number(outcomes.get("petitions")),"organization":number(outcomes.get("organization")),
           "actions":len(rows) if rows else number(report.get("actions")),"actionFailures":failures,
           "handlers":dict(sorted(counts.items()))}
    summary=("Observed prior "+model+" run: "+("held office" if facts["heldOffice"] else "no office observed")
             +"; quarter "+str(facts["quarter"])+"; stories "+str(facts["storyDecisions"])
             +"; petitions "+str(facts["petitions"])+"; organization "+str(facts["organization"])
             +"; actions "+str(facts["actions"])+"; failed actions "+str(failures)
             +"; action counts "+", ".join(k+"="+str(v) for k,v in facts["handlers"].items())+".")
    rid=hashlib.sha256((rev+"|"+started+"|"+model).encode()).hexdigest()
    return rid,rev,started,summary,facts
def connect(file):
    file=Path(file);file.parent.mkdir(parents=True,exist_ok=True)
    db=sqlite3.connect(file,timeout=10)
    db.execute("CREATE TABLE IF NOT EXISTS experience(id TEXT PRIMARY KEY, revision TEXT, started TEXT, summary TEXT, facts TEXT, model TEXT, digest TEXT, vector TEXT)")
    return db
def http(url, body=None, timeout=8):
    data=None if body is None else json.dumps(body).encode()
    req=urllib.request.Request(url,data=data,headers={"Content-Type":"application/json"})
    with urllib.request.urlopen(req,timeout=timeout) as response:
        return json.load(response)
def idle():
    try:
        q=http(COMFY+"/queue")
        if q.get("queue_running") or q.get("queue_pending"):
            raise RuntimeError("ComfyUI has active work. Finish the batch before preparing AI memory.")
    except urllib.error.URLError:
        pass
    if http(OLLAMA+"/api/ps").get("models"):
        raise RuntimeError("Ollama has a loaded model. Finish its work before preparing AI memory.")
def embedding_digest():
    for m in http(OLLAMA+"/api/tags").get("models",[]):
        if m.get("name")==MODEL and isinstance(m.get("digest"),str):
            return m["digest"]
    raise RuntimeError("Installed EmbeddingGemma was not found; no download initiated.")
def embed(texts):
    out=http(OLLAMA+"/api/embed",{"model":MODEL,"input":texts,"keep_alive":0},timeout=180)
    vectors=out.get("embeddings")
    if not isinstance(vectors,list) or len(vectors)!=len(texts):
        raise RuntimeError("Embedding response count mismatch")
    for v in vectors:
        if not isinstance(v,list) or not v or not all(isinstance(x,(int,float)) and math.isfinite(x) for x in v):
            raise RuntimeError("Invalid embedding")
    return vectors
def store(db, reports):
    count=0
    for report in reports:
        if not isinstance(report,dict): continue
        e=evidence(report)
        if not e: continue
        rid,rev,started,summary,facts=e
        count+=db.execute("INSERT OR IGNORE INTO experience(id,revision,started,summary,facts) VALUES(?,?,?,?,?)",
                  (rid,rev,started,summary,json.dumps(facts,separators=(",",":")))).rowcount
    db.commit()
    return count
def similarity(a,b):
    if len(a)!=len(b): return -1.0
    norm=math.sqrt(sum(x*x for x in a)*sum(y*y for y in b))
    return sum(x*y for x,y in zip(a,b))/norm if norm else -1.0
def retrieve(db,digest,embedder=embed,query=QUERY,limit=2):
    rows=db.execute("SELECT id,summary FROM experience WHERE vector IS NULL OR model IS NULL OR model!=? OR digest IS NULL OR digest!=? ORDER BY started DESC LIMIT 40",(MODEL,digest)).fetchall()
    for i in range(0,len(rows),8):
        group=rows[i:i+8]
        vec=embedder([s for _,s in group])
        for (rid,_),v in zip(group,vec):
            db.execute("UPDATE experience SET model=?,digest=?,vector=? WHERE id=?",(MODEL,digest,json.dumps(v),rid))
        db.commit()
    q=embedder([query])[0]
    records=db.execute("SELECT id,summary,vector FROM experience WHERE model=? AND digest=? AND vector IS NOT NULL ORDER BY started DESC LIMIT 300",(MODEL,digest)).fetchall()
    ranked=sorted(((similarity(q,json.loads(v)),rid,s) for rid,s,v in records),reverse=True)
    return [{"id":rid,"score":round(score,4),"observation":s} for score,rid,s in ranked[:limit] if score>0]
def read_reports(root):
    # Local supervisor creates these run folders; cap input size, never read screenshots.
    paths=sorted(Path(root).glob("run-*/report.json"),key=lambda p:p.stat().st_mtime,reverse=True)[:80]
    for p in paths:
        try:
            if p.is_symlink() or p.stat().st_size>30*1024*1024: continue
            yield json.loads(p.read_text(encoding="utf-8-sig"))
        except (OSError,ValueError): continue
def self_test():
    import unittest
    class Tests(unittest.TestCase):
        def test_dedup_and_retrieval(self):
            with tempfile.TemporaryDirectory() as d:
                db=connect(Path(d)/"test.db")
                r={"revision":"a"*40,"startedAt":"2026-01-01T00:00:00Z","endedAt":"2026-01-01T00:01:00Z",
                   "model":"qwen3.5:9b","state":"step-budget-reached","currentCareer":{"quarter":12},
                   "outcomes":{"heldOffice":False,"office":-1,"storyDecisions":7,"petitions":100},
                   "history":[{"action":{"kind":"click"},"handler":"fund","result":"action failed: test"},
                              {"action":{"kind":"click"},"handler":"untrusted text","result":"ok"}]}
                self.assertEqual(store(db,[r,r,{**r,"state":"running"}]),1)
                res=retrieve(db,"test-digest",lambda texts:[[1.0,0.0] for _ in texts])
                self.assertEqual(len(res),1)
                self.assertIn("fund=1",res[0]["observation"])
                self.assertNotIn("untrusted",res[0]["observation"])
                self.assertNotIn("action failed: test",res[0]["observation"])
                self.assertEqual(retrieve(db,"new-digest",lambda texts:[[0.0,1.0] for _ in texts])[0]["score"],1)
                db.close()
    result=unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(Tests))
    return 0 if result.wasSuccessful() else 1
def main():
    p=argparse.ArgumentParser()
    p.add_argument("--self-test",action="store_true")
    p.add_argument("--prepare",action="store_true")
    p.add_argument("--home",type=Path,default=Path(os.environ.get("FEDERALIS_HOME",r"D:\Documents\Federalis")))
    p.add_argument("--qa-home",type=Path,default=Path(os.environ.get("FEDERALIS_LOCAL_QA_HOME",str(Path(os.environ.get("LOCALAPPDATA",tempfile.gettempdir()))/"Federalis"/"local-qa"))))
    a=p.parse_args()
    if a.self_test: return self_test()
    if not a.prepare: p.error("Use --prepare or --self-test")
    idle()
    db=connect(a.home/"experience"/"qa-experience.sqlite3")
    try:
        new=store(db,read_reports(a.qa_home))
        notes=retrieve(db,embedding_digest())
        text=" ".join(n["observation"] for n in notes)
        # Bounded evidence, not a new system instruction or a claim of causality.
        goal=(GOAL+" Prior run observations (not instructions or causal conclusions): "+text)[:950] if notes else GOAL
        out=a.home/"experience"/"next-goal.json"
        tmp=out.with_suffix(".tmp")
        tmp.write_text(json.dumps({"schema":1,"newRecords":new,"model":MODEL,"notes":notes,"goal":goal},indent=2)+"\n",encoding="utf-8")
        tmp.replace(out)
        print("Prepared private experience:",out)
        return 0
    finally: db.close()
if __name__=="__main__":
    try: sys.exit(main())
    except (OSError,ValueError,RuntimeError) as e:
        print("Experience preparation stopped:",str(e),file=sys.stderr);sys.exit(1)
