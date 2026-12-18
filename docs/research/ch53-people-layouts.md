# CH53 research note — People directory and legislative rosters

Status: design reference note for the CH53 comparison overlay (2026-12-17). No new institution was simulated; the People screen presents existing game data (members, leadership, committee seats, caucuses, trust and memories). Links are listed for verification and were **not re-fetched** in this session; do not treat page details as freshly verified.

## Real reference points

- **U.S. House member directory and leadership**: official member directory, party leadership, committee rosters and ranking members (house.gov; e.g. `https://www.house.gov/representatives`, `https://www.house.gov/leadership`). A public roster typically gives name, state/district, party, and leadership/committee roles; committee pages list chair, ranking member and party split.
- **U.S. Senate**: senators directory, leadership, committee membership and party conference/caucus membership (senate.gov; e.g. `https://www.senate.gov/senators/`, `https://www.senate.gov/committees/`).
- **State legislatures**: Ohio General Assembly member and committee lists (ohiohouse.gov, ohiosenate.gov), plus state legislative rosters generally; states differ on district naming, leadership titles and committee publication.
- **Caucuses and informal groups**: congressional and state legislative caucuses publish membership and concerns separately from formal committees; the game already models these through `G.cau` (bipartisan flag, concern, chair, members) and caucus votes through `V()`.
- **Trust/relationship presentation**: real institutions do not publish interpersonal trust scores; the game's `rel`, `mem`, `al`, `fd` and `rv` are game-model relationships. The overlay presents them as the game defines them (friendly ≥15, wary ≤−15, cordial with memories between), never as external ratings.

## Findings applied to the overlay

1. **Separate directories from leadership and committee views.** Real users look for "who holds the gavel" (A), "who sits on this committee/caucus and where do they stand" (B), and "find a specific colleague and open their file" (C). The three CH53 compositions map to those tasks rather than reshuffling the same gallery.
2. **Party labels are always explicit words**, not color alone (`Democrat`, `Republican`, `Independent`), matching the baseline `PB()` semantics and avoiding mislabeling independents.
3. **Committee/caucus facts are shown as recorded** (chair, ranking member, party split, member count, your seat/membership, bipartisan flag, concern). Empty caucus state says no caucuses have formed yet rather than inventing one.
4. **Relationship bars are neutral-centered** (−100 to +100) with text labels; exact trust numbers appear only where the model records a relationship/memory, not as fabricated opinion.
5. **No invented connections**: leadership rail and quick picks come from `G.ld`, `G.cm`, `G.cau`; context cards are the baseline right-column data moved, not new claims.
6. **Identity continuity**: one painted face per visible person; when a view contains more people than distinct faces, later duplicates show initials with an owner link; saved faces are never changed.

## Deliberate simplifications

- District names/boundaries in Republic are fictional; the overlay shows the game's existing state/office/job/seniority fields, not real district shapes.
- Real legislatures publish roll-call and financial disclosures; CH53 does not add new data sources or fetch external rosters.
- Near-duplicate face analysis uses a face-crop MAE/correlation research metric over 100 catalog identities, not a trained face recogniser.
- The overlay is a default-off comparison candidate; production People, saves, artwork and the V8.4 ZIP are not changed.
