# V12 integrated candidate — NOT current or production

This is a separate review snapshot from playtest/current f50e61f4f7f21f527f57e780a86b25ecdf9f769e. The historical repository root is not the game. Runnable bytes live at desktop-preview/. Source PRs #471–476 and #478 carry patch/build files, not replaced historical runtime files. #480 carries the Stories/typography source patch. #479 remains closed.

The owner reported Defender resolved on Dec 20. No Defender settings changed, no exclusion, no quarantine restore. Native Windows requalification on this exact candidate is still required.

Reconstruction: SHA-verified V12 archive (8898f311...), exact #472 court builder (manifest 8e3907d7...), then exact #473, #475, #476 guarded builders (8bb391cb..., 5c17ca07..., a2791c6d...). Match #480's four source hashes and apply the patch (dc0b04c2...). Apply the nonoverlapping #474 precinct and #478 readability unified patches after successful dry application, then the #65 7894734340 federal permitting jurisdiction correction. Recompute manifest hashes only for changed files and replace only the candidate launcher pin. All 20 changed paths were checked against the prior GitHub desktop-preview blob IDs. 693 assets unchanged; 858 package files, 852 manifest entries.

Run from candidate checkout:
    node candidate-qa/verify-candidate.cjs desktop-preview
    node candidate-qa/check.cjs desktop-preview patched candidate-qa/retest.json

Observed: #472, #473, #475 and #476 VM suites passed; 67/67 new controlled checks (including 3 seeds × 8 real quarters, 45 HTML-generation checks, Stories, permitting and precinct) passed. Executive DOM refinement falls back with the VM's stub DOM: this is not an actual browser test. Default and rollback HTTP checks both 5/5. Chromium wrapper is installed but the executable is absent in the test environment. No visual acceptance, full historical/CI regression, full balance, Windows or independent review claim. Do not promote playtest/current or merge before these gates. No newly published ZIP.

## Follow-up #481 (portrait integrity)
Dry-applied exact 03d66d51 portrait source patch on the integrated candidate: 12 source files; no asset changes. Static portrait audit passes 157 source files, 148 catalog identities, 668 stage hashes and 16/16 reserved compatibility cases. Node controlled fixture (OH seed 1219, same actual filing) returns Marcus Dietrich painted asset c102_21b.webp at 34/82/104 sizes and after save/reload; actual file exists, zero shared groups, unassigned identity produces monogram. Browser decode, broken-image event and screenshot comparison still outstanding; large wider-world coverage gaps remain. Reran 67/67 controlled checks, four focus suites and incumbent 9/9. Native Windows and full regression remain pending. Subsequent #482 supplemental 36-identity art overlay is not included (separate V11-qualified candidate; must requalify against exact V12 before incorporation).
    node candidate-qa/portrait-check.cjs desktop-preview patched
