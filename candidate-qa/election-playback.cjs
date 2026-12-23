"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const source=fs.readFileSync(path.join(process.argv[2]||"desktop-preview","src/career.js"),"utf8");
const s=source.slice(source.indexOf("// Playback state")>=0?source.indexOf("// Playback state"):source.indexOf("function enSkip()"),source.indexOf("// ---- calendar entries for an active campaign"));
const check=new Function("assert",`
let G={en:{fr:[1,2,3,4],t:1,seen:0}},ST={rm:0,fx:1},tab="",document={hidden:false},callback,paints=0;
function setInterval(f){callback=f;return f}
function clearInterval(f){if(callback===f)callback=null}
function render(){paints++}
`+s+`
const snapshot=JSON.stringify(G);enTimer();callback();
assert.equal(JSON.stringify(G),snapshot,"automatic report changed save");
assert.equal(electionReportCursor(G.en),2);assert.equal(paints,1);
document.hidden=true;callback();assert.equal(paints,1);document.hidden=false;
electionReportStep();assert.equal(G.en.t,3);
const late=callback;G.en={fr:[1,2],t:0,seen:0};enTimer();late();
assert.equal(electionReportCursor(G.en),0);callback();assert.equal(electionReportCursor(G.en),1);
callback();assert.equal(electionReportCursor(G.en),2);assert.equal(G.en.t,0);assert.equal(callback,null);
enClose();assert.equal(G.en.seen,1);assert.equal(G.en.t,2);
G.en={fr:[1,2],t:0,seen:0};ST.rm=1;enTimer();assert.equal(callback,null);
electionReportStep();assert.equal(G.en.t,1);enSkip();assert.equal(G.en.t,99);
ST.rm=0;enTimer();assert.equal(callback,null);
`);
check(assert);console.log("PASS automatic playback, hidden tab, manual progress, new election, finish, reduced motion, skip");
