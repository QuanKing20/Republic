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
| This codec (sync) | **885,957 chars = 1,661,169 bytes** | 87 ms | yes |
| gzip (async) | 1,230,183 bytes | 76 ms | yes |
| gzip as base64 for a text store | 1,640,244 chars | 76 ms + encode | yes |

**Correction (Dec 5, second pass).** The first version of this section compared the codec's *characters* with gzip's
*bytes* and concluded the codec was 28 % smaller. That was wrong. Counted in bytes the codec is **35 % larger** than
gzip (1.66 MB vs 1.23 MB), and 49 % larger at 100 years (3.04 MB vs 2.04 MB). It is still the right choice for
`localStorage`, whose quota is charged in UTF-16 characters: 15-bit packing gives 0.886 M chars against 1.64 M chars
for base64(gzip), i.e. **46 % smaller in the unit that actually runs out**. For a byte-oriented store (an IndexedDB
Blob, or an export file) native gzip wins and should be preferred; see §10.5.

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

### 6.1 Verified against the actual PR #51 branch (Dec 5, second pass)

I applied the patch above to a scratch worktree of `claude/longcareer` (head `6a0f04b`, removed afterwards; nothing
pushed) and ran PR #51's own `tests/store.test.js` plus the codec suite: **13/13 pass** (5 storage tests, 8 codec
tests). Two requirements were found that the prose patch did not capture:

1. **Every return branch of `sgGet` must unpack.** The function returns stored text from three places: the early
   `if (w != "db") return cb(fromLs())`, the `if (!db) return cb(fromLs())` fallback, and the IDB success handler.
   Unpacking only in the last one leaves a packed save that IndexedDB refused to read as a raw `RPP1:` string, which
   `loadText` rejects. Unpack inside `fromLs` and in the success callback.
2. **PR #51's rapid-save test needs a longer drain (or an idle check).** It waits 80 ms for three queued writes; with
   packing each drain step costs 100–200 ms on a large save, so the assertion fires before the newest write lands.
   Waiting 400 ms passes; better is to wait until `SG.busy === 0 && !Object.keys(SG.pend).length`. This is a test
   timing assumption, not a state-loss bug: the queue still ends with the newest game.

