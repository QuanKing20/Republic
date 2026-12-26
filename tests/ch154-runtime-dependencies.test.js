"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const {assertDependencies}=require("../desktop-preview/tools/runtime-profile/launch.cjs");
const fixture=(body,extra={})=>new Map(Object.entries({"/index.html":body,...extra}).map(([name,text])=>[name,{bytes:Buffer.from(text)}]));
test("missing local script and media refs fail even with a self-consistent manifest",()=>{
 for(const markup of ['<script src="app.js"></script>','<img src="art.webp">','<video poster="poster.webp"></video>','<source src="sound.ogg">']){
  assert.throws(()=>assertDependencies(fixture(markup)),/Unlisted index.html dependency/);
 }
});
test("linked stylesheets cannot refer to missing local image or imported stylesheet",()=>{
 const html='<link rel="stylesheet" href="src/style.css">';
 assert.throws(()=>assertDependencies(fixture(html,{"/src/style.css":'body{background:url("../art/desk.webp")}' })),/Unlisted src\/style.css dependency: \/art\/desk.webp/);
 assert.throws(()=>assertDependencies(fixture(html,{"/src/style.css":'@import "extra.css";'})),/Unlisted src\/style.css dependency: \/src\/extra.css/);
});
test("relative paths, query strings, percent encoding, data URIs and comments are handled",()=>{
 assert.doesNotThrow(()=>assertDependencies(fixture('<link href="src/style.css"><img src="art/hero%20shot.webp?rev=3"><!-- <img src="missing.webp"> -->',{
 "/src/style.css":'/* url(missing.jpg) */ @import "extra.css"; body{background:url(../art/hero%20shot.webp?rev=2)} a{mask:url(#shape)} b{background:url("data:image/svg+xml,ok")} c{background:url(https://example.com/not-local)}',
 "/src/extra.css":"","/art/hero shot.webp":""
 })));
});
