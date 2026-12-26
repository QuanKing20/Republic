"use strict";
// Real game states for the visual audit, produced by the game's own engine with pinned seeds (same technique as decision-fold and campaign-shots).
// A scenario is {id, setup(): runs inside the page}. They only read or advance the game through its public functions; no state is invented.
const BOOT = () => {
  newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.plat = ["edu", "hlt"]; for (let i = 0; i < 5; i++) tick(1); G.en = null; PRO = null; HLP = 0; MNU = 0;
};
const CITIZEN = () => {
  newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "citizen" });
  G.intro = 0; G.plat = ["edu", "hlt"]; for (let i = 0; i < 3; i++) tick(1); G.en = null; PRO = null; HLP = 0; MNU = 0;
};
const TAB = name => { G.inbox = []; tab = name; render(); };
const DECISION = () => {
  G.inbox = []; G.cap = 4; if (!G.ex) exInit();
  const m = members("SH").find(x => !x.P) || members("SH")[0];
  G.sx.st = (G.sx.st || []).filter(s => s.sc !== G.home);
  STY.tst = { gap: 2, scan: () => [], ask: () => ({ t: "Fund the bridge repair", body: "The county needs an answer before the deck reopens.", why: "The bridge carries the school route and the state inspection expires this quarter.", dl: 2, opts: [{ id: "a", l: "Release the highway funds (1 slot)" }, { id: "b", l: "Ask the county to bond the work (1 slot)" }, { id: "c", l: "Refer it to the congressional delegation", lock: "the delegation has no line item" }, { id: "d", l: "Decline to act" }] }), act: () => "The money was released and the work began.", auto: () => "quiet" };
  const s = sxMake("tst", G.home, { p: { k: "p", id: m.id } }, {}, "The deck has been closed for inspection."); s.t = "The Maple Street bridge"; sxAsk(s, 0); tab = "Stories"; render();
};
const PETITION = () => { G.inbox = []; G.cap = 4; G.me.gr = G.me.gr || {}; G.me.gr.sig = 110; const s = STY.grd.mk(); sxAsk(s, 0); tab = "Stories"; render(); };
const DRAFT = () => {
  G.inbox = [];
  TTL = "Classroom Capacity Act of the Current Session"; TXT = "Spend $200 million on education. Raise the minimum wage by $1."; DR = null; DRC = 0; DFID = 1; TTLX = 0;
  G.drafts = [
    { id: 1, t: "Classroom Capacity Act of the Current Session", x: TXT, ch: "SH", q: G.n.q - 2 },
    { id: 2, t: "Rural Transit Authority Act", x: "Spend $40 million on infrastructure.", ch: "SH", q: G.n.q - 1 }
  ];
  tab = "Draft"; render();
};
const LAWS = () => {
  const h = G.S[G.home];
  const mk = (text, title) => { const pr = parse(text, h, false); if (pr.bad.length) return; enact(h, { p: pr.P, dl: 0 }, title, G.n.q - 3); };
  mk("Spend $200 million on education. Raise the minimum wage by $1.", "Classroom Capacity and Wage Act");
  mk("Raise the income tax by 1 point on incomes over $200,000. Spend $150 million on healthcare.", "Fair Share Health Act");
  mk("Cap rent increases at 3%.", "Tenant Stability Act");
  G.inbox = []; tab = "Laws"; render();
};
const NIGHT = () => { G.me.gr = { sig: 10000 }; G.cash = 120; const r = render; render = function () { }; setRun("seat"); campElection(G.camp.yr, [], 0); render = r; tab = "Elections"; render(); };
const RESULT = () => { G.me.gr = { sig: 10000 }; G.cash = 120; const r = render; render = function () { }; setRun("seat"); campElection(G.camp.yr, [], 0); G.en.seen = 1; render = r; tab = "Elections"; render(); };

const SCENARIOS = [
  { id: "office", boot: BOOT, setup: TAB, arg: "Office", note: "the Office screen of a state legislator" },
  { id: "stories", boot: BOOT, setup: TAB, arg: "Stories", note: "Stories with whatever the pinned seed has produced" },
  { id: "decision", boot: BOOT, setup: DECISION, critical: "main.view .case .dec button", note: "a story file that needs a decision (the owner's footer-obscured case)" },
  { id: "elections", boot: BOOT, setup: TAB, arg: "Elections", note: "Elections tab: office cards (State Senate, Not running)" },
  { id: "people", boot: BOOT, setup: TAB, arg: "People", note: "People and Institutions" },
  { id: "draft", boot: BOOT, setup: DRAFT, note: "Draft desk with two saved drafts" },
  { id: "laws", boot: BOOT, setup: LAWS, note: "Laws register with three state laws" },
  { id: "legislature", boot: BOOT, setup: TAB, arg: "Legislature", note: "Legislature" },
  { id: "night", boot: BOOT, setup: NIGHT, note: "election night" },
  { id: "result", boot: BOOT, setup: RESULT, note: "official result" },
  { id: "petition", boot: CITIZEN, setup: PETITION, critical: "main.view .case .dec button", note: "citizen with 110 of 100 signatures: the Gathering signatures file the owner reported duplicated" },
  { id: "citizen-stories", boot: CITIZEN, setup: TAB, arg: "Stories", note: "citizen start, Stories (Gathering signatures)" },
  { id: "citizen-elections", boot: CITIZEN, setup: TAB, arg: "Elections", note: "citizen start, Elections (ballot access)" },
];
module.exports = { SCENARIOS, BOOT };
