// Save packing hardening (BL-040 follow-up). The first codec accepted extra bytes after a valid payload and
// trusted the length in the header; these tests exercise the refusals a damaged or hostile save must hit, and
// prove the exact bytes of a long Unicode career survive. Each test can fail.
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./harness.js");

const game = () => { const g = newGame("OH", "D", 41); g.run("render=function(){}"); return g; };
const pack = (g, s) => g.run("packText")(s);
const unpack = (g, s) => g.run("unpackText")(s);

test("long Unicode text round-trips exactly, including astral pairs, combining marks, RTL and lone surrogates", () => {
  const g = game();
  const chunk = [
    "Ångström — “curly” ‘quotes’ … ellipsis",
    "مرحبا بالعالم", "שלום עולם", "नमस्ते दुनिया", "こんにちは世界", "你好，世界",
    "e\u0301\u0327 combining", "👩🏽‍⚖️ family 👨‍👩‍👧‍👦 flags 🇺🇸🇩🇪",
    "\uD83D\uDE00".repeat(3), // valid surrogate pair
    "lone:\uD800:\uDFFF:", // not valid text, but a JS string must still survive
    "tab\tnewline\nreturn\rcr",
  ].join(" | ");
  const s = JSON.stringify({ career: Array.from({ length: 9000 }, (_, i) => ({ i, note: chunk, p: i % 2 ? "D" : "R" })) });
  assert.ok(s.length > 1e6, "sample is at least a megabyte: " + s.length);
  const packed = pack(g, s);
  assert.match(packed, /^RPP1:/, "the codec packed the sample");
  assert.equal(unpack(g, packed), s, "every code unit survives, including lone surrogates");
  // A second pack of the decoded text must produce the same text: packing is deterministic and canonical.
  assert.equal(pack(g, unpack(g, packed)), packed, "repacking decoded text gives identical output");
});

test("seeded randomized round trips (Unicode JSON of many shapes)", () => {
  const g = game();
  let seed = 0x5eed1234;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const pick = a => a[Math.floor(rnd() * a.length)];
  const words = ["schools", "budget", "José", "Núñez", "محكمة", "法院", "👩🏽‍⚖️", "caucus", "…", "“deal”"];
  let packedCount = 0;
  for (let n = 0; n < 60; n++) {
    const len = 200 + Math.floor(rnd() * 6000);
    const rows = [];
    for (let i = 0; i < len; i++) {
      rows.push({
        id: i, // repeated keys and small numbers are what real saves look like
        nm: pick(words) + " " + Math.floor(rnd() * 1000),
        v: rnd() < 0.5 ? 1 : 0,
        note: Array.from({ length: 1 + Math.floor(rnd() * 6) }, () => pick(words)).join(" "),
        f: Math.round(rnd() * 1e6) / 1e5,
      });
    }
    const s = JSON.stringify({ rows });
    const packed = pack(g, s);
    if (packed) {
      packedCount++;
      assert.match(packed, /^RPP1:/);
      assert.equal(unpack(g, packed), s, `random sample ${n} (${s.length} chars) round-trips`);
    } else {
      // When packing would not shrink a sample, the caller stores plain text: that is the documented contract.
      assert.equal(unpack(g, s), s, `unpacked plain sample ${n} is untouched`);
    }
  }
  assert.ok(packedCount >= 50, `most random realistic samples are worth packing (${packedCount}/60)`);
});

test("a valid save with data appended is refused, not silently accepted", () => {
  const g = game();
  const src = "{\"people\":[" + "{\"nm\":\"Member\",\"v\":1},".repeat(5000) + "{}]}";
  const packed = pack(g, src);
  assert.match(packed, /^RPP1:/);
  assert.equal(unpack(g, packed), src, "the untouched save still loads");
  const cases = {
    "five ASCII characters": packed + "AAAAA",
    "one NUL character": packed + "\u0000",
    "one space": packed + " ",
    "eight arbitrary characters": packed + "abcdefgh",
    "a second packed save": packed + packed,
  };
  for (const [what, bad] of Object.entries(cases)) assert.equal(unpack(g, bad), null, `${what} appended is refused`);
  // Appending bytes *inside* the payload then re-encoding it must also be refused (the reviewer's second case).
  const bytes = g.run(`(()=>{const p=pkUn15(__qaData.v0);const b=new Uint8Array(p.length+8);b.set(p);b.set([9,9,9,9,9,9,9,9],p.length);return Array.from(b)})()`, { v0: packed.slice(5) });
  const reencoded = g.run(`(b)=>PK_PREFIX+pk15(Uint8Array.from(b))`)(bytes);
  assert.match(reencoded, /^RPP1:/);
  assert.equal(unpack(g, reencoded), null, "extra bytes inside the payload are refused");
});

test("malformed headers are refused without throwing", () => {
  const g = game();
  const bad = [
    "RPP1:", "RPP1:?", "RPP1:!!!!", "RPP1:\u0000", "RPP1:\u007f", "RPP1:AAAA",
    "RPP1:" + "\u0000".repeat(2),
  ];
  for (const s of bad) assert.equal(unpack(g, s), null, `refused: ${JSON.stringify(s)}`);
  // Text that is not ours at all is not a damaged save: it is passed through so plain JSON and older formats
  // reach loadText, which validates the game itself.
  assert.equal(unpack(g, "rpp1:abcdef"), "rpp1:abcdef");
  assert.equal(unpack(g, "RPP2:abcdef"), "RPP2:abcdef");
  assert.equal(unpack(g, null), null, "null is refused");
  assert.equal(unpack(g, 42), null, "a non-string is refused");
  // A plain JSON save has no prefix and is passed through untouched (exports and older saves).
  assert.equal(unpack(g, '{"G":{}}'), '{"G":{}}');
});

