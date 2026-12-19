"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {newGame}=require("./harness");
test("a metadata quota failure cannot leave another character on a committed slot",()=>{
 const g=newGame("OH","D",42);
 const row=g.run(`render=()=>{};sv("1",1);
 const write=localStorage.setItem;
 localStorage.removeItem=k=>write(k,"");
 localStorage.setItem=(k,v)=>{if(k==="rpm1")throw Error("QuotaExceededError");write(k,v)};
 G.me.nm="Different career";G.off=1;
 const ok=sv("1",1);G.off=0;
 [ok,slotMeta("1").nm,slotMeta("1").off,JSON.parse(slotText("1")).G.me.nm]`);
 assert.deepEqual([...row],[true,"Different career","Governor","Different career"]);
});
test("quota rejection keeps the pending import and explicitly warns before replacement",()=>{
 const g=newGame("OH","D",42);
 const row=g.run(`render=()=>{};MN.ask="imp";MN.v="ask";MN.txt=saveText();G.me.nm="Still live";
 localStorage.setItem=()=>{throw Error("quota")};askSave();
 const warning=askH();const pending=!!MN.txt;askCancel();
 [G.me.nm,pending,warning,!!MN.saveError]`);
 assert.equal(row[0],"Still live");assert.equal(row[1],true);assert.match(row[2],/role="alert">Save failed/);assert.equal(row[3],false);
});
