"use strict";
// People added to the cast later (docs/PORTRAITS-FORTY-NEW-PEOPLE.md) belong to careers begun with them. Every other career keeps exactly the catalog and the faces it had.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js"), flags = require("../tools/casting/flags.js");
// Stand-ins: forty catalog entries spread over the looks of each kind. Only the catalog is used here, never a picture.
const ADD = `for(const g of [0,2]){const A=PFL.filter(e=>e.g===g&&!PF_OUT.has(e.i));for(let i=0;i<20;i++){const e={...A[Math.floor((i+.5)*A.length/20)],i:"extra"+g+"_"+i,b:[0,1,2,3,4,5,6],n:7};PF_MORE.push(e);naOnly.add(e.i);naAll.add(e.i)}}`;
const start = more => { const run = runtime(ROOT, flags); run("render=()=>{}"); if (more) run("if(!PF_MORE.length){" + ADD + "}"); return run; };
const begin = (run, st, sd) => run(`startFresh();newGame({st:"${st}",pt:"D",sd:${sd},nm:"Dana Whitfield",start:"office",age:40,se:"comp"});G.intro=0;MN.on=0;G.inbox=[]`);
const go = (run, n) => run(`for(let i=0;i<${n};i++){G.mm=[];if(G.en)enClose();G.inbox=[];tick(1)}`);
const faces = run => JSON.parse(run("JSON.stringify(G.cast.f)")), lib = run => JSON.parse(run(`JSON.stringify([PFL.length,PFL.filter(e=>/^extra/.test(e.i)).length])`));

test("a career begun with the new people can use them, and keeps its faces through a save", () => {
  const run = start(true); begin(run, "OH", 5);
  assert.equal(run("G.cast.more"), 1); assert.deepEqual(lib(run)[1], 40); go(run, 12);
  assert.ok(Object.values(faces(run)).some(f => /^extra/.test(f)), "somebody new is in the story");
  const was = faces(run), text = run("saveText()"), other = start(true);
  other(`loadText(${JSON.stringify(text)})`); assert.deepEqual(faces(other), was); assert.equal(lib(other)[1], 40);
});

test("a career begun before them never sees them, whatever was open just before", () => {
  const old = start(false); old("PF_MORE.length=0"); begin(old, "GA", 3);
  go(old, 8); const text = old("saveText()"), size = old("PFL.length"); go(old, 8); const want = faces(old);
  const run = start(true); begin(run, "OH", 5); go(run, 2); assert.equal(lib(run)[1], 40);
  run(`loadText(${JSON.stringify(text)})`); assert.equal(run("G.cast.more"), undefined); assert.deepEqual(lib(run), [size, 0]);
  go(run, 8); assert.deepEqual(faces(run), want, "the next two years hand out the same faces as before");
});

test("the setup screen offers them, and they have no older painting to switch back to", () => {
  const run = start(true); run("startFresh()"); assert.equal(lib(run)[1], 40);
  const src = () => run(`/src="([^"]+)"/.exec(pfThumb(pfKnown("extra0_3"),44,640))[1]`);
  assert.match(src(), /^assets\/portraits-new\/extra0_3c\.webp$/); run("ST.pst='old'"); assert.match(src(), /^assets\/portraits-new\/extra0_3c\.webp$/);
});
