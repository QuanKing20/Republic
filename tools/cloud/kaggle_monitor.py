"""Read-only Kaggle polling and public-safe Federalis benchmark summaries.
Never submit jobs, expose raw remote logs, publish images, or print credentials.
"""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import subprocess
import tempfile
from datetime import datetime,timezone

KERNEL="dquannking/federalis-sdxl-pilot"
KNOWN_CHECKPOINT="31e35c80fc4829d14f90153f4c74cd59c90b779f6afe05a74cd6120b893f7e5b"
STATES=("QUEUED","RUNNING","COMPLETE","ERROR","CANCELLED","CANCELED")
FIELDS=("gpuCount","baselineImages","identityImages","aggregatePortraitsPerHour","perImageMedianSeconds","baselineWallSeconds","downloadAndVerifySeconds","totalWallSeconds","width","height","steps","cfg")
def now():return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z")
def number(x):
    return type(x) in (int,float) and math.isfinite(x) and 0<=x<=1e9
def sha(x):
    return isinstance(x,str) and re.fullmatch("[0-9a-f]{64}",x) is not None
def timestamp(x):
    if not isinstance(x,str) or len(x)>40:return None
    try:return datetime.fromisoformat(x.replace("Z","+00:00")).isoformat()
    except ValueError:return None
def status_of(s):
    matches=re.findall(r"KernelWorkerStatus\.([A-Z_]+)",s)
    return matches[-1].lower() if matches and matches[-1] in STATES else "unknown"
def error_class(s):
    # Fixed labels only. Never copy exception messages or other remote output.
    patterns=[
        ("Enable Kaggle GPU accelerator","no-cuda-devices"),
        ("No module named","missing-python-dependency"),
        ("Checkpoint hash mismatch","checkpoint-mismatch"),
        ("RevisionNotFoundError","model-revision-not-found"),
        ("EntryNotFoundError","model-file-not-found"),
        ("OutOfMemoryError","out-of-memory"),
        ("CUDA out of memory","out-of-memory"),
        ("403 Client Error","access-denied"),
        ("401 Client Error","authentication-failed"),
        ("ConnectionError","network-error"),
        ("TimeoutExpired","timeout"),
        ("TimeoutError","timeout"),
        ("initialization failed","worker-initialization-failed"),
        ("TypeError","type-error"),
        ("RuntimeError","runtime-error"),
        ("ValueError","value-error"),
    ]
    return next((tag for pattern,tag in patterns if pattern.lower() in s.lower()),"unclassified")
def summarize(data):
    if not isinstance(data,dict) or data.get("kind")!="kaggle-sdxl-pilot" or data.get("schema")!=1:
        raise ValueError("unrecognized-report")
    result={k:data[k] for k in FIELDS if number(data.get(k))}
    result["reportState"]=data.get("state") if data.get("state") in ("complete","failed","incomplete","running","preparing") else "unknown"
    for k in ("checkpointSha256","toolSha256"):
        if sha(data.get(k)):result[k]=data[k]
    for k in ("observedAt","finishedAt"):
        if timestamp(data.get(k)):result[k]=timestamp(data[k])
    result["checkpointMatchesBaseline"]=data.get("checkpointSha256")==KNOWN_CHECKPOINT
    result["workers"]=[]
    workers=data.get("workers",[])
    for w in workers[:2] if isinstance(workers,list) else []:
        if not isinstance(w,dict):continue
        row={k:w[k] for k in ("gpuIndex","vramMiB","loadSeconds") if number(w.get(k))}
        name=w.get("gpuName")
        row["gpuFamily"]=next((x for x in ("T4","P100","L4","A100","H100","V100") if isinstance(name,str) and re.search(r"\b"+x+r"\b",name)),"other")
        for k in ("torch","cuda","diffusers","transformers"):
            v=w.get(k)
            if isinstance(v,str) and re.fullmatch(r"\d+(?:\.\d+){0,3}(?:[+.-][a-zA-Z0-9.]{1,24})?",v):row[k]=v
        row["state"]=w.get("state") if w.get("state") in ("complete","failed","running","ready","loading") else "unknown"
        images=w.get("images",[])
        row["imageCount"]=len(images) if isinstance(images,list) else 0
        result["workers"].append(row)
    error=data.get("errorType")
    if isinstance(error,str):result["errorClass"]=error_class(error)
    result["benchmarkComplete"]=(result["reportState"]=="complete" and result["checkpointMatchesBaseline"] and result.get("gpuCount") in (1,2) and result.get("baselineImages")==3*result["gpuCount"] and result.get("identityImages")==27 and len(result["workers"])==result["gpuCount"] and all(w["state"]=="complete" for w in result["workers"]) and result.get("aggregatePortraitsPerHour",0)>0 and result.get("perImageMedianSeconds",0)>0)
    return result
