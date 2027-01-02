const test=require("node:test"),assert=require("node:assert");
const {previewLoader}=require("../tools/qa/play/preview-load");
const load=previewLoader();
const path=require("path");
test("save card shows no approval for someone out of office",()=>{
 const g=load();
 const t=g.run(`newGame({st:"OH",pt:"D",sd:5,start:"office",se:"comp",nm:"Former Test",ix:40,pri:["edu"]});G.intro=0;
  localStorage.setItem("rpsA","{}");localStorage.setItem("rpmA",JSON.stringify({nm:"A",off:"Former official",home:"OH",when:"Q4 2028",p:"D",ap:49,ts:1}));
  slotC("A","").replace(/<[^>]*>/g," ")`);
 assert.ok(/Former official/.test(t),t);assert.ok(!/approval/.test(t),t);
});
test("the career archive no longer says Return to office",()=>{
 const fs=require("fs");const s=fs.readFileSync(path.join(__dirname,"..","desktop-preview","src","opening.js"),"utf8");
 assert.ok(!/Return to office/.test(s));assert.ok(/Your careers/.test(s));
});
test("History heading for a former official names no current job approval",()=>{
 const fs=require("fs");const s=fs.readFileSync(path.join(__dirname,"..","desktop-preview","src","elections.js"),"utf8");
 assert.ok(/You hold no office, so there is no job approval now/.test(s));
});
test("trail buttons use plain sentences, not arrows",()=>{
 const fs=require("fs");const s=fs.readFileSync(path.join(__dirname,"..","desktop-preview","src","raceview.js"),"utf8");
 assert.ok(!/Visit -> |\+\$\{[^}]*\} ground/.test(s));assert.ok(/brings reach to \$\{Math\.round/.test(s));
});
