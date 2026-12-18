"use strict";
const test=require("node:test"), assert=require("node:assert/strict");
const {DesktopBot}=require("../tools/qa/play/desktop-bot");
for(const [office,choice,expected] of [[3,"SH","SS"],[4,"SH","USH"],[5,"SS","USS"],[1,"SS","SS"],[2,"USS","USS"],[-1,"SH","SH"]]){
 test("desktop filing matches rendered Draft for office "+office,()=>{
  const bot=new DesktopBot({st:"NV",pt:"D",sd:391057});
  const g=bot.g;
  // Controlled jurisdiction only. Empty text cannot submit a valid bill.
  g.run("G.off=__qaData.office;ICH=__qaData.choice",{office,choice});
  const actual=g.run("vD();ICH");
  assert.equal(actual,expected);
  g.run("ICH=__qaData",choice);
  assert.equal(bot.file(""),false);assert.equal(g.run("ICH"),actual);
  assert.deepEqual(bot.errors,[]);
 });
}