def cli(*args,timeout=90):
    try:
        p=subprocess.run(["kaggle",*args],capture_output=True,text=True,encoding="utf-8",errors="replace",timeout=timeout)
        return p.returncode,p.stdout+"\n"+p.stderr
    except subprocess.TimeoutExpired:return 124,"TimeoutExpired"
    except OSError:return 127,"CLI unavailable"
def poll():
    out={"schema":1,"kind":"kaggle-monitor","kernel":KERNEL,"observedAt":now(),"status":"unknown"}
    if not os.environ.get("KAGGLE_API_TOKEN"):
        out["status"]="not-configured";return out
    rc,msg=cli("kernels","status",KERNEL)
    out["status"]=status_of(msg) if rc==0 else "status-unavailable"
    if rc!=0:out["errorClass"]=error_class(msg);return out
    if out["status"]=="error":
        rc,msg=cli("kernels","logs",KERNEL,timeout=90)
        out["errorClass"]=error_class(msg) if rc==0 else "logs-unavailable"
    if out["status"] in ("complete","error"):
        with tempfile.TemporaryDirectory() as tmp:
            rc,msg=cli("kernels","output",KERNEL,"-p",tmp,"--file-pattern",r"(^|/)report\.json$",timeout=120)
            files=[p for p in Path(tmp).rglob("report.json") if p.is_file() and p.stat().st_size<=2_000_000]
            if rc==0 and len(files)==1:
                try:
                    raw=files[0].read_bytes()
                    out["benchmark"]=summarize(json.loads(raw))
                    out["reportSha256"]=hashlib.sha256(raw).hexdigest()
                except (ValueError,TypeError,OverflowError):out["reportState"]="invalid"
            else:out["reportState"]="not-available"
    return out
def selftest():
    import unittest
    from unittest.mock import patch
    class Tests(unittest.TestCase):
        def test_status(self):
            self.assertEqual(status_of('x "KernelWorkerStatus.RUNNING"'),"running")
            self.assertEqual(status_of("COMPLETE"),"unknown")
        def test_errors(self):
            self.assertEqual(error_class("RuntimeError: Enable Kaggle GPU accelerator"),"no-cuda-devices")
            self.assertEqual(error_class("secret-abc"),"unclassified")
        def test_public_allowlist(self):
            d={"schema":1,"kind":"kaggle-sdxl-pilot","state":"complete","checkpointSha256":KNOWN_CHECKPOINT,"gpuCount":2,"baselineImages":6,"identityImages":27,"aggregatePortraitsPerHour":100,"perImageMedianSeconds":20,"secret":"secret-abc","workers":[{"state":"complete","gpuName":"Tesla T4","images":[{"prompt":"secret-abc"}]},{"state":"complete"}]}
            s=summarize(d);self.assertTrue(s["benchmarkComplete"]);self.assertNotIn("secret-abc",json.dumps(s))
            d["identityImages"]=26;self.assertFalse(summarize(d)["benchmarkComplete"])
        def test_no_token(self):
            with patch.dict(os.environ,{"KAGGLE_API_TOKEN":""}):self.assertEqual(poll()["status"],"not-configured")
        def test_no_submission(self):
            with patch.dict(os.environ,{"KAGGLE_API_TOKEN":"fake"}),patch(__name__+".cli",return_value=(0,'KernelWorkerStatus.RUNNING')) as c:
                self.assertEqual(poll()["status"],"running");c.assert_called_once_with("kernels","status",KERNEL)
    return 0 if unittest.TextTestRunner().run(unittest.defaultTestLoader.loadTestsFromTestCase(Tests)).wasSuccessful() else 1
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--self-test",action="store_true");p.add_argument("--out",type=Path)
    a=p.parse_args()
    if a.self_test:raise SystemExit(selftest())
    if not a.out:p.error("--out required")
    result=poll();a.out.parent.mkdir(parents=True,exist_ok=True);a.out.write_text(json.dumps(result,indent=2,allow_nan=False)+"\n",encoding="utf-8")
    print("Kaggle status:",result["status"])
