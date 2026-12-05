"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),{newGame}=require("./harness");
test("BL-043: rendering a witness panel never changes the bill or the saved game",()=>{
 const g=newGame("OH","D",2);
 const result=JSON.parse(g.run(`JSON.stringify((()=>{render=function(){};const b=mkB("Witness purity test",[{t:"sp",k:"edu",d:44,o:1}],G.me,h0(),G.bid++);fileBill(b,"SH",false);delete b.wit;const before=saveText(),html=witPanel(b),after=saveText();const c=witCands(b,b.ver[b.ch]||b.p);if(!c.length)throw Error("no witnesses");setWit(b.id,c[0].id);const selected=saveText(),marked=witPanel(b),unchanged=saveText()===selected;return {pure:before===after,help:html.includes("If you choose none"),selected:b.wit.includes(c[0].id),checked:marked.includes("checked onchange"),unchanged};})())`));
 assert.deepEqual(result,{pure:true,help:true,selected:true,checked:true,unchanged:true});
});

test("expired bill conversation rendering is pure; simulation clears it",()=>{
 const g=newGame("OH","D",42);
 const result=JSON.parse(g.run(`JSON.stringify((()=>{render=function(){};G.cv={mid:987654321,bid:987654321};const before=saveText(),html=convoH(),pure=saveText()===before;procTick();return {pure,empty:html==="",cleared:G.cv===null};})())`));
 assert.deepEqual(result,{pure:true,empty:true,cleared:true});
});
