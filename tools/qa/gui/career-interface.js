"use strict";
const { chromium } = require("playwright"),
  fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("node:url");
const root = path.resolve(__dirname, "../../.."),
  output = path.join(root, "qa-report", "career-interface"),
  url = pathToFileURL(path.join(root, "index.html")).href;
const PRI = [
  "speak",
  "pet",
  "coal",
  "press",
  "walk",
  "vol",
  "cap",
  "pledge",
  "story",
  "plan",
  "disc",
  "expl",
  "g1",
  "g2",
  "ed",
  "door",
  "meet",
  "fund",
  "party",
  "adv",
  "paper",
  "proj",
  "inc",
  "end",
  "hit",
  "pos",
];
const { evaluate, accept, scenarios } = require("./career-gate");
async function career(browser, scenario, probe = null) {
  const adaptive = probe?.policy;
  const { state, seed, mode } = scenario;
  const out = path.join(probe?.dir || output, state + "-" + seed + "-M" + mode);
  // Keep stale captures from supplying evidence on a later failed run.
  fs.rmSync(out, { recursive: true, force: true });
  const report = {
    scope: "Seeded citizen, then browser controls only",
    schema: 2,
    scenario,
    actions: [],
    quarters: [],
    screens: [],
    errors: [],
    milestones: {},
    sessions: [],
    agreements: [],
    meetings: [],
    status: "running",
  };
  const m = report.milestones,
    start = Date.now();
  fs.mkdirSync(out, { recursive: true });
  const save = () =>
    fs.writeFileSync(
      path.join(out, "report.json"),
      JSON.stringify(report, null, 2),
    );
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  if (!probe) await context.tracing.start({
    screenshots: true,
    snapshots: true,
    sources: false,
  });
  const page = await context.newPage();
  if (process.env.ELX) await page.addInitScript(`window.ELX=${+process.env.ELX}`);
  page.setDefaultTimeout(5000);
  page.on("pageerror", (e) => report.errors.push(e.message));
  const read = () =>
    page.evaluate(() => ({
      losses: G.me.lost || 0,
      primaryLoss: G.camp?.out === "primary",
      race: G.camp?.id ?? null,
      q: G.n.q,
      office: G.off,
      officeName: OFFN(),
      slots: G.cap,
      cash: G.cash,
      run: G.run,
      campaign: !!(G.camp && !G.camp.dead && inRace(G.camp)),
      file: filingOpen(),
      available: !!avail("seat", NEXTY()).ok,
      legal: !!legal("seat").ok,
      pet: petHave("seat"),
      needed: balRoute("seat").b.sig,
      phase: G.camp?.ph || null,
      storyActions: G.sx.st.reduce((n, s) => n + s.act.length, 0),
      bills: [...G.bills, ...G.done, ...G.arch]
        .filter((b) => b.sp.id === 0 && !b.req)
        .map((b) => ({ id: b.id, title: b.t, status: b.st, ch: b.ch })),
      deals: G.dl.length,
    }));
  async function click(loc, label, optional = false) {
    const el = loc.first();
    if (
      !(await el.count()) ||
      !(await el.isVisible()) ||
      !(await el.isEnabled())
    ) {
      if (optional) return false;
      throw Error("Unavailable control: " + label);
    }
    await el.click();
    report.actions.push(label);
    return true;
  }
  const handler = (h, label = h, optional = true, scope = page) =>
    click(scope.locator('button[onclick="' + h + '"]'), label, optional);
  async function overlays() {
    for (let i = 0; i < 12; i++) {
      const night = page.locator(".night"),
        moment = page.locator(".mm");
      if (await night.count()) {
        // The broadcast advances on its own every 1.5 s, so a click can race a re-render and
        // land on a button that has already been replaced by the result. Stop the timer before
        // touching the night's own controls; the election and its buttons are unchanged.
        await page.evaluate(() => { try { if (typeof ENT !== "undefined" && ENT) { clearInterval(ENT); ENT = null; } } catch (e) { } });
        await click(
          night.getByRole("button", { name: "Skip to results" }),
          "election result",
          true,
        );
        await click(
          night.getByRole("button", { name: "Continue", exact: true }),
          "continue election",
        );
        continue;
      }
      if (await moment.count()) {
        await click(moment.locator("button"), "career milestone");
        continue;
      }
      return;
    }
    throw Error("Overlay did not clear");
  }
  async function nav(name) {
    await overlays();
    await click(
      page.locator(".rail nav").getByRole("button", { name, exact: true }),
      "navigate " + name,
    );
  }
  async function shot(name) {
    if (probe) return;
    await page.screenshot({
      animations: "disabled",
      path: path.join(out, name + ".png"),
    });
    report.screens.push(name + ".png");
  }
  async function stories() {
    await nav("Stories");
    const active = (await read()).campaign;
    for (let i = 0; i < (active ? 2 : 4); i++) {
      if (active && (await read()).slots <= 2) break;
      const opts = await page
        .locator('.case .dec button[onclick^="sxDo("]:not([disabled])')
        .evaluateAll((es) =>
          es.map((e) => ({
            handler: e.getAttribute("onclick"),
            name: e.textContent,
          })),
        );
      let chosen = null;
      for (const k of PRI) {
        chosen = opts.find((o) => o.handler.endsWith(",'" + k + "')"));
        if (chosen) break;
      }
      if (!chosen) break;
      await handler(chosen.handler, "story: " + chosen.name, false);
      await overlays();
    }
  }
  async function advance() {
    const before = await read();
    await handler("nq(1)", "advance quarter", false);
    if (
      report.milestones.bill &&
      (await page.evaluate(
        (id) => G.done.some((b) => b.id === id && b.st === "law"),
        report.milestones.bill.id,
      ))
    )
      await shot("signed-law");
    await overlays();
    const after = await read();
    assert.ok(after.q > before.q, "quarter did not advance");
    report.quarters.push(after);
    save();
  }
  try {
    await page.goto(probe?.url || url);
    await page.evaluate(({ state, seed }) => {
      newGame({
        st: state,
        pt: "D",
        sd: seed,
        nm: "Jordan Ellis",
        ix: -40,
        start: "citizen",
        pri: ["edu", "hlt"],
        se: "comp",
      });
      render();
    }, scenario);
    await overlays();
    m.citizen = await read();
    assert.equal(m.citizen.office, -1);
    assert.equal(await page.evaluate(() => ST.lg), 0);
    if (mode) {
      await click(
        page.locator('.rail [aria-label="Settings"]'),
        "open settings",
      );
      await page.selectOption("#leg-layout", String(mode));
      await click(page.locator(".mn .back"), "return to career");
    }
    report.layout = await page.evaluate(() => ST.lg);
    report.initial = await page.evaluate(() => ({
      state: G.home,
      party: G.me.p,
      seatWins: G.ms.filter((e) => e.k.startsWith("wonseat")).length,
    }));
    await shot("01-citizen");
    for (let i = 0; i < 40 && (await read()).office < 0; i++) {
      // Ballot access comes first: the filing window closes before the election and petition
      // signatures do not carry into the next cycle. Spend the quarter's slots on signatures
      // while filing is open, then file lawfully before spending remaining slots on stories.
      await nav("Elections");
      let st = await read();
      if (!st.campaign && st.available && !st.legal) {
        await handler("cdSel('seat')");
        for (let j = 0; j < 4; j++) {
          st = await read();
          if (st.legal || st.slots < 1) break;
          if (!(await handler("balDrive('seat')", "collect signatures"))) break;
        }
        st = await read();
      }
      if (!st.campaign && st.available && st.file && st.legal) {
        if (await handler("cdAsk('seat')", "review candidacy")) {
          await handler("cdFile('seat')", "file candidacy", false);
          m.filingQuarter ??= st.q;
        }
        await overlays();
      }
      await stories();
      await nav("Elections");
      st = await read();
      if (!st.campaign && st.available && st.file && !st.legal) {
        await handler("cdSel('seat')");
        for (let j = 0; j < 4; j++) {
          st = await read();
          if (st.legal || st.slots < 1) break;
          if (!(await handler("balDrive('seat')", "collect signatures"))) break;
        }
        st = await read();
        if (st.legal) {
          if (await handler("cdAsk('seat')", "review candidacy")) {
            await handler("cdFile('seat')", "file candidacy", false);
            m.filingQuarter ??= st.q;
          }
          await overlays();
        }
      }
      if ((await read()).campaign) {
        if (!report.milestones.filed) {
          report.milestones.filed = await read();
          await shot("02-candidate");
        }
        const choices = adaptive ? adaptive.campaign(await read(), report.quarters) : [
          "fund()",
          "adBuy('rec',0)",
          "fieldBuy(0)",
          "outreach()",
          "prepDebate()",
        ];
        (report.plans ??= []).push({q: (await read()).q, choices});
        for (const h of choices) {
          const before = await read();
          if (
            (h === "fund()" || h === "outreach()" || h === "prepDebate()") &&
            before.slots < 1
          )
            continue;
          await handler(h, "campaign " + h);
        }
        await overlays();
      }
      await advance();
    }
    if ((await read()).office >= 0) {
      report.milestones.office = await read();
      m.election = await page.evaluate(() =>
        G.ms.find((x) => /^wonseat[0-9]+$/.test(x.k)),
      );
      m.seated = await page.evaluate(
        () => pch() === "SH" && members("SH").some((x) => x.P),
      );
      await nav("Office");
      await shot("03-office");
      const majority = await page.evaluate(() => G.ld.SH.maj === G.me.p);
      report.partyRole = majority ? "majority" : "minority";
      const title = majority ? "Learning Fund Act" : "Community Education Act";
      const policy = majority
        ? "Spend $60 million on schools. Raise sales tax by 0.3 points."
        : "Spend $100 million on education.";
      await nav("Drafting");
      await page.locator("#ttl").fill(title);
      await page.locator("#tx").fill(policy);
      await click(
        page.getByRole("button", { name: "Analyze bill", exact: true }),
        "analyze custom legislation",
      );
      await click(
        page.getByRole("button", {
          name: "Review for introduction",
          exact: true,
        }),
        "review custom legislation",
      );
      await click(
        page.getByRole("button", { name: "File this bill", exact: true }),
        "file custom legislation",
      );
      await overlays();
      const bill = (await read()).bills.find((b) => b.title === title);
      assert.ok(bill, "Filed title missing from actual simulation");
      report.milestones.bill = bill;
      await shot("04-drafted-bill");
      const id = bill.id;
      const inspect = () =>
        page.evaluate((id) => {
          const b = [...G.bills, ...G.done, ...G.arch].find((x) => x.id === id);
          if (!b) throw Error("Filed bill disappeared");
          const ch = b.ch,
            C = G.cm[ch]?.find((c) => c.id === b.cm);
          return {
            id,
            title: b.t,
            player: b.sp.id === 0 && !b.req,
            q: G.n.q,
            status: b.st,
            ch,
            chair: C?.chair,
            majority: G.ld[ch].maj,
            party: G.me.p,
            leader: G.ld[ch].lead,
            governor: G.gov.p,
            history: b.hist,
            pass: b.pass,
            reason: b.why,
            cosponsors: b.cos || [],
            amendments: b.am || 0,
            votes: b.rc,
            refusals: b.hs || 0,
            scheduled: !!b.hd,
            heard: !!b.hn,
            commitments: Object.keys(b.cmt || {})
              .filter((k) => b.cmt[k] > 0)
              .map(Number),
            signature: G.dl.some(
              (d) =>
                d.bill === id &&
                d.k === "sign" &&
                d.by === "them" &&
                d.st === "open",
            ),
            deals: G.dl.filter(
              (d) => d.bill === id && d.by === "them" && d.k === "vote",
            ),
          };
        }, id);
      const card = page.locator("main .bc").filter({ hasText: title }).first();
      async function chamber(b) {
        await nav("Chamber");
        if ((await page.evaluate(() => CHV)) !== b.ch) {
          if (mode)
            await click(page.locator("#lg-tab-" + b.ch), "follow " + b.ch);
          else
            await handler(
              "CHV='" + b.ch + "';HM='party';render()",
              "follow " + b.ch,
              false,
            );
        }
        const shown = await page.evaluate(() => ({
          setting: ST.lg,
          ch: CHV,
          mode: document.querySelector(".lgs-M1")
            ? 1
            : document.querySelector(".lgs-M2")
              ? 2
              : document.querySelector("main .tabs")
                ? 0
                : -1,
        }));
        assert.deepEqual(shown, { setting: mode, ch: b.ch, mode });
        if ((await page.evaluate(() => G.foc)) !== id) {
          if (mode)
            await click(page.locator("#lg-campaign-" + id), "open campaign");
          else
            await handler(
              "focusBill(" + id + ")",
              "open campaign",
              false,
              card,
            );
        }
        assert(await card.isVisible(), "Bill controls missing");
        assert.equal(await page.evaluate(() => G.foc), id);
        return shown.mode;
      }
      async function meet(mid, role) {
        const before = await inspect();
        await handler(
          "talk(" + mid + "," + id + ")",
          "meet " + role,
          false,
          card,
        );
        const cv = await page.evaluate(
          () =>
            G.cv && {
              bid: G.cv.bid,
              mid: G.cv.mid,
              options: G.cv.opts.map((o) => o.id),
            },
        );
        if (!cv) {
          report.meetings.push({ mid, role, refused: true });
          return;
        }
        assert.equal(cv.bid, id);
        assert.equal(cv.mid, mid);
        const meeting = page.locator(".meeting-room");
        assert(await meeting.isVisible());
        // A direct commitment costs less than a policy concession. Reserve trades for gatekeepers.
        const choice =
          cv.options.find((x) => x === "ask") ||
          (!before.signature && cv.options.find((x) => x.startsWith("fix:"))) ||
          (role === "chair" && cv.options.includes("trade") ? "trade" : null);
        if (choice)
          await handler(
            "cvAct('" + choice + "')",
            "respond " + choice,
            false,
            meeting,
          );
        const after = await inspect();
        const deal = after.deals.find(
          (d) =>
            d.mid === mid &&
            d.st === "open" &&
            d.q === before.q &&
            !before.deals.some((old) => old.id === d.id),
        );
        const entry = {
          bill: id,
          q: before.q,
          mid,
          role,
          choice,
          ch: before.ch,
          delta: after.amendments - before.amendments,
        };
        report.meetings.push(entry);
        if (
          choice &&
          deal &&
          after.commitments.includes(mid) &&
          !before.commitments.includes(mid)
        ) {
          if (!report.agreements.length) await shot("05-agreement");
          report.agreements.push({ ...entry, deal, newCommitment: true });
        }
        await click(
          meeting.getByRole("button", { name: "End meeting", exact: true }),
          "end meeting",
        );
      }
      let signatureAsked = false;
      for (let i = 0; i < 20; i++) {
        let b = await inspect();
        if (["law", "dead"].includes(b.status)) break;
        const session = {
          q: b.q,
          ch: b.ch,
          stage: b.status,
          majority: b.majority,
          party: b.party,
          chair: b.chair,
          scheduled: b.scheduled,
          refusals: b.refusals,
          cosponsors: b.cosponsors.length,
          amendments: b.amendments,
        };
        report.sessions.push(session);
        if (["committee", "calendar"].includes(b.status)) {
          session.mode = await chamber(b);
          const committee = b.status === "committee",
            minority = b.majority !== b.party;
          const key = committee ? b.chair : b.leader;
          if (!report.screens.includes("chamber-" + b.ch + ".png"))
            await shot("chamber-" + b.ch);
          if (key === 0) {
            await handler(
              "setAct('" + (committee ? "h" : "f") + id + "',1)",
              "schedule business",
              true,
              card,
            );
          }
          const getContacts = async () =>
            await card
              .locator('button[onclick^="talk("]')
              .evaluateAll((es) => [
                ...new Set(
                  es.map((e) =>
                    Number(e.getAttribute("onclick").match(/\d+/)[0]),
                  ),
                ),
              ]);
          const contacts = await getContacts();
          if (!contacts.length && key !== 0)
            throw Error("Missing campaign contacts");
          if (
            !b.signature &&
            contacts.includes(key) &&
            !b.commitments.includes(key) &&
            (!committee || !b.scheduled || b.refusals) &&
            (await read()).slots
          )
            await meet(key, committee ? "chair" : "leader");
          b = await inspect();
          if (
            b.ch === "SH" &&
            b.cosponsors.length < 2 &&
            (await read()).slots
          ) {
            const willing = card
              .locator(".row")
              .filter({
                hasText: minority
                  ? /Open to crossing/
                  : /Likely to sign on|Open to crossing/,
              })
              .locator('[onclick^="cosAsk("]');
            if (await willing.count())
              await click(willing, "recruit co-sponsor");
          }
          if (b.scheduled && !b.heard) {
            const advocate = card
              .locator(".wt")
              .filter({ hasText: "▲ for" })
              .locator("input:not(:checked)");
            if (await advocate.count()) await click(advocate, "invite witness");
          }
          let limit = 2;
          if (adaptive) {
            const count = await page.evaluate(id => {
              const bill = G.bills.find(x => x.id === id);
              return whipN(bill, bill.ch);
            }, id);
            limit = adaptive.swings(count);
            session.swingLimit = limit;
          }
          for (const mid of contacts
            .filter((n) => n !== key && !b.commitments.includes(n))
            .slice(0, limit)) {
            if (
              b.signature ||
              (await read()).slots < 1 ||
              report.agreements.length >= 3
            )
              break;
            if ((await getContacts()).includes(mid)) await meet(mid, "swing");
          }
          // Read the same projected count as the campaign. A petition costs leadership goodwill.
          const count = await page.evaluate((id) => {
            const b = G.bills.find((b) => b.id === id);
            return whipN(b, b.ch);
          }, id);
          session.count = count;
          if (b.ch === "SH" && !committee && count.y >= count.need && key !== 0)
            await handler(
              "discharge(" + id + ")",
              "petition for floor time",
              false,
              card,
            );
          if (b.ch === "SS" && !signatureAsked && (await read()).slots) {
            signatureAsked = await handler(
              "signAsk(" + id + ")",
              "ask executive for conditions",
              true,
              card,
            );
            const offer = await page.evaluate(
              (id) =>
                G.inbox.find(
                  (x) => x.bill === id && x.k === "sign" && x.st === "open",
                )?.id,
              id,
            );
            if (offer) {
              await nav("Office");
              await handler(
                "inboxAct(" + offer + ",'a0')",
                "accept executive amendment",
                false,
              );
            }
          }
        }
        await advance();
      }
      m.outcome = await inspect();
      await nav("Chamber");
      const resolved = page
        .locator("main .n")
        .filter({ hasText: title })
        .filter({ hasText: /Became law|veto|Stalled|Failed/i })
        .first();
      if (await resolved.count()) await resolved.scrollIntoViewIfNeeded();
      await shot("06-outcome");
      await nav("Economy");
      await shot("07-economy");
      await nav("Elections");
      await handler("cdOpen()", "explore higher office");
      if (await handler("cdSel('ush')", "inspect US House pathway"))
        m.higherOfficeExplored = true;
      await shot("08-higher-office");
    }
    report.final = await read();
  } catch (e) {
    report.failure = String(e.message || e).slice(0, 500);
    await shot("failure").catch(() => {});
  } finally {
    report.ms = Date.now() - start;
    report.assessment = evaluate(report);
    report.status = report.assessment.status;
    save();
    if (!probe) await context.tracing.stop(
      report.status === "legislative-slice-reached"
        ? {}
        : { path: path.join(out, "failure-trace.zip") },
    );
    await context.close();
    console.log(
      scenario,
      report.status,
      m.outcome?.reason,
      report.agreements.length,
      report.failure,
      report.ms,
    );
  }
  return report;
}
async function run() {
  const browser = await chromium.launch({ headless: true });
  const results = [];
  try {
    for (let i = 0; i < scenarios.length; i += 2)
      results.push(
        ...(await Promise.all(
          scenarios.slice(i, i + 2).map((s) => career(browser, s)),
        )),
      );
  } finally {
    await browser.close();
  }
  const summary = {
    revision: require("node:child_process")
      .execFileSync("git", ["rev-parse", "HEAD"], {
        cwd: root,
        encoding: "utf8",
      })
      .trim(),
    browser: browser.version(),
    accepted: accept(results),
    cases: results.map((r) => ({
      ...r.scenario,
      status: r.status,
      ms: r.ms,
      agreements: r.agreements.length,
    })),
  };
  fs.writeFileSync(
    path.join(output, "matrix.json"),
    JSON.stringify(summary, null, 2),
  );
  console.log(JSON.stringify(summary));
  if (!summary.accepted) process.exitCode = 1;
}
module.exports = { career };
if (require.main === module) run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
