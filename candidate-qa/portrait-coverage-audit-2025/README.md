# Portrait coverage audit, 2026-12-21

Exact candidate: #516, 42b616b4c6fbab2597d52ea113d5b19521319fc1.

Run each script from a writable output directory, with the absolute path of the exact checkout's desktop-preview as the first argument. Uses actual packaged classic JS script order inside V8, with DOM adapters; does not render or physically decode the images. See hosted run 50846231391 for physical image and desktop browser qualification.

- coverage-wide-2025.cjs: all fifty states, one deterministic seed and alternating party per state, q0 and q1; records all roster mappings and exact save/load comparison. 77,257 assignments, 100/100 save checks, no gaps or errors. New Hampshire 399 home House members exhibits duplicate identities; other 49 home Houses tested have no duplicate identity.
- nh-portrait-capacity.cjs: New Hampshire at q0/1/4/12, synthetic metadata-only catalog scaling (1000/1200/1500), reset and restore actual saved map/RNG; no synthetic art rendered or distributed. 1500 has zero shared members in these four fixtures. At q12 the base roster is 1205. This is an experimental planning target, not a permanent capacity guarantee. Roster grows as former politicians remain in the archive.

No production code change; these receipts are extra diagnostics and do not replace the hosted gates. Runtime files and candidate identity are unchanged.

The two Field PNGs are exact unedited Windows Chromium screenshots from artifact 17457771182 of hosted run 50846231391 (verified ZIP digest 258c3a89cad762067977df3cd1c3050bae4409f48ba0d724f5f40c222926f387). The historical Marcus Dietrich repro shows the painted face at both widths with no missing image. At 1440 the text still wraps into multiple short lines; this is not visual perfection and the scoped CH111 graphics work is the appropriate next change.

- portrait-career-long-2025.cjs: four sample careers (OH/NH/AL/CA), 60 quarters each. Six snapshots per career (q0/4/12/24/40/60). 24 snapshots, 26,633 roster assignment checks, 20,469 returning character comparisons, 0 changed identities, 0 invalid paths or gaps, 24 exact save/map/RNG reload checks, 0 allocation errors. Max roster 1,875 at NH q60. Long-running archives make a finite static 1,500 library insufficient to guarantee universal unique portraits indefinitely; separate active/archived policy and scalable generation must be treated as future work, without changing prior displayed faces.
