// htmlToText replaces regex chains that left tags behind after one pass and decoded entities twice (CodeQL js/incomplete-multi-character-sanitization, js/double-escaping).
const test = require("node:test"), assert = require("node:assert/strict");
const { htmlToText } = require("../tools/qa/html-text.js");
test("tags become separators and text is kept; script and style vanish with their content", () => {
  assert.equal(htmlToText("<p>one</p><b>two</b>", { sep: "|" }), "|one||two|");
  assert.equal(htmlToText("a<script>var x='<b>';</script>b<style>p{}</style>c", { sep: "" }), "abc");
  assert.equal(htmlToText("a<SCRIPT type=x>1</SCRIPT >b", { sep: "" }), "ab", "case and attributes do not hide an element");
});
test("nested or split tags are scanned once, character by character: every tag the scanner sees is removed whole", () => {
  const t = (x, o = { sep: "" }) => htmlToText(x, o);
  assert.equal(t("<scr<script>ipt>alert(1)</scr</script>ipt>"), "ipt>alert(1)ipt>", "the first tag runs from the first < to the first >; a regex chain would have rebuilt <script> here");
  assert.equal(t("<<b>b>x"), "<b>x", "the output is text: a leftover < is kept as a character (this helper is for lint, never for making markup safe)");
  assert.equal(t("<img src=x onerror=alert(1)//"), "<img src=x onerror=alert(1)//", "an unterminated tag is text, not a tag");
  assert.equal(t("1 < 2 and 3 > 2"), "1 < 2 and 3 > 2", "a lone < is text");
});
test("entities are decoded once: &amp;quot; is the text &quot;, never a quote mark", () => {
  assert.equal(htmlToText("&amp;quot;", { sep: "" }), "&quot;");
  assert.equal(htmlToText("Fish &amp; Chips &#39;n&#39; &quot;peas&quot;", { sep: "" }), "Fish & Chips 'n' \"peas\"");
  assert.equal(htmlToText("&amp;amp;", { sep: "" }), "&amp;");
});
test("elements named in gone are replaced by a gap; squash collapses white space", () => {
  assert.equal(htmlToText("a<svg><g>x</g></svg>b", { gone: ["svg"], gap: " ", squash: true }), "a b");
  assert.equal(htmlToText("<p>a</p>\n\n<p>b</p>", { squash: true }), "a b");
});
test("keepTags leaves other markup exactly as written while still dropping script", () => {
  assert.equal(htmlToText('<p title="undefined">a</p><script>NaN</script>', { keepTags: true, decode: false }), '<p title="undefined">a</p>');
});
test("unterminated tags and empty input do not hang or throw", () => {
  assert.equal(htmlToText(""), "");
  assert.equal(htmlToText("abc <div", { sep: "" }), "abc <div");
  assert.equal(htmlToText("<script>never closed", { sep: "" }), "");
});
