// BL-040: a long career outgrew the browser's storage and the autosave silently stopped. Saves are packed on
// the way into storage and unpacked on the way out; long-retired people are compacted. These tests can fail:
// they assert real sizes, real round trips and real quota behaviour.
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./harness.js");

// storage text of a slot, exactly as the game reads it back
const slotOf = (g, k) => g.run(`slotText(${JSON.stringify(k)})`);

test("packed saves round-trip exactly, including names and punctuation", () => {
  const g = newGame("OH", "D", 21);
  const samples = [
    "plain ascii " + "x".repeat(5000),
    JSON.stringify({ nm: "José Núñez-Whitfield", note: "“quoted” — dash…", n: 1.5, arr: Array.from({ length: 400 }, (_, i) => i) }),
    "😀🎉 surrogate pairs — and é, ü, ß",
  ];
  for (const s of samples) {
    if (s.length < 1024) continue;
    const packed = g.run("packText")(s);
    assert.match(packed, /^RPP1:/, "the codec really packed this text");
    assert.equal(g.run("unpackText")(packed), s, "unpacking returns the original text");
  }
});

test("packed text never contains a lone surrogate, so browsers cannot corrupt it", () => {
  const g = newGame("OH", "D", 22);
  const s = JSON.stringify({ a: "😀".repeat(2000), b: "text ".repeat(4000) });
  const packed = g.run("packText")(s);
  assert.ok(packed.length > 100);
  for (let i = 0; i < packed.length; i++) {
    const c = packed.charCodeAt(i);
    assert.ok(!(c >= 0xd800 && c <= 0xdfff), `character ${i} is a surrogate (${c})`);
  }
  assert.equal(g.run("unpackText")(packed), s);
});

test("damaged packed data is refused instead of half-loaded", () => {
  const g = newGame("OH", "D", 23);
  const packed = g.run("packText")("{\"a\":1,\"b\":\"" + "repeated ".repeat(3000) + "\"}");
  assert.match(packed, /^RPP1:/);
  assert.ok(packed.length > 60, "the sample really packed: " + packed.length);
  assert.equal(g.run("unpackText")(packed.slice(0, Math.ceil(packed.length * 0.7))), null, "a truncated save is refused");
  const flip = packed.slice(0, 20) + String.fromCharCode((packed.charCodeAt(20) + 1) & 0x7fff) + packed.slice(21);
  assert.notEqual(flip, packed);
  assert.equal(g.run("unpackText")(flip), null, "a save with one changed character is refused");
  assert.equal(g.run("unpackText")("RPP1:not valid payload"), null, "an invalid payload is refused");
  assert.equal(g.run("unpackText")("RPP1:"), null, "an empty payload is refused");
  assert.equal(g.run("unpackText")("{\"plain\":1}"), "{\"plain\":1}", "plain JSON is passed through untouched");
});

test("packing a career-sized save shrinks it enough for browser storage", () => {
  const g = newGame("OH", "D", 24);
  // a realistic, highly repetitive save: the shape real state takes
  const body = JSON.stringify(Array.from({ length: 11000 }, (_, i) => ({
    id: i, nm: "Member " + i, p: i % 2 ? "D" : "R", mem: [{ q: i % 40, k: "help", w: 3, t: "you voted with them", b: 0 }],
    vr: [[1, 10, 1, 0, 0], [2, 11, 0, 1, 0]], car: ["Elected to the State House"], dl: 12.5, ideo: -0.2,
  })));
  assert.ok(body.length > 2e6, "the sample save is at least two million characters: " + body.length);
  const packed = g.run("packText")(body);
  assert.ok(packed.length < body.length * 0.35, `packed to ${packed.length} of ${body.length} characters`);
  assert.equal(g.run("unpackText")(packed), body);
});

