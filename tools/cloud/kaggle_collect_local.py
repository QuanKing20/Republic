"""Federalis cloud result collector: read-only Kaggle commands, local artifact archive,
sanitized public GitHub diagnostics. Never submits jobs or reads token files.
Run with the existing Kaggle virtual environment's Python.
"""
import argparse, base64, csv, datetime as dt, hashlib, io, json, os, re, shutil, subprocess, tempfile, time, urllib.request, urllib.error, zipfile
from pathlib import Path
from kaggle_failures import parse_marker

HOME=Path(os.environ.get("FEDERALIS_HOME",r"D:\Documents\Federalis"))
HOSTED=os.environ.get("GITHUB_ACTIONS")=="true"
CLI="kaggle" if HOSTED else HOME/"OwnerTools"/"kaggle-env"/"Scripts"/"kaggle.exe"
REMOTE="https://github.com/QuanKing20/Federalis.git"
REF="refs/heads/qa-cloud-reports"
REPORT="kaggle/collector.json"
JOBS=[("office-art-v1","dquannking/federalis-office-art-v1",1,"federalis-office-art-results.zip","kaggle-office-art-v1")]
PILOT_JOB=("office-art-pilot","dquannking/federalis-office-art-pilot",1,
           "federalis-office-pilot-results.zip","kaggle-office-art-pilot")
OFFICE_KINDS={"kaggle-office-art-v1","kaggle-office-art-pilot"}
PILOT_NAMES={f"{scene}-{i}.webp" for scene in ("citizen-office","campaign-hq") for i in (1,2)}
# Historic SDXL pilot already retrieved by owner; its Kaggle version is unverified.
TASKS=[("federalis-office-reasoning-v1",["gemini-3.8-flash"],"federalis-office-reasoning-v1",12),
       ("federalis-office-source-trace-v2",["gemini-3.8-flash","gpt-6.2-astra","claude-opus-5-5-default"],"federalis-office-source-trace-v2",16)]
STATE=re.compile(r"KernelWorkerStatus\.([A-Z_]+)")
HEX=re.compile(r"^[0-9a-f]{64}$")
ART=re.compile(r"^(?:citizen-office|campaign-hq|legislative-office|governor-office|president-office|former-office)-[1-4]\.webp$")
PILOT=re.compile(r"^(?:gpu[01]-baseline-\d+|pilot-[abc]-\d+(?:-anchor|-\d+)?)\.png$")

class EmptyArtwork(ValueError):
    """The archive has a recognizable manifest without image entries."""

def now(): return dt.datetime.now(dt.timezone.utc).isoformat()
def run(args,timeout=45,cwd=None,env=None):
    try:
        r=subprocess.run([str(a) for a in args],capture_output=True,text=True,encoding="utf-8",errors="replace",timeout=timeout,cwd=cwd,env=env)
        return r.returncode,r.stdout+"\n"+r.stderr
    except (OSError,subprocess.TimeoutExpired):return -1,""
def cli(*args,timeout=45):return run([CLI,*args],timeout)
def write(p,obj):
    p.parent.mkdir(parents=True,exist_ok=True)
    t=p.with_suffix(".tmp");t.write_text(json.dumps(obj,indent=2,allow_nan=False)+"\n",encoding="utf-8");t.replace(p)
def read(p):
    try:return json.loads(p.read_text(encoding="utf-8"))
    except (OSError,ValueError):return None
def num(v):return v if type(v) in (int,float) and 0<=v<=1e12 else None
def sha(p):
    h=hashlib.sha256()
    with p.open("rb") as f:
        for b in iter(lambda:f.read(1048576),b""):h.update(b)
    return h.hexdigest()
def status(s):
    m=STATE.search(s)
    return m[1].lower() if m and m[1] in ("COMPLETE","ERROR","ERRORED","RUNNING","QUEUED","PENDING","CANCELLED","CANCELED","FAILED") else "unavailable"
def quota(s):
    out={}
    for l in s.splitlines():
        m=re.match(r"^\s*(GPU|TPU|Daily|Monthly)\s+\$?([\d.]+)h?\s+\$?([\d.]+)h?\s+\$?([\d.]+)h?(?:\s+(\d{4}-\d\d-\d\dT[\d:.+Z-]+))?",l)
        if m:out[m[1].lower()]={"used":float(m[2]),"remaining":float(m[3]),"total":float(m[4]),"refreshAt":m[5]}
    return out
def score(s,kind,total):
    for line in reversed(s.splitlines()):
        try:j=json.loads(line.strip())
        except ValueError:continue
        if not isinstance(j,dict) or j.get("kind")!=kind or j.get("total")!=total:continue
        metadata={}
        if type(j.get("graderVersion")) is int and j["graderVersion"]==2:
            metadata["graderVersion"]=2
        if j.get("formatValid") is False and type(j.get("correct")) is int and j["correct"]==0:
            if j.get("formatError") in ("non-text-response","empty-response","invalid-json","duplicate-key","case-ids"):
                metadata["formatError"]=j["formatError"]
            return {"correct":0,"total":total,"formatValid":False,**metadata}
        n=j.get("correct");cases=j.get("cases")
        if type(n) is not int or not 0<=n<=total:continue
        if not isinstance(cases,dict) or set(cases)!={f"{i:02}" for i in range(1,total+1)} or any(type(v)is not bool for v in cases.values()) or sum(cases.values())!=n:continue
        if j.get("responseFormat") in ("json","json-fenced"):
            metadata["responseFormat"]=j["responseFormat"]
        return {"correct":n,"total":total,"cases":cases,"formatValid":True,**metadata}
    return None
