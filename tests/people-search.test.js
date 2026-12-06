// The People directory filters its shortlist in place while typing; a keystroke must never rebuild the page, because that
// loses focus, scroll position and any dossier the player has open (M12/M16 interaction rules).
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");
function begin() {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:3,se:"comp",nm:"Search Tester",ix:-40,start:"legislator",pri:["edu","hlt"]})');
  g.run("render=function(){}");
  return g;
}

test("typing in the People search updates the shortlist in place, not by re-rendering", () => {
  const g = begin();
  const html = g.run("tab='People';vPc()");
  assert.match(html, /id="people-search"/);
  assert.match(html, /oninput="peopleSet\(\)"/, "typing must call the in-place filter");
  assert.doesNotMatch(html, /id="people-search"[^>]*onchange="render\(\)"/, "the search field must not rebuild the page");
  assert.match(html, /onkeydown="if\(event\.key==='Enter'\)\{PQ=this\.value;render\(\)\}"/, "Enter still searches every colleague");
  assert.match(html, /id="people-cards"/, "the shortlist has a container the filter can address");
  assert.match(html, /id="people-count"/);
  assert.match(html, /id="people-hint" hidden/);
});

test("the filter selects use the same in-place update, and the cards carry the data it reads", () => {
  const g = begin();
  const html = g.run("tab='People';vPc()");
  assert.match(html, /id="people-party"[^>]*onchange="PPF=this\.value;peopleSet\(\)"/);
  assert.match(html, /id="people-trust"[^>]*onchange="PRF=this\.value;peopleSet\(\)"/);
  assert.match(html, /id="people-sort"[^>]*onchange="PSORT=this\.value;render\(\)"/, "sorting changes order, so it may re-render");
  assert.match(html, /data-party="[DRI]"/);
  assert.match(html, /data-trust="(friendly|neutral|wary)"/);
  assert.equal(g.run("typeof peopleSet"), "function");
});

test("peopleSet leaves the page alone when the directory is not open", () => {
  const g = begin();
  assert.equal(g.run("(()=>{try{peopleSet();return 'ok'}catch(e){return 'threw:'+e.message}})()"), "ok", "no DOM means nothing to update, not a crash");
});

test("a filtered-out card is really hidden, not just marked", () => {
  // The card classes set their own display, which overrides the user-agent [hidden] rule; without this the shortlist
  // keeps showing everyone while the count says otherwise (seen in the 1440 px screenshot).
  const css = require("fs").readFileSync(require("path").join(__dirname, "..", "src", "ui3.css"), "utf8");
  assert.match(css, /\.person-card\[hidden\]\{display:none!important\}/);
});