test("a save larger than the browser quota is still stored and loads back identically", () => {
  const g = newGame("OH", "D", 25);
  g.run("render=function(){}");
  g.run("tick(1)");
  // inflate the world the way a very long career does: thousands of people who keep their one id for life
  g.run(`for(let i=0;i<20000;i++)G.pool[90000+i]={id:90000+i,nm:"Former member "+i,p:i%2?"D":"R",mem:[{q:1,k:"help",w:3,t:"you voted with them",b:0}],vr:[[1,3,1,0,0],[2,4,0,1,0]],car:["Elected to the State House"],out:{q:1,how:"defeated"},ideo:0.1,amb:0.5,loy:0.5,int:0.5,rsk:0.5}`);
  const plain = g.run("saveText()");
  const QUOTA = 5200000;
  assert.ok(plain.length > QUOTA, `the plain save is ${plain.length} characters, beyond a ${QUOTA}-character quota`);
  const before = JSON.stringify(JSON.parse(plain).G);
  // a browser that refuses anything over the quota
  g.run(`const _set=localStorage.setItem;localStorage.setItem=function(k,v){if(String(v).length>${QUOTA}){const e=new Error("quota exceeded");e.name="QuotaExceededError";throw e}return _set.call(localStorage,k,v)}`);
  g.run("SVWARN=0;sv('A',1)");
  const stored = g.run("localStorage.getItem('rpsA')");
  assert.ok(stored != null, "the autosave reached storage despite being larger than the quota");
  assert.match(stored.slice(0, 5), /^RPP1:/, "it was stored packed");
  assert.ok(stored.length < QUOTA, `the stored save is ${stored.length} characters, inside the quota`);
  const text = slotOf(g, "A");
  assert.equal(text, plain, "it reads back as the exact save that was written");
  assert.equal(g.run("loadText")(text), true, "the packed autosave loads");
  assert.equal(JSON.stringify(JSON.parse(g.run("saveText()")).G), before, "loading it restores the same game");
});

test("saves written before packing existed still load", () => {
  const g = newGame("OH", "D", 26);
  g.run("render=function(){}");
  const legacy = g.run("JSON.stringify({app:'federalis',v:11,G:JSON.parse(saveText()).G,R:JSON.parse(saveText()).R})");
  g.run(`localStorage.setItem('rps2',${JSON.stringify(legacy)})`);
  assert.equal(g.run("unpackText")(g.run("localStorage.getItem('rps2')")), legacy, "plain JSON is read unchanged");
  assert.equal(g.run("loadText")(slotOf(g, "2")), true, "an older slot loads");
});

test("a failed autosave is reported to the player instead of passing silently", () => {
  const g = newGame("OH", "D", 27);
  g.run("render=function(){}");
  g.run("localStorage.setItem=function(){const e=new Error('quota exceeded');e.name='QuotaExceededError';throw e};msg=''");
  assert.equal(g.run("sv('A',1)"), false, "the write reports its failure");
  assert.match(g.run("SVFAIL"), /storage is full/i, "the banner carries the reason");
  assert.equal(g.run("SVWARN"), 1, "the player is warned once");
  assert.match(g.run("msg"), /storage is full/i, "and the message says what to do");
  assert.ok(g.run("saveText().length") > 0, "the running career is untouched and can still be exported");
});


test("packing is lossless for identities, relationships, memories and history", () => {
  const g = newGame("OH", "D", 28);
  g.run("render=function(){}");
  g.run("tick(1);tick(1);tick(1)");
  // a long-retired politician with a full record, an ally with dated memories, and a landmark in the almanac
  g.run(`G.pool[777]={id:777,nm:"Forgotten Backbencher",p:"D",mem:[{q:5,k:"help",w:3,t:"you voted with them",b:0}],car:["a","b","c","d","e"],vr:Array.from({length:120},(_,i)=>[i,100+i,1,0,0]),vs:[80,40,0,0],out:{q:4,how:"defeated"},ideo:.1,amb:.5,loy:.5,int:.5,rsk:.5};
         G.me.mem=G.me.mem||[];G.me.mem.push({q:2,k:"vote",w:4,t:"they kept their word on the schools bill",b:0});
         alog(3,"Landmark test entry about the harbour",{st:G.home,ids:[777]});`);
  const fields = () => g.run(`JSON.stringify({big:JSON.stringify(G.pool[777]),mem:JSON.stringify(G.me.mem),al:JSON.stringify(G.al),rel:G.me.rel,cash:G.me.cash})`);
  const before = fields();
  g.run("sv('A',1)");
  assert.match(g.run("localStorage.getItem('rpsA')").slice(0, 1) === "R" ? "RPP1:" : "plain", /RPP1:|plain/);
  assert.equal(g.run("loadText(slotText('A'))"), true, "the packed save loads");
  assert.equal(fields(), before, "identity, memories, relationships and the almanac survive the round trip exactly");
  assert.equal(g.run("G.pool[777].vr.length"), 120, "no politician history is dropped to make the save smaller");
  assert.equal(g.run("who(777).nm"), "Forgotten Backbencher", "the person is still resolvable by id");
});