With those two changes, IndexedDB writes the packed text, localStorage keeps no second copy, the localStorage
fallback holds the packed text, the failure banner still appears, and a reload gives the identical game.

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
npm test                                    # 755 tests, all passing
node tools/save-bench.js 400                # 100-year career: growth, ratio, reload fidelity (exit 1 on any failure)
node --test tests/pack.test.js tests/packhard.test.js tests/saveui.test.js   # codec, damage, quota, interface
node tools/pack-bench-browser.js            # real Chrome: bytes, gzip, workers, quota, 100-year responsiveness
node tools/save-ui-check.js                 # player-seat save drawler at the quota limit, 1440 px and 420 px
```

Browser checks used the installed Chrome with `playwright-core` (not committed):

```js
chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true })
```

## 10. Second pass: independent verification and hardening (Dec 5)

An outside review (GitHub issue #65, 23:42 UTC) executed the exact `src/pack.js` blob and reported that appending
five ASCII characters to a valid RPP1 value, or eight arbitrary bytes before re-encoding it, was accepted as the
original save: the decoder stopped at the declared length and ignored the rest, while the checksum covered only the
decoded bytes. It also noted that the 200 MB allocation cap had never been stress-tested. Both findings were real.

### 10.1 What changed in the decoder

- **Canonical streams only.** `pkClaim` now walks the token stream before allocating anything and requires it to use
every byte it was given: the only tolerated remainder is the zero padding byte implied by 15-bit character packing,
and the payload must contain exactly the characters those token bytes need. Appended characters, appended bytes,
re-encoded extra bytes, a second save glued on the end, a lengthened header and a wrong checksum are all refused.
- **No allocation from an untrusted header.** The first pass validates structure, declared size, the maximum possible
expansion (83 bytes of output per input byte; one 258-byte match costs 3 bytes and eight tokens share a flag byte),
and a hard 96 MB ceiling. Only then is the output buffer allocated, at exactly the validated length. A 24-byte
stream claiming 90 MB is refused in well under a millisecond without touching 90 MB.
- **Old saves keep working.** The packed format did not change; a packed value produced by the shipped build
  (`e16c725`) is embedded in `tests/packhard.test.js` and must decrypt to exactly the text it was written from.

| New test (`tests/packhard.test.js`) | What it proves |
| --- | --- |
| long Unicode round trip | 1 MB+ of astral pairs, combining marks, RTL, emoji sequences and JSON-escaped lone surrogates survive byte-for-byte; repacking is deterministic |
| seeded randomized round trip (60 samples) | 1,500-word Unicode JSON shapes, 200–6,200 rows; 56 packed, 4 stored plain as documented |
| appended data | five ASCII chars, one NUL, one space, eight chars and a duplicate save are all refused; bytes appended *inside* the payload and re-encoded are refused |
| malformed headers | empty payload, invalid characters, wrong magic, non-strings: refused without throwing; foreign text passes through |
| truncation | 40+ cut points, including every header and final-character boundary, all refused with no partial game |
| expansion bomb | five hostile headers including 90 MB and 2 GB claims; all refused in <100 ms total; `pkClaim` itself tested |
| canonical output | every packed sample is accepted by the validator, and a byte after the token stream is refused |
| old saved value | a value written by `e16c725` still decodes |

Full suite after the change: **755 tests, 755 pass** (was 743). Targeted: `node --test tests/pack.test.js tests/packhard.test.js tests/saveui.test.js` → 20/20.

### 10.2 What was measured, in the right units

| Save | Plain bytes | RPP1 bytes | gzip bytes | RPP1 chars | base64(gzip) chars |
| --- | --- | --- | --- | --- | --- |
| q140 (35 years) | 5,546,712 | 1,681,709 | 1,260,341 | 896,911 | 1,680,456 |
| q400 (100 years) | 12,522,423 | 3,036,495 | 2,122,554 | 1,619,464 | 2,830,072 |

- In **bytes**, gzip wins by 25 % (q140) and 29 % (q400).
- In **characters**, which is how `localStorage` charges quota, RPP1 uses 47 % / 43 % fewer.

Chrome 158 from `file://`: quota **5,177,808 characters (~4.94 MiB)**, measured by filling storage, not assumed.
A 100-year save is 1,619,464 characters packed. **Three** full-career slots fit (4,858,392 chars, 4.63 MiB); the
fourth throws `QuotaExceededError`. That is the real limit of the synchronous storage path, and it is why IndexedDB
(PR #51) remains necessary rather than optional.

### 10.3 Workers and native async compression

| Path | q140 | q400 | Main thread blocked |
| --- | --- | --- | --- |
| sync `packText` | 130 ms | 375 ms | all of it |
| blob worker (pack in worker + clone both ways) | 204 ms | 290 ms | ~11–13 ms (clone) |
| gzip via `CompressionStream` (async) | 124 ms | 265 ms | stream setup + chunks |

- A **blob worker does work from `file://`** in Chrome 158; a worker script file (`new Worker("src/pack.js")`) is
  blocked with `SecurityError`. If a worker is ever wanted, it must be built from a Blob.
- Worker packing is lossless and moves 375 ms off the main thread for ~13 ms of cloning at 12.5 MB.
- **Not adopted here.** The game is turn-based, the tick at 100 years already blocks for 470–530 ms, and this branch's
  synchronous `sv`/`ld` are scheduled to be replaced by PR #51's async adapter. Adding a worker to code that will be
  discarded is complexity without a shipped benefit. The numbers and the caveat are recorded for the adapter owner
  in §10.5.

### 10.4 Main-thread responsiveness at 100 years

Measured on the q400 career in Chrome, six advances: `tick()` 470 ms median / 521 ms max; `saveText` + pack +
`localStorage.setItem` 451 ms median / 496 ms max. The save is ~40 % of the blocking before the next player
decision; the simulation itself dominates. Packing is not the bottleneck worth optimising in the synchronous path.

### 10.5 Recommendation for the storage adapter (PR #51 / ChatGPT `storage-ui-integration`)

1. Keep RPP1 for **any synchronous `localStorage` fallback** (it is the only path that fits in characters).
2. When writing to **IndexedDB**, prefer `CompressionStream('gzip')` and store the `ArrayBuffer`/`Blob` directly
   (25–29 % smaller than RPP1 in bytes; no base64 overhead). Decompression is async, so `sgGet` already has the right
   shape for it; a format prefix ("RPGZ:") keeps both readable.
3. If packing ever feels slow inside the adapter, a Blob worker is viable offline, costs ~13 ms of cloning and keeps
   the main thread free; do not create a second storage adapter to get it.

### 10.6 Interface defects found by using the screen, and fixed

- **Empty slots had no “Save here” button.** `slotC()` returned early for an empty slot and dropped the button, so
  the Load career screen could not create a save at all; only slots that already held a save could be overwritten.
  A damaged slot had the same problem, making it impossible to replace a corrupt save from the interface. Both now
  render the button (a damaged slot says “Saving here replaces it”).
- **No size information.** Each slot now shows its stored size (e.g. `1.5 MB`) and the drawer reports total usage
  (“Saves use 4.6 MB in this browser. If a save will not fit, export a career to a file.”), so a player can see the
  ceiling before hitting it.
- **Failure message did not name the slot or reassure about the old save.** It now reads: “Could not save to slot 1:
  browser storage is full. The earlier save in that slot is unchanged. Use Save & Load → Export …”. Verified in
  Chrome that the stored slot is byte-identical afterwards and still loads.
- **Phone layout squeezed slot text to one word per line.** At 420 px the row now wraps its buttons under the text
  (`.slotc` in `src/ui3.css`); the drawer has no horizontal overflow.

Evidence: `reports/screenshots/save-hardening/01-four-slots-at-limit.png`,
`02-failed-save.png`, `03-drawer-420.png`; `node tools/save-ui-check.js` reproduces the whole flow with real clicks.

### 10.7 Still open

- Only Chrome tested; Safari and Firefox storage limits and worker rules are unverified.
- Four full-career slots do not fit in `localStorage`; only IndexedDB resolves that, and it is not merged.
- Decoding is still synchronous on load (150 ms at 100 years); acceptable for a load screen, but a future async
  adapter could decode gzip off-thread.

## 11. BL-034: long-career simulation performance (Dec 5, second assignment)

Issue #65 assigned BL-034 after the storage work, explicitly **not** BL-039 (PR #51 already changes that rumor
audience). Scope: profile the real engine at several career ages, optimize only measured bottlenecks, prove that the
simulation decides exactly the same things, and avoid files another branch is editing.

