"use strict";
// Experimental BL-040 storage adapter, selected only by ?storage=idb.
// No deletion or migration of existing localStorage saves. Never silently load stale legacy data after an IDB error.
const RepublicSaveStore=(()=>{
 const slots=new Set(["A","1","2","3"]);
 const validSlot=k=>{k=String(k);if(!slots.has(k))throw Error("Invalid save slot");return k};
 function create({idb=globalThis.indexedDB,legacy=globalThis.localStorage,name="republic-careers-v1",decodeLegacy=t=>t,requireObserved=false}={}){
  let tail=Promise.resolve();
  const observed=new Map(),pendingReads=new Map();
  const queue=fn=>{const p=tail.then(fn);tail=p.catch(()=>{});return p};
  function open(){
   return new Promise((resolve,reject)=>{
    if(!idb){reject(Error("IndexedDB unavailable"));return}
    let done=false,req;
    const fail=e=>{if(!done){done=true;clearTimeout(timer);reject(e)}};
    const timer=setTimeout(()=>{
     const e=Error("Save database open timed out");e.name="SaveOpenTimeout";fail(e)
    },5000);
    try{req=idb.open(name,1)}catch(e){fail(e);return}
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("slots"))req.result.createObjectStore("slots")};
    req.onerror=()=>fail(req.error||Error("Save database could not open"));
    req.onblocked=()=>fail(Error("Save database blocked by another tab"));
    req.onsuccess=()=>{const db=req.result;if(done){db.close();return}done=true;clearTimeout(timer);db.onversionchange=()=>db.close();resolve(db)};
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
  // Refresh menu labels without granting this tab permission to overwrite a slot.
  function peek(k){
   k=validSlot(k);
   return queue(async()=>{
    const value=await transaction("readonly",s=>s.get(k));
    revisionOf(value);
    return value===undefined?decodeSlot(k,legacyRaw(k)):{...value,source:"indexeddb"};
   });
  }
  // Read several slots in one readonly transaction: startup and archive refresh
  // must not open one database connection per slot.
  async function readValues(ks){
   const db=await open();
   try{
    return await new Promise((resolve,reject)=>{
     let tx;
     try{
      tx=begin(db,"readonly");
      const s=tx.objectStore("slots"),out={};
      tx.oncomplete=()=>resolve(out);
      tx.onabort=()=>reject(tx.error||Error("Save transaction aborted"));
      tx.onerror=()=>{};
      for(const k of ks){const r=s.get(k);r.onsuccess=()=>{out[k]=r.result}}
     }catch(e){if(tx)try{tx.abort()}catch(_){}reject(e)}
    });
   }finally{db.close()}
  }
  const batchKeys=keys=>Array.isArray(keys)?keys.map(validSlot):[...slots];
  // Batch read keeps the same per-slot validation and observation semantics as read().
  function readBatch(keys,{observe=true}={}){
   const ks=batchKeys(keys);
   return queue(async()=>{
    for(const k of ks){pendingReads.delete(k);if(!observe)observed.delete(k);}
    let values;
    try{values=await readValues(ks)}catch(e){for(const k of ks)observed.delete(k);throw e}
    const results={},errors={};
    for(const k of ks){
     try{
      const value=values[k],revision=revisionOf(value);
      const raw=value===undefined?legacyRaw(k):null;
      const result=value===undefined?decodeSlot(k,raw):{...value,source:"indexeddb"};
      if(observe)observed.set(k,{revision,raw});
      else if(result)pendingReads.set(k,{record:result,revision,raw});
      results[k]=result;
     }catch(e){observed.delete(k);errors[k]=e}
    }
    return {results,errors};
   });
  }
  // Batch peek refreshes archive labels without granting overwrite permission.
  function peekBatch(keys){
   const ks=batchKeys(keys);
   return queue(async()=>{
    const values=await readValues(ks),results={},errors={};
    for(const k of ks){
     try{
      const value=values[k];revisionOf(value);
      results[k]=value===undefined?decodeSlot(k,legacyRaw(k)):{...value,source:"indexeddb"};
     }catch(e){errors[k]=e}
    }
    return {results,errors};
   });
  }
  function acknowledge(k,record){
   k=validSlot(k);const pending=pendingReads.get(k);
   if(!pending||pending.record!==record)throw conflict();
   pendingReads.delete(k);observed.set(k,{revision:pending.revision,raw:pending.raw});
  }
  function forget(k){k=validSlot(k);pendingReads.delete(k);observed.delete(k)}
  return {write,read,peek,readBatch,peekBatch,readLegacy,acknowledge,forget};
 }
 return {create};
})();
