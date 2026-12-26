"use strict";
// CH151 #637: two packaged-preview save defects.
// 1. A backup import was dropped when the load screen re-rendered and replaced the file input during the read.
// 2. A failed autosave error from the previous career stayed visible after importing a replacement career.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = () => {
  const g = load();
  g.run(`newGame(${JSON.stringify({ st: "OH", pt: "D", sd: 42, nm: "Source", start: "office", age: 50 })});G.intro=0;MN.on=0;render=function(){};`);
  return g;
};
test("a valid backup import still completes when the load screen re-renders during the read", () => {
  const src = mk();
  src.run(`G.n.q=3;`);
  const text = src.run("saveText()");
  const g = load();
  g.run(`MN.on=1;MN.v="load";G=null;`);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{
    const txt=${JSON.stringify(text)};
    let read=false;
    const inp={files:[{name:"backup.json",size:txt.length}],value:"",isConnected:true};
    globalThis.FileReader=class{
      readAsText(){
        read=true;
        // The load screen re-renders: the old input leaves the DOM, then the read finishes.
        inp.isConnected=false;
        this.result=txt;
        this.onload();
      }
    };
    importSave(inp);
    return {read,hasG:typeof G!=="undefined"&&!!G,nm:G&&G.me?G.me.nm:null,q:G&&G.n?G.n.q:null,view:MN.v,err:MN.importError||""};
  })())`));
  assert.equal(r.read, true, "FileReader was called");
  assert.equal(r.hasG, true, "the import was not dropped");
  assert.equal(r.nm, "Source", "the imported career is the one in the file");
  assert.equal(r.err, "", "no import error");
});
test("a successful load clears the replaced career's autosave error", () => {
  const g = mk();
  const r = JSON.parse(g.run(`JSON.stringify((()=>{
    SB.errors.A="Save failed. The previous committed save is preserved. Export the current career or retry.";
    SVWARN=1;SVFAIL="save failed";
    const ok=loadText(saveText());
    return {ok,errA:SB.errors.A||"",svwarn:SVWARN,svfail:SVFAIL};
  })())`));
  assert.equal(r.ok, true, "the career loads");
  assert.equal(r.errA, "", "the old autosave error is gone");
  assert.equal(r.svfail, "", "the old save-failure text is gone");
  assert.equal(r.svwarn, 0, "the old save warning is gone");
});
