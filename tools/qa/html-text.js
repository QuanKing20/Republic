"use strict";
// The visible text of a piece of the game's HTML, for lint and diagnostics (never used to make anything safe to display).
// A small scanner instead of chained regular expressions: a regex that deletes `<script>…</script>` or `<…>` in one pass leaves
// `<scr<script>ipt>` behind as a new tag once the inner one is gone (CodeQL js/incomplete-multi-character-sanitization), and
// decoding `&amp;` before `&quot;` turns `&amp;quot;` into a quote (js/double-escaping). Here every character is looked at once.
const NAME = /^[a-zA-Z][a-zA-Z0-9-]*/;
const ENT = { "&amp;": "&", "&#39;": "'", "&quot;": '"' };

/**
 * opts.drop: element names whose whole content is removed (default script and style)
 * opts.keep: element names replaced by `opts.gap` and removed with their content (e.g. svg)
 * opts.sep: what each remaining tag becomes (default a space); opts.gap: what a kept-out element becomes (default sep)
 * opts.keepTags: leave every other tag in the output as written (only the dropped elements go)
 * opts.decode: decode &amp; &#39; &quot; in one pass (default true); opts.squash: collapse whitespace (default false)
 */
function htmlToText(html, opts = {}) {
  const s = String(html), drop = new Set(opts.drop || ["script", "style"]), gone = new Set(opts.gone || []);
  const sep = opts.sep === undefined ? " " : opts.sep, gap = opts.gap === undefined ? sep : opts.gap;
  let out = "", i = 0;
  while (i < s.length) {
    const lt = s.indexOf("<", i);
    if (lt < 0) { out += s.slice(i); break; }
    out += s.slice(i, lt);
    const nx = s[lt + 1], m = nx === "/" ? NAME.exec(s.slice(lt + 2, lt + 40)) : NAME.exec(s.slice(lt + 1, lt + 40));
    if (!(m || nx === "!" || nx === "/")) { out += "<"; i = lt + 1; continue; } // a lone "<" is text
    const gt = s.indexOf(">", lt + 1);
    if (gt < 0) { out += s.slice(lt); break; } // an unterminated tag: nothing after it is a tag
    const name = m ? m[0].toLowerCase() : "", closing = nx === "/";
    if (!closing && m && (drop.has(name) || gone.has(name)) && s[gt - 1] !== "/") {
      const lower = s.toLowerCase(), end = lower.indexOf("</" + name, gt + 1), close = end < 0 ? -1 : s.indexOf(">", end);
      out += drop.has(name) ? "" : gap; i = close < 0 ? s.length : close + 1; continue;
    }
    out += opts.keepTags ? s.slice(lt, gt + 1) : sep; i = gt + 1;
  }
  if (opts.decode !== false) out = out.replace(/&(?:amp|#39|quot);/g, e => ENT[e]);
  return opts.squash ? out.replace(/\s+/g, " ").trim() : out;
}
module.exports = { htmlToText };