def validate_archive(archive,dest,kind,*,recover=False):
    # Do not extract arbitrary paths or publish raw logs. Fixed names, bounds, image hashes.
    if archive.stat().st_size>200*1024**2:raise ValueError("archive size")
    with zipfile.ZipFile(archive) as z:
        infos=z.infolist()
        if len(infos)>100 or sum(i.file_size for i in infos)>300*1024**2:raise ValueError("archive limits")
        if len({i.filename for i in infos})!=len(infos):raise ValueError("duplicate archive names")
        r=json.loads(z.read("report.json"))
        states=("complete","failed","incomplete") if recover else ("complete",)
        if not isinstance(r,dict) or r.get("kind")!=kind or r.get("state") not in states:
            raise ValueError("unexpected report state")
        if r.get("checkpointSha256")!="31e35c80fc4829d14f90153f4c74cd59c90b779f6afe05a74cd6120b893f7e5b":raise ValueError("checkpoint mismatch")
        office=kind in OFFICE_KINDS
        pilot=kind==PILOT_JOB[4]
        if office and (r.get("width"),r.get("height"))!=(1152,640):raise ValueError("dimensions")
        rows=[x for w in r.get("workers",[]) for x in w.get("images",[])]
        expected=4 if pilot else 24 if office else 33
        if recover and not rows:raise EmptyArtwork("No generated images in archive manifest")
        if not (1<=len(rows)<=expected if recover else len(rows)==expected):
            raise ValueError("image count")
        pattern=ART if office else PILOT
        names=set();hashes=set()
        payloads={}
        for x in rows:
            name=x.get("file","");digest=x.get("sha256","")
            if not pattern.fullmatch(name) or not HEX.fullmatch(digest) or name in names:raise ValueError("invalid manifest")
            data=z.read(name)
            if hashlib.sha256(data).hexdigest()!=digest:raise ValueError("hash mismatch")
            if office:
                from PIL import Image
                with Image.open(io.BytesIO(data)) as im:
                    if im.format!="WEBP" or im.size!=(1152,640):raise ValueError("invalid artwork image")
                    im.load()
            payloads[name]=data;names.add(name);hashes.add(digest)
        if office and len(hashes)!=len(names):raise ValueError("duplicate artwork hashes")
        if pilot and (not names <= PILOT_NAMES or (not recover and names != PILOT_NAMES)):
            raise ValueError("unexpected pilot images")
        for name,data in payloads.items():
            (dest/name).write_bytes(data)
        if not recover:
            if "contact-sheet.jpg" in z.namelist():(dest/"contact-sheet.jpg").write_bytes(z.read("contact-sheet.jpg"))
            (dest/"report.json").write_bytes(z.read("report.json"))
    return {"candidates":len(names),"uniqueHashes":len(hashes),"gpuCount":num(r.get("gpuCount")),"wallSeconds":num(r.get("totalWallSeconds")),"medianSeconds":num(r.get("perImageMedianSeconds")),"width":num(r.get("width")),"height":num(r.get("height")),"archiveSha256":sha(archive),"integrity":"recovered-verified" if recover else "verified","visualReview":"pending"}


def retrieval_error(output):
    # CLI access failures describe retrieval, even if the notebook itself is in error.
    if re.search(r"(?:access|stream logs for) kernel.*was denied|\b(?:401|403) Client Error\b|"
                 r"\bpermission denied\b|\bunauthorized\b|"
                 r"\b(?:missing|no) Kaggle API token\b",output,re.I):
        return "access-denied"
    return "request-failed"


def recover_artwork(versioned,dest,filename,kind):
    # Some errored versions retain a partial archive. Keep only verified generated
    # images, outside the complete-artifact cache and preview publication path.
    try:
        with tempfile.TemporaryDirectory(dir=dest) as tmp:
            tmp=Path(tmp)
            rc,output=cli("kernels","output",versioned,"-p",tmp,"--file-pattern",
                          r"(^|/)"+re.escape(filename)+r"$",timeout=90)
            if rc:return {"integrity":"unavailable","retrievalError":retrieval_error(output)}
            matches=[path for path in tmp.rglob(filename) if path.is_file() and not path.is_symlink()]
            if not matches:return {"integrity":"archive-missing"}
            if len(matches)!=1:return {"integrity":"not-verified"}
            images=tmp/"images";images.mkdir()
            evidence=validate_archive(matches[0],images,kind,recover=True)
            recovered=dest/"recovered"/evidence["archiveSha256"]
            recovered.mkdir(parents=True,exist_ok=True)
            for image in images.iterdir():
                image.replace(recovered/image.name)
            return evidence
    except EmptyArtwork:
        return {"integrity":"no-images"}
    except (ValueError,OSError,KeyError,TypeError,AttributeError,zipfile.BadZipFile):
        return {"integrity":"not-verified"}
SLUG=re.compile(r"^federalis-[a-z0-9][a-z0-9-]{0,74}$")
def discover():
    # Query only owned Federalis-prefixed work; do not publish titles, descriptions or private paths.
    kernels={};tasks={}
    rc,s=cli("kernels","list","--mine","--search","Federalis","--page-size","50","--csv")
    if rc==0:
        for row in csv.DictReader(io.StringIO(s)):
            ref=row.get("ref","")
            if ref.startswith("dquannking/") and SLUG.fullmatch(ref.split("/",1)[1]):
                kernels[ref.split("/",1)[1]]=ref
    kernel_state="available" if rc==0 else "unavailable"
    rc,s=cli("benchmarks","tasks","list","--name-regex","^federalis-")
    if rc==0:
        for line in s.splitlines():
            words=line.split()
            if words and SLUG.fullmatch(words[0]):tasks[words[0]]=True
    return kernels,tasks,{"kernels":kernel_state,"tasks":"available" if rc==0 else "unavailable"}
