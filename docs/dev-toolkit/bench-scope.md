# Scope-aware reading vs the lexical dependency map — f26cc9467 (Node v26.14.0)

Attribution on 12 sampled symbols: 1223 call sites counted by the lexical map, 1064 by the scope-aware map; 159 were calls to a local binding of the same name.
Across the whole tree, 1289 call sites are local; cross-file references fall from 49023 to 38936.

| Symbol | Declared in | Lexical calls | Scoped calls | Dropped | Files no longer listed |
|---|---|---|---|---|---|
| who | src/congress.js | 227 | 227 | 0 | - |
| add | src/almanac.js | 178 | 25 | 153 | src/congress.js, src/alliance.js, src/pface.js, src/beliefs.js |
| esc | src/util.js | 400 | 400 | 0 | - |
| sn | src/ui.js | 180 | 180 | 0 | - |
| remember | src/office.js | 187 | 187 | 0 | - |
| lgConf | src/office.js | 5 | 5 | 0 | - |
| saveText | src/sim.js | 5 | 5 | 0 | - |
| tick | src/sim.js | 2 | 2 | 0 | - |
| distSync | src/congress.js | 1 | 1 | 0 | - |
| seatIn | src/campaign.js | 4 | 4 | 0 | - |
| mk | src/almanac.js | 34 | 28 | 6 | src/energy.js, src/almanac.js |

Build: 597.2 ms lexical, 888.8 ms scope-aware (48.8% more), +41.3 MB heap.
Symbol ranking is identical: true.

Counts are not a correctness proof: a local binding shadowing a global makes the dropped call wrong to attribute to the global, but the analyser does not model `with`, `eval` or computed globals. Hand-written fixture expectations are in `tests/dev-toolkit-scope.test.js`.

