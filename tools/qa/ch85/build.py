"""Safe previous-preview import overlay on exact CH83 package. All historical pins preserved."""
import hashlib,json,pathlib,zipfile,sys,tempfile,os,stat
P=pathlib.Path
PIN="a15b26ac470baecbb7d9088d2d2af319978f962e33dea6cbbf2bb7dd051dc5b9"
def sha(b):return hashlib.sha256(b).hexdigest()
def require(ok,msg):
 if not ok: raise ValueError(msg)
def replace(data,a,b):
 require(data.count(a)==1,"anchor mismatch");return data.replace(a,b)
def build(src,out):
 src,out=map(P,(src,out));require(sha(src.read_bytes())==PIN,"wrong input");require(not out.exists(),"output exists")
 with zipfile.ZipFile(src) as z:
  infos=z.infolist();names=z.namelist();require(len(names)==len({n.casefold() for n in names}),"path collision")
  require(all(not stat.S_ISLNK(i.external_attr>>16) and not i.filename.startswith("/") and not any(x in i.filename for x in ("\\",":")) and ".." not in P(i.filename).parts for i in infos),"unsafe member")
  roots={P(n).parts[0] for n in names};require(len(roots)==1,"single root");root=roots.pop(); old={n[len(root)+1:]:z.read(n) for n in names if not n.endswith("/")}
 m=json.loads(old["CH83-MANIFEST.json"]);require(set(m["files"])|{"CH83-MANIFEST.json"}==set(old),"inventory mismatch");require(all(sha(old[k])==v for k,v in m["files"].items()),"checksum failure")
 new=old.copy();preview="Game/src/preview.js";install="Game/src/install.js"
 a=new[preview].decode();start=a.index("  function importPrevious(ns, k) {");end=a.index("  const lanes =",start)
 require(a[start:end].count('window.localStorage.setItem(COMPARE_PREFIX + "rps" + k, raw)')==1,"unexpected implementation")
 new[preview]=(a[:start]+'''  function importPrevious(ns, k) {
    if (!COMPARE_PREV_PREFIXES.includes(ns) || !["A","1","2","3"].includes(String(k))) return {ok:false,reason:"invalid"};
    try {
      const raw = window.localStorage.getItem(ns + "rps" + k);
      if (raw == null) return {ok:false,reason:"missing"};
      const text = unpackText(raw);
      let x = null;
      try { x = text == null ? null : parseSave(text); } catch(e) { return {ok:false,reason:"invalid"}; }
      if (!x || !Number.isSafeInteger(x.v) || x.v < 1 || x.v > SAVE_VER || !x.G || !x.G.S || !x.G.S[x.G.home] || !Array.isArray(x.G.leg) || !x.G.n || (x.v === SAVE_VER && (!saveOk(x.G) || !Number.isFinite(x.R)))) return {ok:false,reason:"invalid"};
      // Never write autosave, overwrite the current archive or automatically load.
      // Copy a single payload; slotMeta derives metadata from it without a second write.
      const slots = ["1","2","3"];
      for (const dest of slots) if (comparisonStorage.getItem("rps"+dest) === raw) return {ok:true,slot:dest,already:true};
      const dest = [String(k),...slots].find(s=>slots.includes(s) && comparisonStorage.getItem("rps"+s) === null && comparisonStorage.getItem("rpm"+s) === null);
      if (!dest) return {ok:false,reason:"full"};
      comparisonStorage.setItem("rps"+dest,raw);
      return {ok:true,slot:dest,already:false};
    } catch(e) { return {ok:false,reason:"failed"}; }
  }
'''+a[end:]).encode()
 new[install]=replace(new[install],b'const note = document.createElement("p"); note.className = "prev-import-note";',b'const note = document.createElement("p"); note.className = "prev-import-note"; note.setAttribute("role","status");')
 new[install]=replace(new[install],b'Importing copies the save here and leaves the old copy intact.',b'Importing copies a career into an empty manual slot without replacing the autosave. Your current career and older save stay intact. Loading is a separate action.')
 old_ui=b'''        if (!Preview.importPrevious(s.ns, s.slot)) { note.textContent = "That earlier preview save could not be read."; return; }
        dialog.close();
        if (typeof G !== "undefined" && G) { MN.on = 1; mnLoad(s.slot); } else mnLoad(s.slot, 1);'''
 new_ui=b'''        const result = Preview.importPrevious(s.ns, s.slot);
        if (!result.ok) {
          note.textContent = result.reason === "full" ? "No empty manual save slot. Nothing was overwritten. Open the earlier preview to export that career to a file, then use Import save file in the career archive." : result.reason === "invalid" ? "That earlier save is damaged or unsupported. Nothing was changed." : "The earlier save could not be copied. Existing saves are untouched.";
          return;
        }
        note.textContent = (result.already ? "Already copied into Slot " : "Copied into Slot ") + result.slot + ". Your current career and all existing saves are unchanged. Open the archive to load it.";
        b.disabled = true;
        if (!prevList.querySelector(".prev-open-archive")) {
          const open = document.createElement("button"); open.type = "button"; open.className = "prev-open-archive"; open.textContent = "Open career archive";
          open.onclick = () => { dialog.close(); mnGo("load"); };
          prevList.append(open);
        }'''
 new[install]=replace(new[install],old_ui,new_ui)
 changed=sorted(k for k in old if old[k]!=new[k]);require(changed==sorted([preview,install]),"unexpected edits")
 manifest={"base_archive_sha256":PIN,"base_commit":"bf50d0db1ae5a603e6b7f4bf98adda55d8950ebb","changed":changed,"preserved":len(old)-2,"files":{k:sha(v) for k,v in sorted(new.items())},"historical_manifests":"Preserved unchanged; CH85 supersedes preview.js and install.js checksums only."}
 new["CH85-MANIFEST.json"]=(json.dumps(manifest,indent=2)+"\n").encode()
 with tempfile.TemporaryDirectory(dir=out.parent) as td:
  stage=P(td)/"candidate.zip"
  with zipfile.ZipFile(stage,"w",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
   for k,b in sorted(new.items()):
    i=zipfile.ZipInfo(root+"/"+k,(2026,12,19,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,b)
  with zipfile.ZipFile(stage) as z:require(z.testzip() is None,"bad zip")
  require(not out.exists(),"output appeared");os.rename(stage,out)
 print(json.dumps({k:v for k,v in manifest.items() if k!="files"}|{"sha256":sha(out.read_bytes()),"size":out.stat().st_size}))
if __name__=="__main__":build(*sys.argv[1:3])