def classify_error(log):
    # Return fixed categories only, never arbitrary strings from logs.
    if not log.strip():return "empty-logs"
    for pattern,label in [(r"IndentationError|SyntaxError","python-syntax"),(r"ModuleNotFoundError|ImportError","dependency-import"),(r"CUDA out of memory|OutOfMemoryError","gpu-memory"),(r"no CUDA|Enable Kaggle GPU accelerator","gpu-unavailable"),(r"Checkpoint hash mismatch","checkpoint-mismatch"),(r"GPU \d+ initialization failed","worker-initialization"),(r"TimeoutExpired|TimeoutError","timeout"),(r"401 Client Error|403 Client Error|GatedRepoError","download-access"),(r"ConnectionError|ConnectTimeout","network"),(r"AssertionError","assertion"),(r"FileNotFoundError","missing-file"),(r"PermissionError","permission"),(r"No space left on device|Disk quota exceeded","disk-capacity"),(r"CUDA error:|CUDNN_STATUS_|CUBLAS_STATUS_|CUDA driver version is insufficient","gpu-runtime"),(r"SafetensorError|MetadataIncompleteBuffer|UnpicklingError","checkpoint-format"),(r"HTTPError|429 Client Error|Too Many Requests|RateLimitError","remote-http"),(r"CalledProcessError|subprocess exited","subprocess-failure"),(r"SIGKILL|exit code 137|Killed\s*$","process-killed"),(r"TypeError|ValueError|AttributeError|KeyError|RuntimeError","python-runtime")]:
        if re.search(pattern,log,re.I):return label
    return "unclassified"
def log_evidence(log):
    # No arbitrary log messages, paths, source lines or credentials leave the runner.
    exceptions=("IndentationError","SyntaxError","ModuleNotFoundError","ImportError",
        "OutOfMemoryError","RuntimeError","ValueError","TypeError","AttributeError",
        "KeyError","AssertionError","FileNotFoundError","PermissionError","OSError",
        "TimeoutError","CalledProcessError","SafetensorError","HTTPError","MemoryError",
        "ConnectionError","SystemExit","UnboundLocalError","NameError","IndexError",
        "UnicodeDecodeError","JSONDecodeError","NotImplementedError","ZeroDivisionError")
    tail=log[-262144:]
    found=re.findall(r"\b("+"|".join(exceptions)+r")\s*:",tail)
    result={"errorClass":classify_error(tail),"logState":"available" if tail.strip() else "empty"}
    if parsed:=parse_marker(tail):
        result.update(errorClass=parsed["errorClass"],stage=parsed["stage"])
    if found:result["exceptionType"]=found[-1]
    frames=re.findall(r'\bFile "[^"\r\n]{1,512}", line ([1-9][0-9]{0,6})\b',tail)
    if frames:result["tracebackLine"]=int(frames[-1])
    return result
def failure_evidence(kernel,root,status_output=""):
    # One-shot logs and saved output logs share an endpoint in CLI 2.2.5.
    # A terminal session can also expose evidence through the stream endpoint.
    rc,log=cli("kernels","logs",kernel,timeout=45)
    first=log_evidence(log) if rc==0 else {"errorClass":"logs-unavailable","logState":"unavailable"}
    first["logSource"]="kernels-logs"
    if rc!=0:
        first["retrievalError"]=retrieval_error(log)
    if first["errorClass"] not in ("unclassified","empty-logs","logs-unavailable"):return first
    for line in status_output.splitlines():
        if line.startswith("Failure message:"):
            evidence=log_evidence(line)
            if evidence["errorClass"]!="unclassified":
                return {**evidence,"logSource":"kernels-status"}
    rc,stream=cli("kernels","logs",kernel,"--follow",timeout=30)
    if rc==0:
        evidence=log_evidence(stream)
        if evidence["errorClass"] not in ("unclassified","empty-logs"):
            return {**evidence,"logSource":"kernels-log-stream"}
    try:
        with tempfile.TemporaryDirectory(dir=root) as t:
            cli("kernels","output",kernel,"-p",t,"--file-pattern",r"(^|/)worker-[01]\.log$",timeout=45)
            candidates=sorted(p for p in Path(t).rglob("worker-*.log")
                              if p.name in ("worker-0.log","worker-1.log") and p.is_file() and not p.is_symlink())
            for path in candidates[:2]:
                with path.open("rb") as f:
                    f.seek(max(0,path.stat().st_size-262144))
                    fallback=log_evidence(f.read(262144).decode("utf-8","replace"))
                if fallback["errorClass"] not in ("unclassified","empty-logs"):
                    return {**fallback,"logSource":"kernels-worker-output"}
    except (OSError,ValueError):pass
    first["fallbackAttempted"]=True
    return first
def previews(dest,artifact,*,pilot=False):
    # Only verified generated art; reconstruct a metadata-free RGB PNG.
    from PIL import Image
    result=[]
    archive=dest/(PILOT_JOB[3] if pilot else JOBS[0][3])
    if sha(archive)!=artifact.get("archiveSha256"):
        raise ValueError("preview archive hash mismatch")
    with zipfile.ZipFile(archive) as bundle:
        manifest=json.loads(bundle.read("report.json"))
    rows=[x for w in manifest["workers"] for x in w["images"]]
    names=set()
    hashes=set()
    for row in rows:
        name=row["file"]
        digest=row["sha256"]
        if not ART.fullmatch(name) or not HEX.fullmatch(digest) or name in names or digest in hashes:
            raise ValueError("invalid preview manifest")
        src=dest/name
        if src.is_symlink() or sha(src)!=digest:
            raise ValueError("preview source hash mismatch")
        names.add(name)
        hashes.add(digest)
        with Image.open(src,formats=["WEBP"]) as im:
            if im.size!=(1152,640):
                raise ValueError("invalid preview source dimensions")
            im=im.convert("RGB");im.thumbnail((480,280))
            clean=Image.new("RGB",im.size);clean.paste(im)
            buf=io.BytesIO();clean.save(buf,format="PNG",optimize=True)
        data=buf.getvalue()
        if len(data)>350000:
            raise ValueError("preview size")
        result.append({"name":name,"sourceSha256":digest,"previewSha256":hashlib.sha256(data).hexdigest(),"pngBase64":base64.b64encode(data).decode("ascii")})
    if len(result)!=artifact.get("candidates") or len(hashes)!=artifact.get("uniqueHashes"):
        raise ValueError("incomplete preview manifest")
    if pilot and names!=PILOT_NAMES:
        raise ValueError("unexpected pilot preview names")
    return result