### 11.1 What was actually slow (a correction to the backlog numbers)

BL-034 was written from a 91 ms tick early in a career, where `V()` was ≈19 % and `stepS` ≈17 %. At a hundred years
that is no longer true. `node tools/perf-careers.js 400 OH D 42 20` (simulation only, `tick(1)`, no save, no render)
shows the real distribution:

| Career age | Tick p50 | Tick p95 | Share of the tick |
|---|---|---|---|
| q20 | 36.2 ms | 84 ms | `V` 5.8 %, `usd` 5.7 %, `beliefTerm` 5.5 %, `proj` 4.1 % |
| q100 | 30.7 ms | 184 ms | **`comebacks` 22.3 %**, `V` 7.1 %, `post` 6 %, `proj` 5.5 % |
| q200 | 31.8 ms | 410 ms | **`comebacks` 49 %**, `post` 6.4 %, `proj` 3.5 % |
| q400 | 47.8 ms | 936 ms | **`comebacks` 62.1 %**, `proj` 4.8 %, `post` 4.2 % |

The first measurement trap was mine: calling `tick()` without an argument makes it autosave, so the profile was
dominated by `src/pack.js` (43 % checksum, 18 % compressor). `tick(1)` is the engine alone.

`comebacks()` (campaign.js) already had a per-quarter cache, but its key contained `Object.keys(pool).length`. Every
retirement, appointment and comeback in a quarter changes that length, so the cache was thrown away and the whole
pool (4,495 people at 100 years) was re-scanned and re-sorted — hundreds of times in an election quarter. That is a
quadratic-by-accident cost that only appears late in a career.

### 11.2 What changed

- **`comebacks` index** (`src/campaign.js`): the pool is scanned **once per party and chamber per quarter** into one
  base list, and each race reads from it. State chambers share one list (the code does not test the state there);
  federal races filter the base list by state, which is the same list and the same order the old code produced. The
  base list is rebuilt when the quarter changes and reset by `campInit()` on new game and load, so a loaded world
  can never see the previous game's people.
