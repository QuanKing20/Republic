// Loads the game's browser scripts into an isolated Node context with a fake DOM.
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const ORDER = ["util", "pack", "data", "mapdata", "helpers", "parser", "policy", "economy", "econ","macro","fiscal","justice", "energy", "politics", "congress", "calendar", "office", "alliance", "sim", "art", "look","paint","pface", "beliefs", "world", "mind", "campaign", "contest", "career","candidacy", "exec", "courts", "ui", "drafting", "screens", "hq", "nightview", "story", "stories", "govui", "econui","justui", "storyui", "grassroots","crew","projects","energyui","foreign","polling", "pollwatch", "help","encyc","almanac","natview", "scenes", "menu", "legview", "exdesk", "exview", "raceview", "deskview", "save-store", "save-browser"];
function load(skip) {
  const store = {}, els = {};
  const el = id => els[id] || (els[id] = { id, value: "", innerHTML: "", style: {} });
  const ctx = vm.createContext({
    document: { getElementById: el }, console, Date, Math, JSON,
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
  });
  const skipSet = new Set(Array.isArray(skip) ? skip : []);
  for (const f of ORDER) if (!skipSet.has(f)) vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "src", f + ".js"), "utf8"), ctx, { filename: f + ".js" });
  // QA code is trusted; separately bound JSON data must never become executable source.
  function run(code,data) {
    if(arguments.length===1)return vm.runInContext(code,ctx);
    if(Object.hasOwn(ctx,"__qaData"))throw Error("Nested QA data binding");
    const json=JSON.stringify(data);if(typeof json!=="string")throw Error("QA binding must be JSON data");
    ctx.__qaData=JSON.parse(json);
    try{return vm.runInContext(code,ctx)}finally{delete ctx.__qaData}
  }
  run('$("st").value="OH"');
  return { ctx, run, els, store, el };
}
function newGame(st = "OH", pt = "D", seed = 42, skip) {
  const g = load(skip);
  g.el("st").value = st; g.el("pt").value = pt; g.el("sd").value = String(seed);
  g.el("nm").value = "Tester"; g.el("ix").value = pt === "D" ? "-45" : "45";
  g.run("newGame()");
  return g;
}
module.exports = { load, newGame };