def generic_summary(kernel,root):
    # Automatically collect only conventional report.json outputs for newly discovered
    # Federalis jobs; do not publish arbitrary report text, logs, paths, or raw output files.
    try:
        with tempfile.TemporaryDirectory(dir=root) as tmp:
            rc,_=cli("kernels","output",kernel,"-p",tmp,"--file-pattern",r"(^|/)report\.json$",timeout=90)
            matches=list(Path(tmp).rglob("report.json"))
            if rc!=0 or len(matches)!=1 or matches[0].stat().st_size>2*1024**2:return None
            data=read(matches[0])
            if not isinstance(data,dict):return None
            summary={"reportSha256":sha(matches[0]),"state":data.get("state") if data.get("state") in ("complete","failed","running","incomplete","error") else "unknown"}
            for key in ("schema","gpuCount","candidates","uniqueHashes","baselineImages","identityImages","totalWallSeconds","perImageMedianSeconds","aggregatePortraitsPerHour","width","height","steps","correct","total"):
                if num(data.get(key)) is not None:summary[key]=num(data[key])
            for key in ("checkpointSha256","toolSha256","archiveSha256"):
                if isinstance(data.get(key),str) and HEX.fullmatch(data[key]):summary[key]=data[key]
            if isinstance(data.get("kind"),str) and re.fullmatch(r"(?:federalis|kaggle)-[a-z0-9-]{1,70}",data["kind"]):summary["kind"]=data["kind"]
            dest=root/"generic"/kernel.split("/",1)[1]/summary["reportSha256"]
            dest.mkdir(parents=True,exist_ok=True);shutil.copy2(matches[0],dest/"report.json")
            return summary
    except (OSError,ValueError,TypeError):return None
def generic_score(log,task):
    for line in reversed(log.splitlines()):
        try:j=json.loads(line.strip())
        except ValueError:continue
        if isinstance(j,dict) and j.get("kind")==task and type(j.get("total")) is int and 0<j["total"]<=99:
            return score(line,task,j["total"])
    return None
def collect():
    root=HOME/"KaggleResults"/"AutoCollector";root.mkdir(parents=True,exist_ok=True)
    out={"schema":2,"kind":"federalis-kaggle-collector","observedAt":now(),"source":"hosted" if HOSTED else "local","jobs":{},"benchmarks":{},"quota":{}}
    kernels,tasks,discovery=discover();out["discovery"]=discovery
    out["discoveredKernels"]={};out["discoveredTasks"]={}
    # The completed pilot is pinned. The first discovery page can omit it.
    jobs=[*JOBS,PILOT_JOB]
    for name,ref in sorted(kernels.items()):
        if re.fullmatch(r"federalis-office-art-v[1-9][0-9]{0,3}",name) and ref not in {j[1] for j in jobs}:
            jobs.append((name.removeprefix("federalis-"),ref,1,"federalis-office-art-results.zip","kaggle-office-art-v1"))
    for name,ref in sorted(kernels.items())[:20]:
        if ref not in {j[1] for j in jobs}:
            rc,txt=cli("kernels","status",ref)
            st=status(txt) if rc==0 else "unavailable"
            row={"status":st}
            if st in ("error","errored","failed"):
                row.update(failure_evidence(ref,root))
            elif st=="complete":
                summary=generic_summary(ref,root)
                if summary:row["report"]=summary
            out["discoveredKernels"][name]=row
    for name in sorted(tasks)[:20]:
        if name not in {t[0] for t in TASKS}:
            rc,txt=cli("benchmarks","tasks","status",name)
            match=re.search(r"(?im)^\s*Status:\s*(queued|running|completed|errored|error|failed)",txt)
            row={"status":match[1].lower() if rc==0 and match else "unavailable","models":{}}
            if rc==0:
                version=re.search(r"(?m)^\s*Version:\s*(\d+)",txt)
                if version:row["version"]=int(version[1])
                for m in list(re.finditer(r"(?im)^\s*([a-z][a-z0-9.-]{2,99})\s+(scheduled|running|queued|completed|complete|succeeded|success|failed|error|errored|cancelled|canceled)\b",txt))[:10]:
                    model,st=m[1],m[2].lower();record={"status":st}
                    if st in ("completed","complete","succeeded","success"):
                        lr,log=cli("benchmarks","tasks","log",name,"-m",model,timeout=45)
                        g=generic_score(log,name) if lr==0 else None
                        if g:
                            rid=re.search(r"Run\s+(\d+)",log)
                            if rid:g["runId"]=int(rid[1])
                            record["score"]=g
                    row["models"][model]=record
            out["discoveredTasks"][name]=row
    for args in [("quota",),("benchmarks","quota")]:
        rc,s=cli(*args)
        if rc==0:out["quota"].update(quota(s))
    for label,kernel,version,filename,kind in jobs[:10]:
        versioned=f"{kernel}/{version}"
        rc,s=cli("kernels","status",versioned)
        item={"version":version,"status":status(s) if rc==0 else "unavailable"}
        if rc!=0:item["retrievalError"]=retrieval_error(s)
        dest=root/label/f"v{version}";dest.mkdir(parents=True,exist_ok=True)
        if item["status"] in ("error","errored","failed"):
            item.update(failure_evidence(versioned,root,s))
            if kind in OFFICE_KINDS:
                item["recovery"]=recover_artwork(versioned,dest,filename,kind)
        cached=read(dest/"verified.json")
        if cached and cached.get("integrity")=="verified" and (dest/filename).is_file() and sha(dest/filename)==cached.get("archiveSha256") and item["status"]=="complete":item["artifact"]=cached
        elif item["status"]=="complete":
            try:
                with tempfile.TemporaryDirectory(dir=root) as t:
                    rc,_=cli("kernels","output",f"{kernel}/{version}","-p",t,"--file-pattern",r"(^|/)"+re.escape(filename)+r"$",timeout=150)
                    if rc:raise ValueError("download failed")
                    matches=list(Path(t).rglob(filename))
                    if len(matches)!=1:raise ValueError("missing archive")
                    item["artifact"]=validate_archive(matches[0],dest,kind)
                    shutil.copy2(matches[0],dest/filename)
                    write(dest/"verified.json",item["artifact"])
            except (ValueError,OSError,KeyError,TypeError,zipfile.BadZipFile):item["artifact"]={"integrity":"not-verified"}
        out["jobs"][label]=item
    for task,models,kind,total in TASKS:
        rc,s=cli("benchmarks","tasks","status",task)
        if rc!=0:out["benchmarks"][task]={"status":"unavailable"};continue
        result={}
        version=re.search(r"(?m)^\s*Version:\s*(\d+)",s)
        if not version:out["benchmarks"][task]={"status":"unavailable"};continue
        for model in models:
            m=re.search(r"(?im)^\s*"+re.escape(model)+r"\s+([A-Za-z_]+)",s)
            st=m[1].lower() if m else "not-listed"
            if st not in ("not-listed","scheduled","running","pending","queued","completed","complete","succeeded","success","failed","error","errored","cancelled","canceled"):st="unknown"
            item={"status":st}
            cache=root/"scores"/task/version[1]/(model+".json")
            if st in ("completed","complete","succeeded","success"):
                rc,log=cli("benchmarks","tasks","log",task,"-m",model,timeout=45)
                g=score(log,kind,total) if rc==0 else None
                if g:
                    run_id=re.search(r"Run\s+(\d+)",log)
                    if run_id:g["runId"]=int(run_id[1])
                    item["score"]=g;write(cache,g)
            result[model]=item
        out["benchmarks"][task]={"version":int(version[1]),"models":result}
    return out
