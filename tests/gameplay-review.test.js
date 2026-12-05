const test = require("node:test");
const assert = require("node:assert/strict");
const { newGame } = require("./harness.js");

test("election night describes a defeated challenger without assuming a former office", () => {
  const game = newGame("OH", "D", 8765);
  const message = game.run('G.off=-1; consq({nom:{D:G.me}}, {winner:{nm:"Taylor Xiong"}})');
  assert.match(message, /You lost/);
  assert.match(message, /next campaign/);
  assert.doesNotMatch(message, /no longer hold office/);
});

test("election-night details retain and escape the final words of a long report", () => {
  const game = newGame();
  const html = game.run(`G.en={k:"leg",title:"House election",w:"Taylor",fr:[],t:1,
    sum:[["Race factors","Incumbency. ".repeat(20)+"<Local factors>"]]}; nightH()`);
  assert.match(html, /<summary>Race factors<\/summary>/);
  assert.match(html, /&lt;Local factors&gt;/);
});

test("negotiation identifies the full bill the legislator is discussing", () => {
  const game = newGame("OH", "D", 8766);
  const html = game.run(`render=function(){}; TTL="Lakeside School Support Act"; TTLX=0;
    TXT="Spend $20 million on education."; ICH="SH"; an(); intro();
    G.cv={mid:members("SH").find(m=>!m.P).id,bid:G.bills[G.bills.length-1].id,lines:[],opts:[]};
    convoH()`);
  assert.match(html, /Lakeside School Support Act/);
});
