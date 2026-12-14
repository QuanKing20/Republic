"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const {packText,unpackText}=vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../src/pack.js"),"utf8")+";({packText,unpackText})");
test("read a frozen #235 RPP1 sample and repack without changing its text",()=>{
  const old=Buffer.from("UgBQAFAAMQA6AAVcAAA4HHlDA1CJbPBKbWE2OBkARyQlIksTpFmHAXIokDKgOIASDgLdJZZvMhcALiEQ21utLUcXAyCUFdpAdG+3NBt+xEXgDzcBBHj8ISECAX//QnRA/3MdcPgfTwcDfv9T6QDAf3Y6HViJHAB6","base64").toString("utf16le");
  const txt=JSON.stringify({example:"Rivière — 任務. Committee motion. ".repeat(70)});
  assert.equal(unpackText(old),txt);
  const packed=packText(txt);
  assert.ok(packed.startsWith("RPP1:"));
  assert.equal(unpackText(packed),txt);
});
test("four-byte matching stays exact at ring and partial-prefix boundaries",()=>{
  const base="aabc".repeat(33000);
  for(const length of [1024,65534,65535,65536,65537,131071]){
    const txt=base.slice(0,length-4)+"aabz";
    const packed=packText(txt);
    assert.ok(packed.startsWith("RPP1:"));
    assert.equal(unpackText(packed),txt);
  }
});