def evidence_health(out):
    # Transport health is separate from the workload result: a reported GPU failure
    # is valid evidence, while missing discovery/status is not.
    checks={}
    for key in ("kernels","tasks"):
        checks["discovery-"+key]=out.get("discovery",{}).get(key)=="available"
    for label,_,_,_,_ in (*JOBS,PILOT_JOB):
        checks["job-"+label]=out.get("jobs",{}).get(label,{}).get("status") in (
            "complete","error","errored","running","queued","pending","cancelled","canceled","failed")
    completed={"completed","complete","succeeded","success"}
    known=completed|{"scheduled","running","pending","queued","failed","error","errored","cancelled","canceled"}
    for task,models,_,total in TASKS:
        row=out.get("benchmarks",{}).get(task,{})
        checks["task-"+task]=type(row.get("version")) is int and row["version"]>0
        for model in models:
            item=row.get("models",{}).get(model,{})
            st=item.get("status")
            g=item.get("score",{})
            checks["model-"+task+"-"+model]=st in known and (
                st not in completed or (g.get("total")==total and type(g.get("formatValid")) is bool
                and type(g.get("correct")) is int and 0<=g["correct"]<=total))
    missing=sorted(k for k,v in checks.items() if not v)
    return {"status":"verified" if not missing else "incomplete","checks":checks,"missing":missing}
def hosted_provenance(env):
    fields={}
    for key,name in (("GITHUB_RUN_ID","runId"),("GITHUB_RUN_ATTEMPT","runAttempt")):
        value=env.get(key,"")
        if re.fullmatch(r"[1-9][0-9]{0,19}",value):fields[name]=int(value)
    value=env.get("GITHUB_SHA","")
    if re.fullmatch(r"[0-9a-f]{40}",value):fields["commitSha"]=value
    value=env.get("GITHUB_EVENT_NAME","")
    if value in ("schedule","workflow_dispatch"):fields["event"]=value
    return fields
def visual_records(out):
    root=HOME/"KaggleResults"/"AutoCollector"
    records={}
    for label,item in out["jobs"].items():
        artifact=item.get("artifact",{})
        if not (label==PILOT_JOB[0] or re.fullmatch(r"office-art-v[1-9][0-9]{0,3}",label)) or item.get("status")!="complete" or artifact.get("integrity")!="verified":continue
        try:
            images=previews(root/label/f"v{item['version']}",artifact,pilot=label==PILOT_JOB[0])
            for v in images:
                p=f"kaggle/previews/{v['sourceSha256']}.json"
                records[p]=v
        except (ImportError,OSError,ValueError,KeyError,TypeError,AttributeError,SyntaxError,zipfile.BadZipFile):
            item["previewState"]="unavailable"
        else:
            item["previewState"]="available" if images else "unavailable"
            item["previewPaths"]=[f"kaggle/previews/{v['sourceSha256']}.json" for v in images]
    return records