test("truncation at every boundary is refused and never returns partial data", () => {
  const g = game();
  const src = JSON.stringify({ d: "abcd".repeat(4000), u: "😀é".repeat(900) });
  const packed = pack(g, src);
  assert.ok(packed.length > 100, "sample packed: " + packed.length);
  const cuts = new Set([5, 6, 7, 8, 9, 10, 11, 12, 13, packed.length - 2, packed.length - 1,
    Math.floor(packed.length / 2), Math.floor(packed.length * 0.9)]);
  for (let i = 5; i < packed.length; i += Math.max(1, Math.floor(packed.length / 40))) cuts.add(i);
  for (const cut of cuts) {
    if (cut >= packed.length) continue;
    assert.equal(unpack(g, packed.slice(0, cut)), null, `truncated to ${cut} characters is refused`);
  }
});

test("a header claiming a huge size cannot make the decoder allocate it", () => {
  const g = game();
  // 24 bytes of stream claiming a 90 MB original: the ratio bound must reject it before any allocation.
  const bomb = (len, tokens) => {
    const b = new Uint8Array(8 + tokens.length);
    b[0] = len & 255; b[1] = (len >>> 8) & 255; b[2] = (len >>> 16) & 255; b[3] = (len >>> 24) & 255;
    b.set(tokens, 8);
    return g.run("pk15")(b);
  };
  const t0 = Date.now();
  const hostile = [
    bomb(90000000, [255, 254, 255, 0, 0, 0, 0, 0]), // claims 90 MB from 16 bytes
    bomb(2147483647, [255, 254, 255, 0]), // past the hard ceiling
    bomb(0xffffffff, []),
    bomb(5000000, [255]), // 5 MB from one byte
    bomb(100000000, [255, 254, 255, 0]),
  ];
  for (const h of hostile) {
    const stored = "RPP1:" + h;
    assert.equal(unpack(g, stored), null, "hostile length is refused");
  }
  const ms = Date.now() - t0;
  assert.ok(ms < 100, `refusals are cheap (${ms} ms for five hostile headers)`);
  // The claim validator is exposed so the bound itself is testable, not just its effect.
  const b = g.run(`(()=>{const b=new Uint8Array(8);b[0]=0xff;b[1]=0xff;b[2]=0xff;b[3]=0x7f;return Array.from(b)})()`);
  assert.equal(g.run("pkClaim")(b, 11), null, "an impossible expansion is rejected by the validator");
});

test("every packed save is canonical: no accepted stream carries unused bytes", () => {
  const g = game();
  const shapes = [
    "a".repeat(3000),
    JSON.stringify(Array.from({ length: 300 }, (_, i) => ({ i, k: "help" }))),
    "😀".repeat(1200),
    "x".repeat(1024),
  ];
  for (const s of shapes) {
    const packed = pack(g, s);
    assert.ok(packed, "sample packed");
    const payload = packed.slice(5);
    const bytes = g.run("pkUn15")(payload);
    assert.ok(g.run("pkClaim")(Array.from(bytes), payload.length), "claim accepts the canonical stream");
    // A decoded byte beyond the token stream is only ever padding, and padding is zero. A nonzero byte is data
    // that nobody wrote, so it is refused.
    const oneMore = new Uint8Array(bytes.length + 1);
    oneMore.set(bytes); oneMore[bytes.length] = 65;
    assert.equal(unpack(g, "RPP1:" + g.run("pk15")(oneMore)), null, "a byte after the token stream is refused");
    // The declared length must agree with the stream: lengthening the header must not extend the game.
    const lie = Array.from(bytes); lie[0] = (lie[0] + 1) & 255;
    assert.equal(unpack(g, "RPP1:" + g.run("pk15")(Uint8Array.from(lie))), null, "a lengthened header fails the checksum");
  }
});

test("a save written by the first packed build still loads", () => {
  const g = game();
  // Produced by src/pack.js as shipped in e16c725 (before the canonical-stream check). Later versions must keep
  // reading it: players already have these saves.
  const OLD = "RPP1:ႃ䀀Ɂ⫬ࠃ沉汄㨱ᢖ\b丌囷ͣᒈt孻ᄷᭈ䝀Ȥ୳ҁ⓪椀㴑ଈ丄⎢ဂႈ塄焢ᴛ䄟▀、窣㶴䂄⡥㘶ÀϪ⁀ú環D湯㨲䢎䑀ؒΛי䩀眀㤴崝ಭ戆ဃ撁棐攠㌴䀜乮䈇̋ඬÊ搠ㄺ婛ಀȢ愓ᦥ壘攈㤑຀态ȇ⌫态桀景㤐ᡈḎ♖ୠࠁᇼ\u001b缀䗿䀴ヿ瀍࿸͇縁冲h摏倀";
  const text = JSON.stringify({ v: 11, people: [{ nm: "Ana Ruiz", p: "D", q: 7 }, { nm: "Tom Bell", p: "R", q: 7 }], note: "a save written by the first packed build", filler: "filler text for a real save ".repeat(60) });
  assert.match(OLD, /^RPP1:/);
  assert.equal(unpack(g, OLD), text, "the older packed value decodes to exactly the text it was written from");
});


test("compression match dictionary stays bounded across long and short saves", () => {
 const g=game();
 for(const n of [30000,250,75000,400]){
  const s=JSON.stringify(Array.from({length:n},(_,i)=>({id:i,name:"José "+(i%147),note:"district committee record "+(i%11)})));
  const p=pack(g,s);assert.ok(p);assert.equal(unpack(g,p),s);assert.equal(pack(g,s),p);
  assert.equal(g.run("PK_SCR.prev.byteLength"),262144);assert.equal(g.run("PK_SCR.head.byteLength"),262144);
 }
});
