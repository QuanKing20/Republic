"use strict";
// Briefing previews are pasted into Markdown tables. They must stay one cell and must not autolink or notify.
const test = require("node:test");
const assert = require("node:assert/strict");
const { cell, taskPreview, taskRow, encodeMarkdown } = require("../tools/dev/bench-brief.js");

test("every Markdown-significant, notification and autolink character is encoded", () => {
  assert.equal(cell("a|b"), "a&#124;b");
  assert.equal(cell("src/a|b.js"), "src&#47;a&#124;b.js");
  assert.equal(encodeMarkdown("@x #1"), "&#64;x &#35;1");
  assert.equal(taskPreview("see https://example.com/a"), "see https&#58;&#47;&#47;example.com&#47;a");
  assert.equal(taskPreview('say "hi" & <tag> `code` *em* [x](y)'), "say &#34;hi&#34; &#38; &#60;tag&#62; &#96;code&#96; &#42;em&#42; &#91;x&#93;&#40;y&#41;");
  assert.equal(taskPreview("a\\b ~c~ _d_"), "a&#92;b &#126;c&#126; &#95;d&#95;");
});

test("the preview clips by code point before encoding and never splits a surrogate pair", () => {
  assert.equal(taskPreview("a".repeat(72) + "tail"), "a".repeat(72));
  assert.equal(taskPreview("a".repeat(71) + "😀tail"), "a".repeat(71) + "&#128512;");
  const preview = taskPreview("😀".repeat(80));
  assert.ok(!/[\uD800-\uDFFF]/.test(preview), "an unpaired surrogate survived the clip");
  assert.equal(preview, "&#128512;".repeat(72));
});

test("CR and LF are flattened and never break a table row", () => {
  const preview = taskPreview("first\r\nsecond");
  assert.ok(!/[\r\n]/.test(preview), "a raw line break survived");
  assert.equal(preview, "first  second");
  const row = taskRow({ subject: "fix\r\nnow | @bob", expected: ["src/a|b.js"], got: ["src/c.js", "@x"], recall: 1 });
  assert.equal((row.match(/\|/g) || []).length, 5, "a pipe split the Markdown row into extra cells");
  assert.ok(!/[\r\n]/.test(row), "a line break split the Markdown row");
  assert.ok(!row.includes("@bob") && !row.includes("@x"), "a mention was left raw");
  assert.doesNotMatch(row, /(?:^|\s)#\d/, "a raw hash token was left in the row");
  assert.ok(!row.includes("://"), "a raw URL was left in the row");
  assert.ok(row.includes("src&#47;a&#124;b.js") && row.includes("src&#47;c.js"), "a file path was not encoded");
  assert.equal(row, "| fix  now &#124; &#64;bob | src&#47;a&#124;b.js | src&#47;c.js, &#64;x | 100&#37; |");
});
