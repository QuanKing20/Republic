"use strict";
// Post-build portrait overlay staged from #467 additions (commit 0fce9ba4).
// It extends the runtime portrait pool with a separate catalog, without editing
// the historical 100-entry assets/portraits/index.js or any baseline payload.
// It never consumes randomness, writes game state or changes age handling.
//
// Allocation contract (on the disposable V11 copy only):
// - New careers first receive the unchanged V11 catalog/pool allocation.
// - The 36 overlay identities are then imported through V11's own pid75Import,
//   so existing faces stay untouched and roster gaps fill in roster order.
// - On load, the overlay entries are present before pid75Sync so saved
//   references to overlay identities stay valid and reproduce exactly.
(function () {
  const entries = typeof PF_OVERLAY_CATALOG !== "undefined" && Array.isArray(PF_OVERLAY_CATALOG) ? PF_OVERLAY_CATALOG : null;
  if (!entries) throw new Error("Portrait overlay catalog missing");
  const valid = e => {
    if (!e || typeof e !== "object" || Array.isArray(e)) return "not an object";
    if (typeof e.i !== "string" || !/^[A-Za-z][A-Za-z0-9_-]{1,31}$/.test(e.i)) return "bad id";
    if (e.g !== 0 && e.g !== 2) return "bad presentation";
    if (!Array.isArray(e.sk) || !e.sk.length || e.sk.some(x => !Number.isInteger(x) || x < 0 || x > 7)) return "bad skin";
    if (!Number.isInteger(e.hc) || e.hc < 0 || e.hc > 4) return "bad hair";
    if ((e.fh !== 0 && e.fh !== 1) || (e.gl !== 0 && e.gl !== 1)) return "bad flags";
    if (e.n !== 5 || !Array.isArray(e.b) || e.b.length !== 5 || e.b.some((x, k) => x !== k)) return "bad stages";
    return "";
  };
  const add = [], seen = new Set();
  for (const raw of entries) {
    const why = valid(raw);
    if (why) throw new Error("Invalid overlay portrait entry " + (raw && raw.i) + ": " + why);
    if (seen.has(raw.i)) throw new Error("Duplicate overlay portrait id: " + raw.i);
    seen.add(raw.i);
    add.push({ i: raw.i, g: raw.g, sk: raw.sk.slice(), hc: raw.hc, fh: raw.fh, gl: raw.gl, b: raw.b.slice(), n: raw.n });
  }
  if (add.length !== 36) throw new Error("Portrait overlay expects 36 entries, got " + add.length);
  const same = (a, b) => a.i === b.i && a.g === b.g && a.hc === b.hc && a.fh === b.fh && a.gl === b.gl && a.n === b.n &&
    a.sk.length === b.sk.length && a.sk.every((x, k) => x === b.sk[k]) &&
    a.b.length === b.b.length && a.b.every((x, k) => x === b.b[k]);
  function append() {
    if (typeof PFL === "undefined" || !Array.isArray(PFL)) throw new Error("Portrait pool unavailable");
    for (const e of add) {
      const found = PFL.find(x => x && x.i === e.i);
      if (found && !same(found, e)) throw new Error("Overlay id conflicts with existing catalog entry: " + e.i);
    }
    const have = new Set(PFL.map(e => e.i));
    const missing = add.filter(e => !have.has(e.i));
    if (!missing.length) return 0;
    PFL = PFL.concat(missing);
    if (typeof pfIdx === "function") { try { pfIdx.src = null; } catch (e) {} }
    if (typeof pfPick === "function" && pfPick.memo) pfPick.memo.clear();
    return missing.length;
  }
  const state = { bootAdded: 0, lastNewImport: null, lastSyncWhy: null };
  // Make the overlay visible to the boot portrait gallery and menu.
  state.bootAdded = append();
  // V11's actual pid75Sync fills roster gaps after newGame; postpone overlay entries for the
  // first "new"/"ch102-art" passes so unchanged V11 assignments are preserved.
  const _pid75Sync = pid75Sync;
  pid75Sync = function (why) {
    state.lastSyncWhy = why || "";
    if (why !== "new" && why !== "ch102-art") append();
    return _pid75Sync.apply(this, arguments);
  };
  const _newGame = newGame;
  newGame = function () {
    const out = _newGame.apply(this, arguments);
    // chamber-ch57 resets PFL inside newGame; after V11's own + CH102 allocation,
    // import the 36 overlay identities so only gaps receive them, then re-sync.
    const imported = pid75Import(add);
    state.lastNewImport = { added: imported.added, rejected: imported.rejected.map(x => ({ i: x.i, reason: x.reason })), stats: imported.stats };
    if (imported.added !== 36 || imported.rejected.length) throw new Error("Portrait overlay import failed after newGame");
    append();
    return out;
  };
  const _loadText = loadText;
  loadText = function () {
    const out = _loadText.apply(this, arguments);
    // If launch query has no pid75 / no game yet, still expose the overlay pool.
    if (!PFL.some(e => e.i === add[0].i)) append();
    return out;
  };
  window.PORTRAIT_OVERLAY = Object.freeze({
    schema: "republic.portrait-overlay.runtime/1",
    entries: add.length,
    ids: Object.freeze(add.map(e => e.i)),
    sourceCommit: "0fce9ba41420795d7f984d53f694dadbc2a2d598",
    state
  });
})();
