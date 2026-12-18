const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");

test("the Office relationship panel shows a painted face for every person it names", () => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;for(let i=0;i<5;i++)tick(1)');
  const html = g.run("officePeopleH()");
  assert.match(html, /office-person-face/, "each relationship row carries a face");
  // The game paints an <img> from the portrait library; the Node harness falls
  // back to the procedural <svg> painter, so accept either with the same class.
  assert.match(html, /<(img|svg)[^>]*class="[^"]*office-person-face/, "the face is a real rendered portrait");
  const rows = (html.match(/class="office-person"/g) || []).length;
  const faces = (html.match(/office-person-face/g) || []).length;
  assert.ok(rows > 0, "the panel lists relationships");
  assert.equal(faces, rows, "one face per listed relationship");
  assert.doesNotMatch(html, /NaN|undefined/);
  // Rendering must not create people or consume the shared random stream.
  const before = g.run("JSON.stringify([G.pool.length,Object.keys(G.S).map(k=>G.S[k].id)])");
  g.run("officePeopleH()");
  assert.equal(g.run("JSON.stringify([G.pool.length,Object.keys(G.S).map(k=>G.S[k].id)])"), before);
});
