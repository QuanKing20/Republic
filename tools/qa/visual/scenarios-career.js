"use strict";
// Career-phase scenarios for the visual audit: the governor's mansion, a House office, the Oval Office, a lost election,
// long-content stress (a long name, a long bill), a long career, a conversation, and the menu/guide overlays.
// Every state is produced by the game's own public functions (newGame, syncSeat, setExec, campElection, tab/render);
// nothing in the simulation is invented. Each boot/setup is self-contained because Playwright serialises the function
// source into the page: a closure over a module variable would arrive undefined.
const S = require("./scenarios");
const BOOT = function () {
  newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.plat = ["edu", "hlt"]; for (let i = 0; i < 5; i++) tick(1); G.en = null; PRO = null; HLP = 0; MNU = 0;
};
const MORE = [
  {
    id: "gov-office", boot: BOOT, note: "Office as governor (mansion, agencies, appointments)",
    setup: function () { G.off = 1; syncSeat(); setExec("gov", G.me); G.inbox = []; tab = "Office"; render(); },
  },
  {
    id: "gov-executive", boot: BOOT, note: "Executive workspace as governor",
    setup: function () { G.off = 1; syncSeat(); setExec("gov", G.me); G.inbox = []; tab = "Executive"; render(); },
  },
  {
    id: "gov-courts", boot: BOOT, note: "Courts workspace as governor",
    setup: function () { G.off = 1; syncSeat(); setExec("gov", G.me); G.inbox = []; tab = "Courts"; render(); },
  },
  {
    id: "gov-legislature", boot: BOOT, note: "Legislature workspace as governor (whole state)",
    setup: function () { G.off = 1; syncSeat(); setExec("gov", G.me); G.inbox = []; tab = "Legislature"; render(); },
  },
  {
    id: "house-office", boot: BOOT, note: "Office as a U.S. Representative",
    setup: function () { G.off = 4; syncSeat(); G.inbox = []; tab = "Office"; render(); },
  },
  {
    id: "house-chamber", boot: BOOT, note: "U.S. House chamber roll",
    setup: function () { G.off = 4; syncSeat(); G.inbox = []; tab = "Legislature"; CHV = "USH"; render(); },
  },
  {
    id: "house-executive", boot: BOOT, note: "Executive workspace from Congress (oversight)",
    setup: function () { G.off = 4; syncSeat(); G.inbox = []; tab = "Executive"; render(); },
  },
  {
    id: "pres-office", boot: BOOT, note: "Office as President (Oval Office)",
    setup: function () { G.off = 2; syncSeat(); setExec("pres", G.me); G.inbox = []; tab = "Office"; render(); },
  },
  {
    id: "pres-executive", boot: BOOT, note: "Executive workspace as President",
    setup: function () { G.off = 2; syncSeat(); setExec("pres", G.me); G.inbox = []; tab = "Executive"; render(); },
  },
  {
    id: "pres-courts", boot: BOOT, note: "Courts workspace as President (nominations)",
    setup: function () { G.off = 2; syncSeat(); setExec("pres", G.me); G.inbox = []; tab = "Courts"; render(); },
  },
  {
    id: "defeat-night", boot: BOOT, note: "election night after a real loss",
    setup: function () {
      newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "up", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
      G.intro = 0; G.en = null; PRO = null; HLP = 0; MNU = 0; G.me.gr = { sig: 10000 }; G.cash = 20; setRun("seat");
      const r = render; render = function () { }; campElection(G.camp.yr, [], 0); render = r;
      if (G.en) G.en.seen = 0; tab = "Elections"; render();
    },
  },
  {
    id: "defeat-result", boot: BOOT, note: "official result after a real loss",
    setup: function () {
      newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "up", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
      G.intro = 0; G.en = null; PRO = null; HLP = 0; MNU = 0; G.me.gr = { sig: 10000 }; G.cash = 20; setRun("seat");
      const r = render; render = function () { }; campElection(G.camp.yr, [], 0); render = r;
      if (G.en) G.en.seen = 1; tab = "Elections"; render();
    },
  },
  {
    id: "long-name", boot: function () {
      newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Alexandria-Catherine Montgomery-Worthington", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
      G.intro = 0; G.plat = ["edu", "hlt"]; for (let i = 0; i < 5; i++) tick(1); G.en = null; PRO = null; HLP = 0; MNU = 0;
    }, note: "a very long player name in every heading",
    setup: function () { G.inbox = []; tab = "Office"; render(); },
  },
  {
    id: "long-bill", boot: BOOT, note: "a 149-character bill title in the drafting desk",
    setup: function () {
      TTL = "The Consolidated Rural Broadband, Telehealth Access, Apprenticeship, Water Infrastructure and Emergency Preparedness Act of 2028";
      TXT = "Spend $900 million on education. Raise the income tax by 1.5 points. Raise the minimum wage by $3. Expand Medicaid to 138 percent of the federal poverty line. In 3 years.";
      ICH = "SH"; TTLX = 0; an(); intro(); G.inbox = []; tab = "Draft"; render();
    },
  },
  {
    id: "long-career", boot: BOOT, note: "28 quarters of history",
    setup: function () {
      const r = render; render = function () { };
      for (let i = 0; i < 28; i++) { try { tick(1); } catch (e) { } }
      render = r; G.en = null; G.inbox = []; tab = "History"; render();
    },
  },
  {
    id: "conversation", boot: BOOT, note: "a conversation with a bill's sponsor",
    setup: function () {
      const b = (G.bills || []).find(x => x.sp && x.sp.id && !x.sp.P);
      if (b) talk(b.sp.id, b.id); else { G.inbox = []; tab = "People"; render(); }
    },
  },
  {
    id: "menu-main", boot: BOOT, note: "the in-game main menu",
    setup: function () { MNU = 1; render(); },
  },
  {
    id: "menu-load", boot: BOOT, note: "the save/load slots",
    setup: function () { MNU = 1; mnGo("load"); render(); },
  },
  {
    id: "menu-settings", boot: BOOT, note: "settings",
    setup: function () { MNU = 1; mnGo("set"); render(); },
  },
  {
    id: "guide", boot: BOOT, note: "the handbook",
    setup: function () { openGuide("welcome", 0); },
  },
];
const settings = MORE.find(s => s.id === "menu-settings");
MORE.push({ ...settings, id: "menu-settings-scrolled", note: "settings at the bottom of the pane", scrollPane: ".mn .pane.menu-pane" });
for (const s of MORE) if (!S.SCENARIOS.some(x => x.id === s.id)) S.SCENARIOS.push(s);
module.exports = { MORE };
