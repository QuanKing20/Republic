// ---- where saves live (BL-040)
// A long career is a large document (about 5 MB at 130 quarters) and the browser's localStorage stops at roughly 5 MB, so the autosave used to fail silently in the
// middle of a long game. Saves now go to IndexedDB (no practical limit, still offline and free); localStorage is kept as the fallback and as the place older
// saves already live. The slot's small description (rpm<slot>) stays in localStorage so the menu can list slots at once; rpw<slot> says where the text is.
// A failed save is never silent: SG.err is shown on every screen with an export button until a save succeeds again.
const SG={busy:0,pend:{},err:null,last:null,db:null,bad:0};
function sgDb(cb){if(SG.db)return cb(SG.db);if(SG.bad||typeof indexedDB=="undefined"||!indexedDB)return cb(null);let done=0;const fin=d=>{if(done)return;done=1;if(d)SG.db=d;else SG.bad=1;cb(d)};
 try{const r=indexedDB.open("republic",1);r.onupgradeneeded=()=>{try{r.result.createObjectStore("saves")}catch(e){}};r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{try{d.close()}catch(e){}SG.db=null};d.onclose=()=>{SG.db=null};fin(d)};r.onerror=()=>fin(null);r.onblocked=()=>fin(null)}catch(e){fin(null)}}
const lsDel=k=>{try{if(localStorage.removeItem)localStorage.removeItem(k);else localStorage.setItem(k,"")}catch(e){}};
// write one slot: done(ok, where, error). The text is on disk when done(true) is called.
function sgPut(k,text,meta,done){const ls=e=>{try{localStorage.setItem("rps"+k,text);localStorage.setItem("rpw"+k,"ls");if(meta)localStorage.setItem("rpm"+k,JSON.stringify(meta));done(true,"ls")}catch(x){done(false,"",x)}};
 sgDb(db=>{if(!db)return ls();let fin=0;const ok=()=>{if(fin)return;fin=1;try{localStorage.setItem("rpw"+k,"db");if(meta)localStorage.setItem("rpm"+k,JSON.stringify(meta));lsDel("rps"+k)}catch(e){}done(true,"db")},bad=e=>{if(fin)return;fin=1;ls(e)};
  try{const tx=db.transaction("saves","readwrite");tx.objectStore("saves").put(text,k);tx.oncomplete=ok;tx.onerror=tx.onabort=()=>bad(tx.error)}catch(e){bad(e)}})}
// read one slot: cb(text|null). Looks where rpw says, then in the other place, so nothing saved by an older version is lost.
function sgGet(k,cb){const w=(()=>{try{return localStorage.getItem("rpw"+k)}catch(e){return null}})(),fromLs=()=>{try{return localStorage.getItem("rps"+k)}catch(e){return null}};
 if(w!="db")return cb(fromLs());
 sgDb(db=>{if(!db)return cb(fromLs());let fin=0;const f=t=>{if(!fin){fin=1;cb(t!=null?t:fromLs())}};try{const r=db.transaction("saves","readonly").objectStore("saves").get(k);r.onsuccess=()=>f(r.result);r.onerror=()=>f(null)}catch(e){f(null)}})}
function sgHas(k){try{return localStorage.getItem("rpm"+k)!=null||localStorage.getItem("rps"+k)!=null}catch(e){return false}}
// one write at a time; while one is running, the newest request for a slot replaces any older waiting one
function sgSave(k,text,meta,cb){if(SG.busy){SG.pend[k]={text,meta,cb};return}SG.busy=1;const t0=Date.now();
 sgPut(k,text,meta,(ok,w,e)=>{SG.busy=0;try{cb(ok,w,e,Date.now()-t0)}finally{const n=Object.keys(SG.pend)[0];if(n){const x=SG.pend[n];delete SG.pend[n];sgSave(n,x.text,x.meta,x.cb)}}})}
function sgWhy(e){const t=e&&((e.name||"")+" "+(e.message||"")),full=t&&/quota|storage|full|space/i.test(t);return full?"The browser has no room left for this save.":"The browser would not store this save."}
function sgFail(k,e,quiet){const first=!SG.err;SG.err={k,why:sgWhy(e),q:G&&G.n?G.n.q:0};if(first||!quiet){msg=SG.err.why+" Your game is still running; use Save & Load → Export file to keep a copy.";render()}}
function sgAlert(){if(!SG.err)return"";return`<div class="sgalert" role="alert"><b>This game is not being saved.</b> ${esc(SG.err.why)} Everything you do is still in memory until you close this page. <button class="s" onclick="exportSave()">Export file now</button> <button class="s" onclick="sv('A')">Try again</button></div>`}
function sgNote(){const l=SG.last;return l?`Last save: slot ${l.k=="A"?"A (autosave)":l.k}, ${(l.n/1e6).toFixed(1)} MB, ${l.where=="db"?"in the browser database":"in browser storage"}, ${l.ms} ms.`:""}
