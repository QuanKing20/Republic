"use strict";
// Experimental BL-040 storage adapter, selected only by ?storage=idb.
// No deletion or migration of existing localStorage saves. Never silently load stale legacy data after an IDB error.
const FederalisSaveStore=(()=>{
 const slots=new Set(["A","1","2","3"]);
 const validSlot=k=>{k=String(k);if(!slots.has(k))throw Error("Invalid save slot");return k};
 function create({idb=globalThis.indexedDB,legacy=globalThis.localStorage,name="federalis-careers-v1",decodeLegacy=t=>t,requireObserved=false}={}){
  let tail=Promise.resolve();
  const observed=new Map(),pendingReads=new Map();
  const queue=fn=>{const p=tail.then(fn);tail=p.catch(()=>{});return p};
  // Use the installed database in place. Never copy or delete a player's existing slots.
  let databaseName;
  function resolveName(){
   const prior={"federalis-careers-v1":"republic-careers-v1","federalis-techruntime-ch106-v1":"republic-techruntime-ch106-v1"}[name];
   if(typeof prior!=="string")return name;
   if(typeof idb.databases!=="function")return prior;
   return idb.databases().then(list=>list.some(d=>d.name===name)?name:list.some(d=>d.name===prior)?prior:name);
  }
  function open(){
   return new Promise((resolve,reject)=>{
    if(!idb){reject(Error("IndexedDB unavailable"));return}
    let done=false,req;
    const fail=e=>{if(!done){done=true;clearTimeout(timer);reject(e)}};
    const timer=setTimeout(()=>fail(Error("Save database open timed out")),5000);
    function connect(key){
    if(done)return;
    try{req=idb.open(key,1)}catch(e){fail(e);return}
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("slots"))req.result.createObjectStore("slots")};
    req.onerror=()=>fail(req.error||Error("Save database could not open"));
    req.onblocked=()=>fail(Error("Save database blocked by another tab"));
    req.onsuccess=()=>{const db=req.result;if(done){db.close();return}done=true;clearTimeout(timer);db.onversionchange=()=>db.close();resolve(db)};
    }
    try{
     if(!databaseName)databaseName=resolveName();
     if(typeof databaseName==="string")connect(databaseName);
     else databaseName.then(connect,e=>{databaseName=null;fail(e)});
    }catch(e){fail(e)}
   });
  }
  function begin(db,mode){
   if(mode!=="readwrite")return db.transaction("slots",mode);
   try{return db.transaction("slots",mode,{durability:"strict"})}
   catch(e){if(!(e instanceof TypeError))throw e;return db.transaction("slots",mode)}
  }
  function revisionOf(value){
   if(value===undefined)return null;
   if(!value||value.format!==1||typeof value.text!=="string"||!value.text.length)throw Error("Invalid stored save; use explicit legacy recovery or import");
   if(value.revision===undefined)return 0; // existing format-1 records remain readable
   if(!Number.isSafeInteger(value.revision)||value.revision<1)throw Error("Invalid save revision");
   return value.revision;
  }
  function conflict(){const e=Error("Slot changed in another tab or has not been read. Reload the slot or export the current career.");e.name="SaveConflictError";return e}
  async function transaction(mode,fn){
   const db=await open();
   try{
    return await new Promise((resolve,reject)=>{
     let tx,req;
     try{
      tx=begin(db,mode);
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error||Error("Save transaction aborted"));
      tx.onerror=()=>{}; // abort event is the final outcome
      req=fn(tx.objectStore("slots"));
     }catch(e){if(tx)try{tx.abort()}catch(_){}reject(e)}
    });
   }finally{db.close()}
  }
  // Read the current revision and replace it in the SAME readwrite transaction.
  // Other tabs' transactions cannot interleave this read/compare/write.
  async function replaceVersioned(k,snapshot){
   const db=await open();
   try{
    return await new Promise((resolve,reject)=>{
     let tx,failure,version;
     const abort=e=>{failure=e;try{tx.abort()}catch(_){reject(e)}};
     try{
      tx=begin(db,"readwrite");
      tx.oncomplete=()=>resolve(version);
      tx.onabort=()=>reject(failure||tx.error||Error("Save transaction aborted"));
      tx.onerror=()=>{};
      const s=tx.objectStore("slots"),r=s.get(k);
      r.onsuccess=()=>{
       try{
        const prior=revisionOf(r.result);
        if(requireObserved){
         const seen=observed.get(k);
         if(!seen||seen.revision!==prior)throw conflict();
         // Until the first IDB commit, Continue falls back to localStorage.
         // Recheck the exact payload before shadowing it. The two stores
         // cannot share an atomic transaction, so never delete the original.
         if(prior===null&&legacyRaw(k)!==seen.raw)throw conflict();
        }
        version=(prior??0)+1;
        if(!Number.isSafeInteger(version))throw Error("Save revision exhausted");
        s.put({...snapshot,revision:version},k);
       }catch(e){abort(e)}
      };
     }catch(e){if(tx)abort(e);else reject(e)}
    });
   }finally{db.close()}
  }
  function legacyRaw(k){return legacy?legacy.getItem("rps"+k):null}
  function readLegacy(k){k=validSlot(k);return decodeSlot(k,legacyRaw(k))}
  function decodeSlot(k,raw){
   if(raw===null)return null;
   const text=decodeLegacy(raw);if(typeof text!=="string"||!text.length)throw Error("Legacy save could not be decoded; original remains untouched");
   let meta=null;try{meta=JSON.parse(legacy.getItem("rpm"+k)||"null")}catch(e){}
   return {format:1,text,meta,source:"legacy"};
  }
  function write(k,text,meta){
   k=validSlot(k);
   if(typeof text!=="string"||!text.length)return Promise.reject(Error("Invalid save snapshot"));
   // Capture metadata at request time, not after another quarter or career starts.
   const snapshot={format:1,text,meta:meta==null?null:JSON.parse(JSON.stringify(meta))};
   return queue(async()=>{const revision=await replaceVersioned(k,snapshot);observed.set(k,{revision});return {source:"indexeddb",slot:k,revision}});
  }
  // UI loads use a non-authorizing read; only a successful semantic load may
  // acknowledge the exact returned record. An older live career stays blocked.
  function read(k,{observe=true}={}){
   k=validSlot(k);
   return queue(async()=>{
    pendingReads.delete(k);
    if(!observe)observed.delete(k);
    try{
     const value=await transaction("readonly",s=>s.get(k)),revision=revisionOf(value);
     const raw=value===undefined?legacyRaw(k):null;
     const result=value===undefined?decodeSlot(k,raw):{...value,source:"indexeddb"};
     if(observe)observed.set(k,{revision,raw});
     else if(result)pendingReads.set(k,{record:result,revision,raw});
     return result;
    }catch(e){observed.delete(k);throw e}
   });
  }
  function acknowledge(k,record){
   k=validSlot(k);const pending=pendingReads.get(k);
   if(!pending||pending.record!==record)throw conflict();
   pendingReads.delete(k);observed.set(k,{revision:pending.revision,raw:pending.raw});
  }
  function forget(k){k=validSlot(k);pendingReads.delete(k);observed.delete(k)}
  return {write,read,readLegacy,acknowledge,forget};
 }
 return {create};
})();