- **Bill-summary cache for vote clones** (`src/office.js`): `bx()` walked every provision and every group/faction
  stance for **every member's vote**, because `bv()` hands it a fresh clone object and the existing `WeakMap` could
  never hit. The summary of a provision array is now kept for the quarter (and for the same deficit), so a ballot
  computes it once instead of once per member. Real bills keep their old per-object cache, so no behaviour changes.
- Deliberately **not** done: memoizing `V(member,bill)` itself (smaller gain, much larger proof burden), worker
  threads or parallel ticks (the simulation is a single ordered stream; splitting it would change results and the
  game is turn-based), history pruning (the owner's rule: no reduced world fidelity), and any reformatting.

### 11.3 Results (same machine, same revision except these two files)

Node, simulation only, 20-quarter windows at each checkpoint:

| Career age | p50 before → after | p95 before → after |
|---|---|---|
| q20 | 36.2 → **31.7 ms** | 84 → **71.6 ms** |
| q100 | 30.7 → **27.4 ms** | 184.2 → **67.6 ms** |
| q200 | 31.8 → **29.7 ms** | 409.9 → **90.9 ms** |
| q400 | 47.8 → **39.5 ms** | 936.3 → **118.5 ms** |

What that means in play: a late-career **election quarter** used to stall for up to ~0.9 s in Node (1.9 s worst seen)
and now costs ~0.12 s; the median quarter is 17 % faster at 100 years and 9–13 % faster at 5–25 years. At q400 the
remaining top costs are `proj` 12.3 %, `post` 11.4 %, `sched` 5.2 %, `comebacks` 5 %, `V` 4.5 % — broad work, not one
runaway function.

Real Chrome (installed Chrome 158, `file://`, idle career, every quarter includes `tick`, a real autosave and
`render`; `node tools/perf-browser.js 200 OH D 42`):

| | before | after |
|---|---|---|
| Quarter p50 | 122.1 ms | **116.9 ms** |
| Quarter p95 | 275.7 ms | **154.0 ms** |
| `tick` p50 / p95 | 15.1 / 168.0 ms | **13.2 / 29.9 ms** |
| Autosave p50 | 87.6 ms | 85.7 ms (unchanged) |
| `render` p50 | 17.5 ms | 17.4 ms (unchanged) |

The screen and the save were not touched by this work, which is why they are flat: the player-visible win is that
advancing through an election no longer freezes the UI for a fifth of a second at 50 years. Saving remains the
largest single cost of a quarter and belongs to the storage branch (PR #51), not here.

### 11.4 Proof that gameplay did not change

`node tools/perf-hash.js` plays a seeded career with the same player actions the QA bots use and prints an md5 of
`saveText()` at fixed quarters. The same script was run in a scratch worktree of the pre-change commit `0aed022`
(`.perf-base`, removed afterwards) and in this tree:

- OH / D / seed 42, 200 quarters: **identical at q20, 60, 100, 140, 200**.
- OH / R / seed 5, 120 quarters: **identical at q20, 60, 100**.
- TX / D / seed 271, 120 quarters: **identical at q20, 60, 100**.
- A q140 snapshot then 60 more quarters (the "same snapshot" requirement): **identical at the snapshot, q160 and q200**.

Both changes were bisected separately against that baseline; the `bx` cache alone was already identical, and the
first `comebacks` version was **not** — the check caught a real mistake (see 11.5) before it was committed.

Regression tests: `tests/perf-cache.test.js` (4 tests) — a quarter's index survives the pool growing under it, a
person seated again disappears from the list, the index is keyed by party/chamber/state and repeated calls reuse it,
a new quarter rebuilds it, the cached vote summary equals a fresh computation on every live bill before and after a
quarter, and no cache key ever appears in a save. `npm test`: **759 / 759 pass**.

### 11.5 The mistake the equivalence check caught

My first version also dropped the state from the cache key for federal races, on the reasonable-sounding theory
that a federal comeback list is national. It is not: the original predicate is
`(!FEDQ(ch) || m.st == st)`, which *requires* a state match for federal chambers and skips the test for state
chambers — the opposite of what the expression looks like. The reduced key merged fifty states' lists, and the
q7 election picked a different winner. The hash check over seeds 5 and 271 found it; the fix was to key by state and
then to build one base list per party and chamber, filtering by state for federal races. This is exactly why the
assignment's "exact saved-state equality over 60+ quarters" is a gate and not a formality.

### 11.6 Reproduction

```
node tools/perf-careers.js 400 OH D 42 20     # simulation profile at q20/100/200/400 (JSON + table)
node tools/perf-browser.js 200 OH D 42 [DIR]  # real Chrome: tick, autosave, render per quarter
node tools/perf-hash.js 120 OH R 5            # md5 at q20/60/100/120; exits nonzero on any skipped or failed quarter
node tools/perf-hash.js 60 OH D 42 <save.json># the same, from a mid-career snapshot
node --test tests/perf-cache.test.js tests/perf-hash-gate.test.js
```

### 11.7 Follow-up (same day): a gate that cannot pass falsely, and a projection baseline

**Verification defect (owner review in issue #65).** The first version of `tools/perf-hash.js` swallowed inbox action
exceptions, printed a row but exited zero after a tick exception, and a 120-quarter run only recorded q20/q60/q100 —
the requested final quarter was never compared. It now runs through `tools/hash-gate.js`, which:

- reports and fails on any inbox action or tick exception (with quarter, item and option);
- fails when fewer quarters were played than requested (an incomplete career cannot "match");
- requires every checkpoint exactly once, rejecting missing, duplicate and unexpected quarter numbers and invalid or
  empty hashes;
- always adds the requested terminal quarter to the comparison set (q120 is now compared, not inferred).

Exit codes: 0 clean, 1 any simulation/checkpoint failure, 2 the starting snapshot could not be loaded. `npm test`
adds `tests/perf-hash-gate.test.js` (6 tests): a stub game with an injected tick failure and an injected inbox
action failure must fail; a spawned real 6-quarter CLI run must include q6 and exit zero. `tools/perf-careers.js` now
counts failed actions/ticks, prints them and exits 1 instead of silently skipping them.

**Bottleneck attribution.** `proj()` is called only from `evidence()` — 3.7 calls a quarter at q400, 282 ms per 20
quarters, and **zero `rnd()` calls**. The profile's `post node:inspector:115` entry is V8's inspector
`Session.post` (the profiler itself), not the inbox: measured directly, the inbox `post()` body costs 0.035 ms per
quarter (59 calls, 0.71 ms over 20 quarters). No inbox change was justified and none was made.

**Change (`src/politics.js` only; no open PR touches it).** Every hearing replayed the same no-bill baseline:
two state clones and eight quarters of `sched`/`stepS`. The baseline is now cached by state object, quarter and
multiplier override, validated against the **full state text** (`JSON.stringify(state)`). If a law is enacted, a
ruling applied or a budget changed between two hearings, the text differs and the baseline is recomputed; the cache
is outside saved state and every hit is copied, so a caller cannot poison it.

**Measured, same state, one process, arms interleaved to cancel machine drift** (`tools/bench-proj.js`, q360,
6 bills × 20 rounds): 5.405 → 4.492 ms per call and 4.411 → 3.552 ms per call (**−17 % / −19 %**). Isolated at q400
(`tools/perf-proj.js`): `proj` total 282 → 212 ms per 20 quarters (−25 %), p50 3.33 → 2.33 ms. That is roughly
2.5–3.5 ms less work per late-career quarter (3.7 calls, ~71 % baseline hits). End-to-end wall-clock rounds on this
machine were too noisy to quote (the same tree varied 31–71 ms per quarter between rounds while other agents ran), so
the component measurement is the evidence; the tick effect is that component delta.

**Gameplay equivalence.** Same three arms as 11.4 plus OH/R/seed 5, run against a scratch worktree of `7615eed`:
OH/D/42 200 quarters identical at q20/60/100/140/200; OH/R/5 120 identical at q20/60/100/**120**; TX/D/271 120
identical at q20/60/100; a q140 snapshot + 60 quarters identical at q160/q200. `npm test`: **765 / 765** (759 +
6 gate tests + 2 projection-cache assertions added to `tests/perf-cache.test.js`).

### 11.8 Follow-up: the next profile, and a Chrome pass on the current head

**Where the remaining quarter time goes.** `node tools/perf-careers.js 400 OH D 42 20` on the head (`5b374b2`), 20-quarter
windows, self time from the V8 profile:

| Career age | Tick p50 | Top six entries (share of profiled window) |
|---|---|---|
| q20 | 53.9 ms | `V` 7.5 %, `beliefTerm` 5.7 %, `hn` 5.5 %, `stepS` 5.3 %, `cl` 5.0 %, vote wrapper 4.4 % |
| q100 | 38.2 ms | `V` 7.5 %, `pjBase` 6.5 %, `beliefTerm` 5.9 %, `organize` 4.4 %, `proj` 3.6 %, `cl` 3.3 % |
| q200 | 33.1 ms | `V` 6.6 %, `organize` 6.1 % (an election window), `pjBase` 6.0 %, `beliefTerm` 5.5 %, `ecStep` 4.0 %, `proj` 3.4 % |
| q400 | 56.7 ms | `pjBase` 9.1 %, `proj` 6.0 %, `V` 4.6 %, `sched` 3.9 %, `stepS` 3.9 %, `hn` 3.1 % |

No function reaches 10 %, and at q400 the top six are 30 % of the window: the rest is the long tail of the real simulation.
The vote model is 4,152 calls a quarter and its bill summary hits the per-quarter cache (`bx` 4,172 calls, same share);
`comebacks` — 62 % of a q400 tick before `7615eed` — appears in no top-six at any age. The hotspots the handoff named
(`sched`, `comebacks`, `V`) are therefore finished as far as profiling can show; there is no remaining single-function win
of the kind those two changes made.

**Why the projection baseline's validation is not trimmed.** `pjBase` validating the cached baseline is now the largest
single entry (9.1 % at q400). Measured composition of a q400 state (100 KB of JSON): `laws` **72 %** (law item records
47 %), `hist` 8 %, `en` 8 %, `ec` 6 %, `jx` 4 %. Three cheaper signatures were considered and rejected:

- skip `hist`/`it.out`, or compare only `laws` while inside one quarter — each of those fields is written by provisions
  and steps the baseline replays, and a missed change freezes a stale projection into hearing testimony (`b.tst`), which
  feeds `V()` and so the saved roll calls;
- return only the three numbers `evidence()` reads — `A`'s full state is used by `drafting.js` (`rev(A)`), `econui.js`
  and `tests/m8.test.js` (`A.ec.hh[0].disp`);
- version counters bumped by each mutator — the cross-file protocol the earlier review already ruled unsafe, because
  court rulings, budgets and orders change a state between hearings.

The cost is ~1–2 ms inside a quarter whose simulation is 13–15 ms in Chrome, and it buys projections that cannot go stale.
No code was changed this session.

**Chrome pass (real Chrome 158, `file://`, 200 quarters, OH/D/42), cross-over design.** The first run of a pair is
systematically slower here, so the two trees alternate which runs first (order: base, head, base, head, head, base, head,
base). Base is a worktree of `7615eed`; head is `5b374b2`. The machine changed regime midway (a quiet window opened),
so both regimes are listed rather than averaged into one misleading number:

| Run | Tree | Tick p50 | Quarter p50 | Autosave p50 | `render` p50 |
|---|---|---|---|---|---|
| 1 | base | 24.8 ms | 214.5 ms | 149.1 ms | 34.1 ms |
| 2 | head | 23.4 ms | 189.5 ms | 133.9 ms | 29.2 ms |
| 3 | base | 24.7 ms | 206.4 ms | 148.2 ms | 31.2 ms |
| 4 | head | 23.0 ms | 194.2 ms | 142.5 ms | 28.5 ms |
| 5 | head | 14.8 ms | 131.0 ms | 93.7 ms | 19.0 ms |
| 6 | base | 13.1 ms | 118.6 ms | 86.8 ms | 17.6 ms |
| 7 | head | 13.2 ms | 117.3 ms | 85.8 ms | 17.7 ms |
| 8 | base | 13.3 ms | 115.0 ms | 85.2 ms | 17.3 ms |

All eight runs: 0 page errors, 6,046 KB save at q200, 3,847 DOM nodes, 91.7 MB heap — identical between trees, as expected
for a change that touches no saved field. **Noise calibration:** autosave and `render` were not touched by either commit,
yet they moved 149 → 85 ms with the machine regime and up to 6 % between arms. The projection cache removes ~2.5 ms from a
~117 ms quarter (2 %), below that floor: the head is ahead in the two runs where it ran second and behind or level when it
ran first, which is the order effect itself. The honest statement is the one 11.3 made: the quiet-window head figures
(p50 117–131 ms, `tick` 13.2–14.8 ms, autosave 85–94 ms, `render` 17.3–19.0 ms) reproduce the post-change column exactly, so
the current head is at parity in the browser and the cache's gain lives where it was measured — in the Node component
profile of 11.7.

**Gate evidence on the head.** `node tools/perf-hash.js 120 OH R 5` → `ok`, checkpoints 20/60/100/120, 0 action errors,
`problems: []`, exit 0. `node tools/perf-hash.js 200 OH D 42` → `ok`, checkpoints 20/60/100/140/200, exit 0.

**Still pending.** PR #51 (storage / long careers) is still open, so the post-merge re-verification cannot run. When it
lands, on the merged tree: `npm test`, `node tools/perf-hash.js 120 OH R 5`, `node tools/perf-browser.js 200 OH D 42`;
both branches touch `src/office.js`.

### 11.9 Follow-up: what one "Analyze bill" costs the player

The desk's Analyze button (`an()`, `src/sim.js`) makes three `proj` calls: the bill and its no-bill baseline at the
central multiplier, then the bill at 0.6 and 1.5 for the uncertainty line of the bill impact panel ("if behavior responds
weakly (×0.6) to strongly (×1.5), unemployment ends …"). Each call replays eight quarters of the real state; the baseline
is shared through `pjBase`, so a click in a quarter where a hearing already ran is one baseline lookup and three bill
replays, not six simulations.

Node harness (OH/D/42), wall time around `an()` only, `render` stubbed, four-sentence draft:

| Career age | First analyze in the quarter | Identical re-analyze | Title edited, same quarter |
|---|---|---|---|
| q1 | 11.7 ms | 5.8 ms | 4.1 ms |
| q20 | 5.9 ms | 5.0 ms | 3.6 ms |
| q100 | 5.3 ms | 4.7 ms | 4.7 ms |
| q200 | 7.6 ms | 6.9 ms | 6.7 ms |
| q400 | 13.6 ms | 11.2 ms | 11.6 ms |

Only the q1 row is a genuinely cold baseline; at later checkpoints the quarter's hearings have already filled the cache,
which is why q20 is faster than a fresh career. An eight-sentence draft (six provisions) at q399 takes
22.2 / 12.4 / 10.9 / 14.7 / 11.8 / 11.9 ms over six runs (median 12.1 ms) and still makes exactly three `proj` calls.
This machine is volatile (11.8's browser pass moved 15 % between arms): the same five runs at q400 later in the session
measured 17.3–27.3 ms (median 19.7), so these figures are a range, not a constant.

Chrome 158, `file://`, 1440×900, 200 quarters, 6,047 KB save, seed 42; click to painted = the block plus two animation
frames:

| Case | JavaScript | Click to painted (median) | Slowest of the runs |
|---|---|---|---|
| First analysis of a new career (cold baseline) | 23.2 ms | 26.6 ms | 26.6 ms |
| Re-analyze, new career (5 runs) | 7.7 ms | 9.5 ms | 20.8 ms |
| Re-analyze at q200 (5 runs) | 8.2 ms | 9.8 ms | 19.9 ms |
| Eight-sentence draft, 7 provisions, q200 (5 runs) | 9.5 ms | 11.6 ms | 24.0 ms |

No page errors. The worst case is about one and a half frames at 60 Hz, and only once per career; every later click is
half a frame. Typing does not analyze, so the desk never runs this on input. No code was changed.

Two shortcuts were measured and rejected. Dropping the baseline lookup on the two range calls (they read only `.B`):
a q399 cache hit is `JSON.stringify` 0.435 ms + `JSON.parse` 0.220 ms = 0.66 ms for a 103 KB state, so the two lookups
are ~1.3 ms of an 11 ms warm click, below a frame, at the price of a second calling convention for `proj`. A `.B` cache
keyed on provision text and multiplier would save the three bill replays, but re-analyzing after an edit is already
9.8 ms to painted, and a stale-`.B` hazard belongs to the same class 11.8 refused. The range itself is not removable: it
is what the impact panel's uncertainty line reports.

**Reproduce:** `node tools/perf-proj.js 400 OH D 42` now prints the drafting-desk timing beside the projection phases.
PR #51 is still open (checked this session), so 11.8's post-merge re-verification remains pending.
