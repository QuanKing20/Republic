"use strict";
// Opt-in IDB snapshot serializer. No storage or game mutation in worker.
// The message is structured-cloned synchronously by the browser at submission.
self.onmessage=e=>{
 const {id,snapshot}=e.data;
 try{const text=JSON.stringify(snapshot);if(typeof text!=="string"||!text.length)throw Error("Empty save");self.postMessage({id,text});}
 catch(err){self.postMessage({id,error:String(err.message||err)});}
};
