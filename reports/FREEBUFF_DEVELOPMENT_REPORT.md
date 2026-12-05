# Freebuff development report — save reliability for long careers (BL-040)

Branch `freebuff/development`, base commit `b90b553` (merge of PRs #46, #47, #49). Date 2026-12-05.
Worker: Freebuff. Owner-approved constraints: no merge to `main`, no paid services, no force push, preserve
existing art, portraits, saves and gameplay systems, never claim an unexecuted test passed.

---

## 1. Baseline (measured before any change)

| Check | Result |
| --- | --- |
| `npm test` (Node 26.14.0, Windows) | **735 tests, 735 pass, 0 fail**, 94.1 s |
| Working tree | clean except three pre-existing modified UI screenshots (`qa/screenshots/ui/*/1440-Office.png`), left untouched |
| Playwright | not installed in the worktree; real-browser runs used `playwright-core` (installed with `--no-save`) driving the installed **Chrome 158.0.8127.108** |

## 2. Defect selected

**BL-040 (P1, "Saves / performance")** — the autosave stops working at about quarter 130 of a long career, and the
player is not told again after the first failure. It is the highest-priority open, reproducible defect that no other
branch owns: PR #51 (`claude/longcareer`, commit `258167a`) already claims BL-040 through IndexedDB, so this work is
deliberately scoped as the **lossless storage layer beneath that adapter**, per coordination issue #65 ("treat
compression as an optional lossless storage layer, not a replacement for IndexedDB").

### Reproduction (before the fix)

Idle OH / D / seed 42 career advanced with `tick()` (which autosaves to slot A), measured every 10 quarters:

| Quarter | Plain save | Where it broke |
| --- | --- | --- |
| q40 | 2.79 MB | |
| q100 | 4.48 MB | |
| q120 | 4.89 MB | |
| q132 | ~5.2 MB | `localStorage.setItem` throws (quota) |
| q140 | 5.29 MB | nothing is autosaved for the rest of the career |

Growth was 2.3 MB per 100 quarters, dominated by `G.pool` (1.26 MB per 100 quarters: 231 people at q10 → 1,580 at
q140, each with vote records and memory lists), then state laws in `G.S` (0.45 MB per 100 quarters) and Congress
(0.24 MB). `sv()` did report the failure once, but `nq()` overwrote `msg` with its own "advance finished" line, so the
player never saw it while playing normally.

### Root cause

Two independent causes, both fixed:

1. **Capacity**: the save is a fixed-size localStorage string (a hard ~5 MB per origin), while a career's state grows
   without bound (it is a historical record of people and laws, by design).
2. **Silence**: the only visible warning was a toast that the next screen overwrote.

## 3. What changed

### 3.1 `src/pack.js` (new) — lossless, synchronous save codec

`"RPP1:" + 15-bit-packed LZSS bytes`, with a 4-byte original length and a 4-byte FNV-1a checksum in the header.

- **LZSS**: 64 KB window, matches 4–258 bytes, hash chains (16-bit hash, depth 12), long matches indexed with a stride
  of 32 (the single biggest speed win: 154 ms → 87 ms at 5.3 MB with a *better* ratio).
- **15 bits per character instead of base64**: 6.7 % overhead instead of 33 %, and the text can never contain a lone
  surrogate (which some browsers corrupt in storage). No `btoa`/`TextEncoder` dependency; works on `file://`.
- **Deterministic**: no randomness, no clock, so the same game always packs to the same text and seeds are unchanged.
- **Fails safe**: `unpackText()` returns `null` for truncated, edited, invalid or checksum-mismatched data; it never
  returns a half-read game. Plain JSON (older saves, exports) passes through untouched.
- Scratch buffers are reused between saves so a quarterly autosave does not allocate ~30 MB of typed arrays.

### 3.2 Storage boundary (`src/sim.js`, `src/menu.js`)

- `sv()` stores `saveStored()` = packed text when the plain save is ≥ 1.5 M characters, otherwise plain (packing a
  small save only costs time). Slot A, 1, 2, 3 keep their meaning; exports/imports stay plain JSON.
- New helpers `slotRaw(k)`, `slotText(k)` and `unpackText` at every read point: `ld()`, `mnLoad()`, and the
  `slotMeta()` fallback used when a slot has no sidecar description.
- A failed autosave now increments `SVN` and sets `G.svq`; `nq()` appends "Your browser could not store the autosave:
  open Save & Load and export your game to keep this career" to the advance message, and `render0()` shows a persistent
  **Autosave · Blocked** chip in the top bar (clicking it opens Save & Load) until a save succeeds again.

### 3.3 Deliberately **not** done

- **No destructive pruning.** An earlier version of this change trimmed old roll-call records of long-retired people
  (`vr`, 120 → 5); it saved only 0.14 MB at q400 and deleted politician history, which issue #65 forbids. It was
  reverted; `src/campaign.js` is byte-identical to the base commit. Compression alone keeps a 100-year career at
  1.54 MB of storage, so no history needs to be dropped.
- **No replacement of the IndexedDB work.** See §6.

## 4. Verification

### 4.1 Automated tests — 8 new, all can fail

`tests/pack.test.js`:

1. packed saves round-trip exactly (ASCII, names with accents/quotes, astral-plane emoji);
2. packed text never contains a lone surrogate (asserts every character code);
3. damaged data is refused: truncated payload, one flipped character, invalid payload, empty payload; plain JSON is
   passed through;
4. packing a career-sized (2 MB+) save reaches < 35 % of its size and round-trips;
5. **a save larger than the browser quota is still stored and loads back identically** — the world is inflated with
   20,000 people, `localStorage.setItem` is wrapped to throw `QuotaExceededError` above 5,200,000 characters, and the
   autosave must succeed, be packed, read back exactly, and reload to the same game;
6. saves written before packing existed still load;
7. a failed autosave is reported to the player (`SVN`, `G.svq`, message);
8. packing is lossless for identities, relationships, memories and the almanac (120-entry vote record, dated memory,
   `alog` entry, `rel`, `cash` all identical after the round trip; the vote record is still 120 long).

`tests/autosave.test.js` was updated to read the slot through `slotText('A')` (the product code path) instead of
`JSON.parse(localStorage.getItem('rpsA'))`; both existing assertions are unchanged otherwise.

| Check | Result |
| --- | --- |
| `node --test tests/pack.test.js tests/autosave.test.js` | 10/10 pass |
| **`npm test` (full suite)** | **743 tests, 743 pass, 0 fail**, 99.9 s |

### 4.2 Long careers (Node harness, `node tools/save-bench.js`)

OH / D / seed 42, idle career with inbox answers, everything through the real save path:

| Quarter | Plain save | Autosave stored | Ratio | Pool | Laws | Reload |
| --- | --- | --- | --- | --- | --- | --- |
| 50 | 3.13 M chars | 0.60 M | 5.22× | 600 | 25 | — |
| 100 | 4.55 M | 0.78 M | 5.83× | 1,143 | 46 | — |
| 150 | 5.48 M | 0.87 M | 6.27× | 1,663 | 60 | — |
| 200 | 6.69 M | 0.99 M | 6.76× | 2,317 | 88 | identical |
| **400** | **11.93 M** | **1.54 M** | **7.7×** | 4,495 | 244 | **identical** |

The 400-quarter run (100 simulated years, ~3.3 minutes) ends with a 1.54 MB autosave against a 5.2 M-char quota, and
`loadText(slotText('A'))` restores an identical game: player identity (`nm`, `id`, `app`), pool size and the biggest
pool member's full record, 244 laws, almanac (524,539 bytes), 800 archived roll calls, bills, done/archive, snapshots,
deals and the governor all compare equal.

### 4.3 Real browser on `file://` (Chrome 158, Playwright-driven, real clicks)

A career was created through the wizard and advanced with the actual "Advance a quarter" button, answering inbox
items through the real buttons:

- q11: plain 1.57 M chars → autosave **0.31 M (5.04×)**, stored text starts `RPP1:`;
- the real **Save & Load drawer** saved slot 1 (packed, 327,132 chars) and loaded it back: same quarter, name, office,
  approval, laws and pool; **no page errors**;
- the load screen lists the slot with the career profile (not "could not be read");
- a deliberately truncated slot is refused and **the running career is untouched** (same quarter and name afterwards);
- the new **Autosave · Blocked** chip was forced on and checked at 1440 / 900 / 420 / 360 px: it is inside the
  viewport and visible at every width, with no page errors. (At 360 px `document.scrollWidth` is 373 px, which is the
  pre-existing BL-041 behaviour of the page, not the chip: the chip's own box is 238–336 px.)

Screenshots: `reports/screenshots/save-fix/` (`01-first-day`, `02-mid-career`, `03-save-drawer`, `04-after-load`,
`05-load-screen`, `narrow-1440/900/420/360`).

### 4.4 Old and damaged saves

| Case | Result |
| --- | --- |
| Plain JSON slot (pre-fix save) | `unpackText` returns it unchanged; loads (test + browser) |
| Truncated packed slot | refused; current game untouched |
| One character changed | refused (FNV-1a checksum) |
| Invalid characters in payload | refused |
| Export / import file | unchanged, still plain JSON |

## 5. Performance measurements

### Codec (Chrome 158, `file://`, median of 3–5 runs)

| Save size | Pack | Unpack | Ratio |
| --- | --- | --- | --- |
| 1.57 MB | 31.2 ms | 14.8 ms | 5.04× |
| 5.29 MB | 86.9 ms | 44.1 ms | 6.26× |
| 6.13 MB (after 40 simulated quarters) | 113 ms (incl. `JSON.stringify`) | — | — |

Full save path at 5.29 MB: `saveText` 33 ms + pack 87 ms + storage write ≈ **115 ms** (was ~92 ms just to write the
5.2 MB string, and it failed entirely past that). Load: unpack 44 ms + `JSON.parse` 13 ms + relink ≈ **68 ms**.

### Native gzip for comparison (same 5.29 MB save, Chrome `CompressionStream`)

| Method | Output | Time | Lossless |
| --- | --- | --- | --- |
| This codec (sync) | **885,957 chars** | 87 ms | yes |
| gzip (async) | 1,230,183 bytes | 76 ms | yes |
| deflate-raw (async) | 1,230,175 bytes | 76 ms | yes |

The codec is **28 % smaller** than native gzip on this data (repeated member objects compress well) and 11 ms slower,
and unlike `CompressionStream` it is **synchronous**, so it can feed a `localStorage.setItem` inside the existing
synchronous autosave. gzip's byte output would also need base64/15-bit packing (+7–33 %) for storage.

### Node harness numbers (for reproducibility)

`tools/save-bench.js` reports 344 ms pack / 277 ms unpack at 6.69 MB inside the test harness's `vm` sandbox, i.e.
roughly 3× slower than Chrome for identical code. The browser figure is the one players experience; the harness figure
is a conservative upper bound.

**Cost per quarter.** Packing is skipped below 1.5 M characters, so the early game is unchanged. Mid-career it adds
~30–90 ms to an autosave that already costs 40–90 ms; at 100 simulated years it adds ~190 ms plus ~70 ms of
stringifying. On a turn-based game this is a visible but acceptable hitch, and it is the price of never losing a long
career.

## 6. Compatibility with PR #51 (`claude/longcareer`) and the ChatGPT storage branch

**What PR #51 does** (`src/store.js`, commit `258167a`): `sgSave`/`sgGet`/`sgPut`/`sgDb` move slot text into an
IndexedDB database (`republic` / `saves`), keep `rpm<slot>` in localStorage for the menu, write `rpw<slot>` = `db|ls`,
fall back to localStorage, serialise writes, and show a persistent `sgAlert()` banner with an export button. Its tests
assert that IndexedDB holds the game text, that localStorage holds no second copy, and that the fallback writes the
exact text.

**They compose cleanly**: compression is a property of the *text*, not of where it is stored. The whole integration is
two calls inside `store.js`:

```js
// sgPut: compress on the way in (no-op for small saves)
function sgPut(k,text,meta,done){ text = packText(text) || text; /* unchanged below */ }
// sgGet: decompress on the way out, in every branch that returns stored text
const fix = t => (t == null ? null : unpackText(t));
```

and `packText`/`unpackText` stay in `src/pack.js` (added to `index.html` after `util.js` and to `ORDER` in
`tests/harness.js`).

**Why it is still worth having on top of IndexedDB**

1. `sgPut`'s **localStorage fallback** still writes the raw text: when IndexedDB is unavailable (private windows,
   blocked storage, other browsers) a 100-year career would fail there exactly as it fails today. Packing makes the
   fallback fit (1.54 MB instead of 11.9 MB).
2. The database payload is ~7× smaller: faster writes/reads, less disk, and a smaller `sgNote()` figure.
3. `SG.last.n` currently reports raw text length; with packing it should report the stored length.

**Expected merge conflicts (small, all mechanical)**

| File | PR #51 | This branch | Resolution |
| --- | --- | --- | --- |
| `src/sim.js` `sv`/`ld`, `nq` | async `sgSave`/`sgGet`, `sgFail`/`sgAlert` | sync packed localStorage, `SVN`/`G.svq` chip | keep #51's adapter and call `packText` in `sgPut` / `unpackText` in `sgGet`; drop this branch's `sv`/`ld` bodies and its `nq` warning suffix, because `sgAlert()` already covers the failure case |
| `src/menu.js` `slotMeta`/`mnLoad` | `sgHas`/`sgGet` | `unpackText`/`slotText` | keep #51's; add `unpackText` only in `slotMeta`'s fallback parse of a legacy slot that has no `rpm` sidecar |
| `index.html`, `tests/harness.js` | adds `store.js` | adds `pack.js` | keep both (order: `util, pack, data, …`; `store` before `sim`) |
| `tests/autosave.test.js` | async waits | `slotText` | take #51's version, assert through `unpackText` |
| `tests/store.test.js` (#51) | asserts `indexedDB.data.A === before` and `store.rps2 === text` | — | compare `unpackText(indexedDB.data.A) === before`; same for the fallback assertion |

**Not done, on purpose:** this branch does not touch `src/store.js`, does not edit `claude/longcareer`, and does not
change `SAVE_VER` (the packed form is a storage encoding, not a state shape; `saveText()` is unchanged).

**Correction to an assumption in my own first analysis**: I expected IndexedDB to be unavailable on `file://`. It is
available in Chrome 158 (`indexedDB.open('republic-probe')` → `write ok` from `file:///…/index.html`, secure context).
That is a point in favour of PR #51; compression should complement it, never replace it, which is what this branch now
does.

## 7. Outstanding problems and limitations

- **No third-party browser was tested** (only Chrome 158). `localStorage` + 15-bit strings are standard; older Safari
  and Firefox were not exercised.
- **The Node harness is a poor proxy for codec speed** (≈3× slower than Chrome); benchmark numbers should be taken from
  the browser.
- **Packing cost grows linearly** with career length (~190 ms at 12 MB). A future optimisation is to pack only changed
  sub-objects, or to keep a small delta log; not worth the complexity until players report it.
- **Not merged, not pushed over anyone's branch.** Awaiting the owner's merge gate and coordination with PR #51.
- **`node tools/audit-m16.js` was not run**: it is QA-owned and requires a bundled Playwright browser, which is not
  installed in this worktree. The equivalent checks for the only interface change (a conditional top-bar chip) were
  run directly in Chrome at four widths (§4.3) and are included as screenshots.
- **`G.svq` is a new optional field** on `G` (not in `docs/COMPLETION.md`'s schema list); it is deleted on the next
  successful save and needs no migration, but #51's `SG.err` supersedes it on merge.
- BL-040's other proposals (pruning the pool, compact storage form) remain open as *design* work; this branch shows
  they are not needed for capacity, and #65 forbids the destructive variant.

## 8. Ranked further improvements (with implementation notes)

1. **Merge PR #51 + this codec (storage layer).** Put `packText`/`unpackText` inside `sgPut`/`sgGet`, fix the two
   assertions listed in §6, and measure the combined path with `tools/qa/gui/profile.js --q=120`. *Evidence needed:*
   reload equivalence at q200 with IndexedDB forced off, to prove the fallback path.
2. **Bounded-growth pass on `G.pool` (design, not deletion).** 4,495 people at q400 cost 2.6 MB. Store pool members in
   a compact record (fixed field order, short keys) or keep only *referenced* memory text; this cuts bytes without
   deleting anyone. Measure with `tools/save-bench.js`.
3. **Autosave cost: incremental packing.** Keep the previous packed bytes and re-pack only the top-level keys that
   changed (`G.S`, `G.pool`, `G.USH`, …) as separate packed chunks in one slot. Would cut the 190 ms at 12 MB to
   ~20 ms. Needs a chunked slot format (`RPP2:`) and a migration path for `RPP1`.
4. **BL-039 (P1, open): broken-promise gossip reaches every member of every chamber** (`office.js:116/117`, −3 to
   12 % of ~1,000 legislators for one promise). Limit the audience to people who plausibly hear (same chamber,
   committee or state) and scale by promise weight; add a regression test counting the memories created by one broken
   promise. This is the next highest-priority open defect after BL-040.
5. **BL-025 (P2, open): court cases cite laws that have been pruned** (`congress.js:183` filters `s.laws`), so a
   ruling can silently do nothing. Keep referenced laws and report a missing reference instead of skipping it.
6. **BL-042 (P2, open): committee rosters keep departed members for ~2 quarters.** Rebuild `G.cm` in the same step
   that seats new members (`organize` runs one session later).
7. **BL-012 (P2, open): 37–41 % of inbox/news lines are distinct.** With the packing work done, the next quality win
   is narrative variety; add variants keyed by cause and suppress repeats within N quarters.
8. **Save-health panel.** Show `sgNote()`-style "last save: 0.88 MB, 115 ms, in the browser database" in Save & Load,
   plus "stored size / quota" so a player can see headroom before it is a problem.

## 9. Reproduction commands

```bash
npm test                                    # 743 tests, all passing
node tools/save-bench.js 400                # 100-year career: growth, ratio, reload fidelity (exit 1 on any failure)
node --test tests/pack.test.js              # codec + quota + damage + history fidelity
```

Browser checks used the installed Chrome with `playwright-core` (not committed):

```js
chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true })
```
