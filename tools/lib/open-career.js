"use strict";
// Opens a career through the real new-career wizard, by clicking (portrait, identity, beliefs, background, constituency, summary).
// The older playtest scripts used a one-page opening (map picker, name, party, seed, "Begin your career") that no longer exists; they now share this
// single opener, so the next change to the wizard is fixed in one place. Checked by tests/open-career.test.js.
const PARTY = { Democrat: "D", Republican: "R", Independent: "I", D: "D", R: "R", I: "I" }, SEAT = { Safe: "safe", Competitive: "comp", Uphill: "up", safe: "safe", comp: "comp", up: "up" };
const PRI = { Education: "edu", Healthcare: "hlt", Infrastructure: "inf", Welfare: "wel", Housing: "hou" };
/** o: { url, st, nm, party ("Democrat"|"D"...), seat ("Competitive"|"comp"...), seed, start ("office"|"organizer"|"citizen"), pri: ["Education", ...] } */
async function openCareer(p, o) {
  const party = PARTY[o.party || "Democrat"], seat = SEAT[o.seat || "Competitive"], pri = (o.pri || ["Education", "Healthcare"]).map(x => PRI[x] || x);
  if (!party || !seat) throw new Error("openCareer: unknown party or seat: " + o.party + " / " + o.seat);
  if (o.url) { await p.goto(o.url); await p.waitForTimeout(300); }
  await p.click("text=New career");
  if (await p.locator('button[onclick="startFresh()"]').count()) await p.click('button[onclick="startFresh()"]'); // a previous character exists: begin from a blank page
  if (await p.locator("#pfg .pfo").count()) { await p.locator("#pfg .pfo").first().click(); await p.click("#wnext"); } // portrait gallery first
  await p.fill("#ng-nm", o.nm || "Dana Whitfield"); await p.click("#wnext"); // identity -> beliefs
  await p.click(`[data-g="pa"][data-v="${party}"]`); await p.click("#wnext"); // beliefs -> background
  for (const k of pri) await p.click(`[data-g="pri"][data-v="${k}"]`).catch(() => { });
  await p.click("#wnext"); // background -> constituency
  await p.selectOption("#ng-st", o.st || "OH");
  await p.click(`[data-g="start"][data-v="${o.start || "office"}"]`).catch(() => { });
  await p.click(`[data-g="se"][data-v="${seat}"]`).catch(() => { });
  await p.click("#wnext"); // constituency -> summary
  if (o.seed != null) await p.fill("#ng-sd", String(o.seed)).catch(() => { });
  await p.click("#wnext"); await p.waitForTimeout(500); // begin
}
module.exports = { openCareer, PARTY, SEAT, PRI };
