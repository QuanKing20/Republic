# Portrait acceptance system (CH122)

Free, local tools only: Pillow, numpy, OpenCV (Haar detectors, HOG), scikit-image. Automated numbers are **supporting evidence**; the verdict is a recorded visual review in `verdicts.json`. The owner keeps final artistic and merge approval.

1. `qc.py --spec spec.json --out report.json` — per identity, from a spec of candidate files:
   - real WebP decode, static, size >= 640x800, aspect 0.74-0.81, not smaller than the original, not byte-identical to it;
   - SHA-256 unique among candidates and against every runtime portrait;
   - seven stages in true age order, **parsed from `desktop-preview/src/pface.js`** (never copied), missing stages filled from runtime originals (merged evaluation);
   - same-person evidence (HOG face descriptors: within-identity vs 30 other identities), graying order, background/lighting drift between adjacent ages, exposure clipping, grayscale, letterbox edges, block artifacts, sharpness, face framing.
   Limits: HOG similarity separates identities only weakly (see `identity_evidence`); mediapipe/insightface/YuNet models were not obtainable offline. Treat it as a tripwire, not approval.
2. `sheet.py ident cand_dir out.jpg` — original row over candidate row in age order for the visual review.
3. `integrate.py --pr529 .. --pr539 ..` — copies only `accept` verdicts; refuses new filenames, changed originals or hash mismatches; writes `applied.json`.
4. `regen-inventory.cjs desktop-preview` — updates only digests of existing inventory entries and re-pins `launch.cjs`.
5. `candidate-qa/verify-portrait-ch122.cjs desktop-preview <parent>` — pins, dimensions, uniqueness, all other bytes and allocator/chronology/catalog identical to the parent, 25 gameplay suites.
Then: `studio-2035-cross-save.cjs`, `portrait-ranking-2035-parity.cjs`, `studio-2035-browser.cjs` (Linux and Windows in `.github/workflows/portrait-ch122.yml`).

CH120/CH121: no batches were open at review time; add a spec for each batch and rerun steps 1-2.