def export_office_art():
    """Place only verified Office WebPs in an encrypted, recipient-only artifact."""
    if not HOSTED:raise SystemExit("Office export runs inside the protected collector")
    root=HOME/"KaggleResults"/"AutoCollector"
    report=read(root/"latest.json") or {}
    with tempfile.TemporaryDirectory() as tmp:
        tmp=Path(tmp)
        archive=tmp/"office-art.zip"
        manifest={}
        with zipfile.ZipFile(archive,"w",zipfile.ZIP_DEFLATED) as bundle:
            for label in (JOBS[0][0],PILOT_JOB[0]):
                job=report.get("jobs",{}).get(label,{})
                dest=root/label/"v1"
                if job.get("recovery",{}).get("integrity")=="recovered-verified":
                    dest=dest/"recovered"/job["recovery"]["archiveSha256"]
                elif job.get("artifact",{}).get("integrity")!="verified":
                    continue
                for path in sorted(dest.glob("*.webp")):
                    if not ART.fullmatch(path.name) or not path.is_file() or path.is_symlink():continue
                    name=f"{label}/{path.name}"
                    manifest[name]=sha(path)
                    bundle.write(path,name)
            bundle.writestr("sha256.json",json.dumps(manifest,sort_keys=True))
        if not manifest:
            print("No verified Office WebPs available for export")
            return
        certificate=os.environ["EXPORT_CERTIFICATE"]
        if len(certificate)>8192:raise SystemExit("Export certificate exceeds the allowed size")
        cert=tmp/"recipient.pem"
        cert.write_bytes(base64.b64decode(certificate,validate=True))
        out=Path(os.environ["RUNNER_TEMP"])/"federalis-office-art.cms"
        rc,_=run(["openssl","cms","-encrypt","-binary","-aes-256-gcm","-in",archive,
                  "-outform","DER","-out",out,cert],timeout=30)
        if rc or not out.is_file():raise SystemExit("Could not encrypt verified Office assets")
        with open(os.environ["GITHUB_OUTPUT"],"a",encoding="utf-8") as output:
            output.write("encrypted=true\n")
        print(f"Encrypted {len(manifest)} verified Office WebPs for the recipient")
def verify_existing_preview(existing,expected):
    # Encoders can produce different PNG bytes for the same RGB pixels.
    from PIL import Image
    if any(existing[key]!=expected[key] for key in ("name","sourceSha256")):
        raise ValueError("existing immutable preview identity mismatch")
    stored=base64.b64decode(existing["pngBase64"],validate=True)
    if len(stored)>350000 or hashlib.sha256(stored).hexdigest()!=existing["previewSha256"]:
        raise ValueError("existing immutable preview hash mismatch")
    with Image.open(io.BytesIO(stored),formats=["PNG"]) as old:
        if old.size!=(480,267) or old.mode!="RGB" or old.info:
            raise ValueError("existing immutable preview format mismatch")
        with Image.open(io.BytesIO(base64.b64decode(expected["pngBase64"])),formats=["PNG"]) as new:
            if old.tobytes()!=new.tobytes():
                raise ValueError("existing immutable preview pixel mismatch")


def hosted_publish(out,records):
    token=os.environ.get("GH_TOKEN")
    if not token:raise RuntimeError("GitHub publication authorization missing")
    base="https://api.github.com/repos/QuanKing20/Federalis/contents/"
    def request(path,body=None):
        req=urllib.request.Request(base+path+("?ref=qa-cloud-reports" if body is None else ""),data=None if body is None else json.dumps(body).encode(),headers={"Authorization":"Bearer "+token,"Accept":"application/vnd.github+json","Content-Type":"application/json"},method="GET" if body is None else "PUT")
        with urllib.request.urlopen(req,timeout=35) as res:return json.load(res)
    def put(path,obj,immutable=False):
        data=json.dumps(obj,indent=2,allow_nan=False).encode()
        if len(data)>550000:raise ValueError("publication size")
        try:old=request(path)
        except urllib.error.HTTPError as e:
            if e.code!=404:raise
            old=None
        if old and immutable:
            existing=json.loads(base64.b64decode(old["content"]))
            verify_existing_preview(existing,obj)
            return
        body={"message":"Federalis cloud evidence","branch":"qa-cloud-reports","content":base64.b64encode(data).decode()}
        if old:body["sha"]=old["sha"]
        request(path,body)
    for path,record in records.items():put(path,record,True)
    put("kaggle/hosted.json",out)
def publish(out,records=None):
    # Preserve other reports on the branch. No checkout of development worktrees.
    env={**os.environ,"GIT_TERMINAL_PROMPT":"0","GIT_AUTHOR_NAME":"Federalis QA","GIT_AUTHOR_EMAIL":"federalis-qa@users.noreply.github.com","GIT_COMMITTER_NAME":"Federalis QA","GIT_COMMITTER_EMAIL":"federalis-qa@users.noreply.github.com"}
    with tempfile.TemporaryDirectory(prefix="federalis-cloud-") as t:
        p=Path(t)
        def git(*args):
            rc,s=run(["git","-c",f"core.hooksPath={p/'no-hooks'}",*args],60,p,env)
            if rc:raise RuntimeError("git publish failed")
            return s.strip().splitlines()[0] if s.strip() else ""
        git("init","-q");git("fetch","--no-tags","--depth=1",REMOTE,REF)
        parent=git("rev-parse","FETCH_HEAD")
        if not re.fullmatch(r"[0-9a-f]{40}",parent):raise RuntimeError("bad parent")
        git("read-tree",parent)
        write(p/REPORT,out)
        files=[REPORT]
        for name,record in (records or {}).items():
            if not re.fullmatch(r"kaggle/previews/[0-9a-f]{64}\.json",name):raise ValueError("preview path")
            write(p/name,record);files.append(name)
        git("add","--",*files)
        tree=git("write-tree");commit=git("-c","commit.gpgsign=false","commit-tree",tree,"-p",parent,"-m","Federalis sanitized Kaggle collector report")
        if not re.fullmatch(r"[0-9a-f]{40}",commit):raise RuntimeError("bad commit")
        git("push",REMOTE,commit+":"+REF)
