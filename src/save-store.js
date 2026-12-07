"use strict";
// Experimental BL-040 storage adapter, selected only by ?storage=idb.
// No deletion or migration of existing localStorage saves. Never silently load stale legacy data after an IDB error.
const RepublicSaveStore=(()=>{
 const slots=new Set(["A","1","2","3"]);
 const validSlot=k=>{k=String(k);if(!slots.has(k))throw Error("Invalid save slot");return k};
 function create({idb=globalThis.indexedDB,legacy=globalThis.localStorage,name="republic-careers-v1",decodeLegacy=t=>t}={}){
  let tail=Promise.resolve();
  const queue=fn=>{const p=tail.then(fn);tail=p.catch(()=>{});return p};
  function open(){
   return new Promise((resolve,reject)=>{
    if(!idb){reject(Error("IndexedDB unavailable"));return}
    let done=false,req;
    const fail=e=>{if(!done){done=true;clearTimeout(timer);reject(e)}};
    const timer=setTimeout(()=>fail(Error("Save database open timed out")),5000);
    try{req=idb.open(name,1)}catch(e){fail(e);return}
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("slots"))req.result.createObjectStore("slots")};
    req.onerror=()=>fail(req.error||Error("Save database could not open"));
    req.onblocked=()=>fail(Error("Save database blocked by another tab"));
    req.onsuccess=()=>{const db=req.result;if(done){db.close();return}done=true;clearTimeout(timer);db.onversionchange=()=>db.close();resolve(db)};
   });
  }
  async function transaction(mode,fn){
   const db=await open();
   try{
    return await new Promise((resolve,reject)=>{
     let tx,req;
     try{
      if(mode==="readwrite"){try{tx=db.transaction("slots",mode,{durability:"strict"})}catch(e){if(!(e instanceof TypeError))throw e;tx=db.transaction("slots",mode)}}else tx=db.transaction("slots",mode);
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error||Error("Save transaction aborted"));
      tx.onerror=()=>{}; // abort event is the final outcome
      req=fn(tx.objectStore("slots"));
     }catch(e){if(tx)try{tx.abort()}catch(_){}reject(e)}
    });
   }finally{db.close()}
  }
  function readLegacy(k){
   k=validSlot(k);const raw=legacy?legacy.getItem("rps"+k):null;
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
   return queue(async()=>{await transaction("readwrite",s=>s.put(snapshot,k));return {source:"indexeddb",slot:k}});
  }
  function read(k){
   k=validSlot(k);
   return queue(async()=>{
    const value=await transaction("readonly",s=>s.get(k));
    if(value===undefined)return readLegacy(k);
    if(!value||value.format!==1||typeof value.text!=="string"||!value.text.length)throw Error("Invalid stored save; use explicit legacy recovery or import");
    return {...value,source:"indexeddb"};
   });
  }
  return {write,read,readLegacy};
 }
 return {create};
})();