def self_test():
    assert status('KernelWorkerStatus.COMPLETE')=="complete"
    assert quota("GPU 0.11h 29.89h 30.00h 2026-12-12T00:00:00+00:00")["gpu"]["remaining"]==29.89
    assert score('{"kind":"x","correct":1,"total":1,"cases":{"01":true},"secret":"never"}',"x",1)=={"correct":1,"total":1,"cases":{"01":True},"formatValid":True}
    assert score('{"kind":"x","correct":1,"total":1,"cases":{"01":false}}',"x",1) is None
    assert score('{"kind":"x","correct":0,"total":1,"formatValid":false,"graderVersion":2,"formatError":"case-ids"}',"x",1)=={"correct":0,"total":1,"formatValid":False,"graderVersion":2,"formatError":"case-ids"}
    assert score('{"kind":"x","correct":1,"total":1,"cases":{"01":true},"graderVersion":2,"responseFormat":"json-fenced"}',"x",1)["responseFormat"]=="json-fenced"
    assert "formatError" not in score('{"kind":"x","correct":0,"total":1,"formatValid":false,"formatError":"private"}',"x",1)
    assert not ART.fullmatch("../citizen-office-1.webp")
    assert classify_error("ModuleNotFoundError: unknown")=="dependency-import"
    assert classify_error("CUDA out of memory")=="gpu-memory"
    assert not SLUG.fullmatch("unrelated-private-task")
    assert SLUG.fullmatch("federalis-office-art-v1")
    assert status("KernelWorkerStatus.SENSITIVEVALUE")=="unavailable"
    assert generic_score('{"kind":"federalis-test","correct":1,"total":1,"cases":{"01":true},"raw":"private"}',"federalis-test")=={"correct":1,"total":1,"cases":{"01":True},"formatValid":True}
    assert generic_score('{"kind":"unrelated","correct":1,"total":1,"cases":{"01":true}}', "federalis-test") is None
    assert log_evidence('Traceback\n  File "/private/secret.py", line 42, in run\nValueError: confidential token')=={"errorClass":"python-runtime","logState":"available","exceptionType":"ValueError","tracebackLine":42}
    assert log_evidence("NameError: hidden")["exceptionType"]=="NameError"
    assert "hidden" not in json.dumps(log_evidence("NameError: hidden"))
    assert log_evidence("")["logState"]=="empty"
    from unittest.mock import patch
    with tempfile.TemporaryDirectory() as t:
        def fake_cli(*args,**kwargs):
            assert args[2]=="owner/federalis-test/1"
            if args[1]=="logs":return 0,"unknown private content"
            assert args[1]=="output" and args[-1]==r"(^|/)worker-[01]\.log$"
            (Path(args[4])/"worker-0.log").write_text("RuntimeError: CUDA out of memory secret",encoding="utf-8")
            return 0,""
        with patch("__main__.cli",side_effect=fake_cli):
            evidence=failure_evidence("owner/federalis-test/1",t)
            assert evidence["errorClass"]=="gpu-memory" and evidence["logSource"]=="kernels-worker-output"
            assert "secret" not in json.dumps(evidence)
            evidence=failure_evidence("owner/federalis-test/1",t,"Failure message: CUDA out of memory")
            assert evidence["errorClass"]=="gpu-memory" and evidence["logSource"]=="kernels-status"
        marker='FEDERALIS_FAILURE {"stage":"load","errorClass":"gpu-memory","detail":"private-value"}'
        with patch("__main__.cli",side_effect=[(0,"unclassified"),(0,marker)]):
            evidence=failure_evidence("owner/federalis-test/1",t)
            assert evidence["stage"]=="load" and evidence["logSource"]=="kernels-log-stream"
            assert "private-value" not in json.dumps(evidence)
        denied="Access kernel owner/private was denied. Private details."
        with patch("__main__.cli",return_value=(1,denied)):
            evidence=failure_evidence("owner/federalis-test/1",t)
            assert evidence["retrievalError"]=="access-denied"
            assert "Private details" not in json.dumps(evidence)
    with tempfile.TemporaryDirectory() as t:
        from PIL import Image
        dest=Path(t)
        filename="federalis-office-art-results.zip"
        kind="kaggle-office-art-v1"
        buffer=io.BytesIO()
        Image.new("RGB",(1152,640),"white").save(buffer,format="WEBP")
        payload=buffer.getvalue()
        image="citizen-office-1.webp"
        manifest={"kind":kind,"state":"failed","width":1152,"height":640,
                  "checkpointSha256":"31e35c80fc4829d14f90153f4c74cd59c90b779f6afe05a74cd6120b893f7e5b",
                  "workers":[{"images":[{"file":image,"sha256":hashlib.sha256(payload).hexdigest()}]}]}

        def recovery_cli(*args,**kwargs):
            assert args[:3]==("kernels","output","owner/federalis-test/1")
            with zipfile.ZipFile(Path(args[4])/filename,"w") as archive:
                archive.writestr("report.json",json.dumps(manifest))
                archive.writestr(image,payload)
                archive.writestr("worker.log","private")
            return 0,""

        with patch("__main__.cli",side_effect=recovery_cli):
            recovery=recover_artwork("owner/federalis-test/1",dest,filename,kind)
            assert recovery["integrity"]=="recovered-verified" and recovery["candidates"]==1
            assert [p.name for p in dest.rglob("*") if p.is_file()]==[image]
            manifest["workers"][0]["images"][0]["sha256"]="0"*64
            assert recover_artwork("owner/federalis-test/1",dest,filename,kind)=={"integrity":"not-verified"}
            manifest["workers"][0]["images"].clear()
            assert recover_artwork("owner/federalis-test/1",dest,filename,kind)=={"integrity":"no-images"}
        with patch("__main__.cli",return_value=(0,"")):
            assert recover_artwork("owner/federalis-test/1",dest,filename,kind)=={"integrity":"archive-missing"}
    with tempfile.TemporaryDirectory() as t:
        dest=Path(t)
        rows=[]
        archive=dest/PILOT_JOB[3]
        with zipfile.ZipFile(archive,"w") as bundle:
            for index,name in enumerate(sorted(PILOT_NAMES)):
                picture=io.BytesIO()
                Image.new("RGB",(1152,640),(index*50,100,200)).save(picture,format="WEBP",lossless=True)
                payload=picture.getvalue()
                rows.append({"file":name,"sha256":hashlib.sha256(payload).hexdigest()})
                bundle.writestr(name,payload)
            bundle.writestr("report.json",json.dumps({**manifest,"kind":PILOT_JOB[4],"state":"complete",
                                                     "workers":[{"images":rows}]}))
        artifact=validate_archive(archive,dest,PILOT_JOB[4])
        images=previews(dest,artifact,pilot=True)
        assert {image["name"] for image in images}==PILOT_NAMES
        verify_existing_preview(images[0],images[0])
        for stored in ({**images[0],"previewSha256":"0"*64},
                       {**images[1],"name":images[0]["name"],"sourceSha256":images[0]["sourceSha256"]}):
            try:
                verify_existing_preview(stored,images[0])
            except ValueError:
                pass
            else:
                raise AssertionError("tampered preview accepted")
        (dest/rows[0]["file"]).write_bytes(b"tampered")
        try:
            previews(dest,artifact,pilot=True)
        except ValueError as error:
            assert str(error)=="preview source hash mismatch"
        else:
            raise AssertionError("incomplete pilot preview set accepted")
    assert classify_error("")=="empty-logs"
    assert classify_error("OSError: No space left on device")=="disk-capacity"
    assert classify_error("RuntimeError: CUDA out of memory")=="gpu-memory"
    assert classify_error("RuntimeError: CUDA error: device-side assert triggered")=="gpu-runtime"
    assert classify_error("ValueError: confidential message")=="python-runtime"
    assert classify_error("unknown confidential message")=="unclassified"
    fixture={"discovery":{"kernels":"available","tasks":"available"},
             "jobs":{JOBS[0][0]:{"status":"error"},PILOT_JOB[0]:{"status":"complete"}},"benchmarks":{}}
    for task,models,_,total in TASKS:
        fixture["benchmarks"][task]={"version":1,"models":{m:{"status":"completed","score":{"correct":0,"total":total,"formatValid":False}} for m in models}}
    assert evidence_health(fixture)["status"]=="verified"
    fixture["benchmarks"][TASKS[0][0]]["models"][TASKS[0][1][0]].pop("score")
    assert evidence_health(fixture)["status"]=="incomplete"
    assert evidence_health({})["status"]=="incomplete"
    assert hosted_provenance({"GITHUB_RUN_ID":"123","GITHUB_RUN_ATTEMPT":"1","GITHUB_SHA":"a"*40,"GITHUB_EVENT_NAME":"schedule","KAGGLE_API_TOKEN":"secret"})=={"runId":123,"runAttempt":1,"commitSha":"a"*40,"event":"schedule"}
    assert hosted_provenance({"GITHUB_RUN_ID":"secret","GITHUB_SHA":"bad","GITHUB_EVENT_NAME":"private"})=={}
    # A completed pilot must use the same verified, metadata-free publication path.
    sample={"name":"citizen-office-1.webp","sourceSha256":"a"*64,"previewSha256":"b"*64,"pngBase64":"fixture"}
    fixture={"jobs":{PILOT_JOB[0]:{"version":1,"status":"complete","artifact":{"integrity":"verified"}},
                     "office-art-v1":{"version":1,"status":"error","artifact":{"integrity":"verified"}},
                     "unrelated":{"version":1,"status":"complete","artifact":{"integrity":"verified"}}}}
    with patch("__main__.previews",return_value=[sample]) as mock:
        records=visual_records(fixture)
        assert list(records)==["kaggle/previews/"+"a"*64+".json"]
        assert fixture["jobs"][PILOT_JOB[0]]["previewState"]=="available"
        assert mock.call_count==1 and mock.call_args.args[0].parent.name==PILOT_JOB[0]
    fixture["jobs"][PILOT_JOB[0]]["artifact"]["integrity"]="not-verified"
    with patch("__main__.previews",return_value=[sample]) as mock:
        assert visual_records(fixture)=={} and mock.call_count==0
    print("Collector self-test passed")
if __name__=="__main__":
    ap=argparse.ArgumentParser();ap.add_argument("--self-test",action="store_true");ap.add_argument("--publish",action="store_true");ap.add_argument("--publish-generated-previews",action="store_true");ap.add_argument("--export-office-art",action="store_true");a=ap.parse_args()
    if a.self_test:self_test()
    elif a.export_office_art:export_office_art()
    else:
        result=collect();path=HOME/"KaggleResults"/"AutoCollector"/"latest.json"
        result["health"]=evidence_health(result)
        if HOSTED:result["provenance"]=hosted_provenance(os.environ)
        records=visual_records(result) if a.publish and a.publish_generated_previews else {}
        pilot=result["jobs"].get(PILOT_JOB[0],{})
        if a.publish and a.publish_generated_previews and pilot.get("status")=="complete":
            available=pilot.get("previewState")=="available"
            health=result["health"]
            health["checks"]["office-pilot-previews"]=available
            if not available:
                health["status"]="incomplete"
                health["missing"].append("office-pilot-previews")
        write(path,result)
        if a.publish:
            sig=hashlib.sha256(json.dumps({k:v for k,v in result.items() if k!="observedAt"},sort_keys=True).encode()).hexdigest()
            state=path.with_name("published-state.json");prev=read(state) or {}
            if prev.get("signature")!=sig or time.time()-prev.get("sentAt",0)>=3600:
                (hosted_publish if HOSTED else publish)(result,records);write(state,{"signature":sig,"sentAt":time.time()})
        print(json.dumps(result,indent=2))
        if result["health"]["status"]!="verified":
            raise SystemExit("Collection incomplete; inspect sanitized report health.missing")
