# Independent review of six existing staged portrait corrections

Reviewer: `/root/portrait_visual_review`  
Review date: 2026-12-22  
Baseline: `1273a42582c2ce146fef4530e7f6c9be4e93ab25` (#574)  
Ownership: root reports these six corrections are already owned/activated by PR #576. This reviewer made no image or repository edit and did not open a competing assignment.

## Result

**No new conspicuous identity or anatomy blocker was found in the six candidates after native comparison.** Each candidate provides a clearer relative-age progression than its baseline target while preserving recognizable facial structure, pose, costume family and background treatment. I support the six candidates on the specific visual evidence below, subject to the existing integration and actual-game gates.

This is bounded asset review evidence. It does not prove perfection, certify unseen microscopic detail, approve production merge or replace the requirement to inspect real in-game age transitions. The before/after sheets show all seven ages; native review covers every candidate, its baseline target and the listed adjacent anchor(s), not all seven native originals per family.

## Evidence examined

- `evidence/ba_a.jpg`: all seven before/after stages for studio2035, studio2036 and studio2037.
- `evidence/ba_b.jpg`: all seven before/after stages for studio2038 and studio2039.
- Six staged candidate WebPs at native source resolution, all **1120×1400**.
- Six original target WebPs from the qualified baseline.
- Native preceding anchors studio2035f, studio2036f, studio2037d, studio2037f, studio2038f and studio2039f. For studio2037e, the following f was also viewed during the g review.

## Candidate findings

### studio2035g — 75+

The replacement preserves the recognizable eye spacing, nose, lips, short curled hair, gold studs, navy jacket and cream blouse. Relative to 65–74 f, added under-eye, cheek, mouth and neck detail makes the final stage read clearly older. Its painting texture is close to the preceding anchor. I did not see an extra facial feature, a broken ear, an obvious eye-direction conflict or a harmful framing change.

The baseline g already has an older neck and skin texture; its fuller, smoother facial treatment makes the step less readable rather than proving it is anatomically wrong. The replacement strengthens the intended progression. Its denser fine texture should still be checked at real roster and dossier size for oversharp or noisy rendering.

### studio2036g — 75+

The replacement retains the face's recognizable brow shape, long nose, mouth, ear, swept hair, dark suit and burgundy tie. The more aged lower eyelids, cheeks and neck extend the 65–74 f anchor coherently. No conspicuous warped collar, duplicate facial part or mismatched eye direction was seen.

The original target already has pronounced old-age cues. The improvement is the combined face/neck progression and clearer relation to f, not simply white eyebrows or hair. Hair brightness alone was not used as an acceptance criterion. Pose and head occupancy remain plausible for the sequence at contact size.

### studio2037e — 55–64

The replacement preserves the green-hazel eyes, freckles, recognizable nose and lips, hair bun, small stud, olive jacket and dark blouse. Stronger eye/forehead/cheek aging makes the d→e step more readable while remaining younger in overall treatment than the native 65–74 f anchor. No obvious anatomical or identity break was seen.

The baseline e's smoother forehead and firmer facial treatment had made it read less aged than d in the full sequence. The candidate addresses that relative appearance without requiring a wholesale identity change. Fine freckle correspondence was visually checked for plausibility, not asserted to be a pixel-for-pixel copy.

### studio2037g — 75+

The replacement retains the recognizable face, eye color, freckles, bun, ear stud and costume. Its stronger eyelid, mouth, cheek and neck creasing follows native f coherently. The image remains a consistent painted portrait rather than introducing an unrelated finish or background. No new conspicuous anatomy defect was seen.

The baseline g already has a visibly older neck, but its firmer face makes the relative step less consistent. The replacement distributes age cues more coherently across face and neck. Loose white hair strands are not by themselves a defect; their appearance at small game sizes remains an integration check.

### studio2038g — 75+

The replacement preserves the face's recognizable eyes, nose, mouth and upward head pose, along with long hair, dark green jacket, cream blouse and warm brown painted background. Cheek, lower-eye and neck aging extends f convincingly. I did not see a new eye conflict, broken hair boundary or obvious costume seam artifact.

The baseline target has darker hair and a firmer facial treatment than f but still contains old-age cues. The replacement's combined facial progression is the improvement; demanding uniformly white hair would not be a defensible standalone correction rule.

### studio2039g — 75+

The replacement retains the recognizable face, swept hair, ear, dark suit and orange tie. Added lower-eyelid, cheek, mouth and neck detail makes it read older than native f while preserving the sequence's eye direction and pose. No conspicuous new anatomy or identity defect was seen.

The baseline g's darker hair and smoother face made the last step less readable despite existing neck/face age cues. The candidate improves that continuity. Its fine hair and skin treatment should be checked in the actual rendered game rather than accepted from source dimensions alone.

## Limits and decision

The candidate artworks are favorable for the specific changes reviewed. Native viewing did not reveal a reason to undo these six corrections. This review does not invent a new requirement that age, hair color, hairstyle, light or facial expression be mechanically monotonic.

Before a production decision, preserve the baseline and candidate hashes, verify the exact active commit, open an NPC dossier and age-transition view in the game, and retain the existing save/asset/acceptance gates. Those runtime operations were not performed by this reviewer. The separately observed creator/roster screenshots did not establish these six specific candidate transitions.


## Exact file bindings


### studio2035g

- candidate: `catalog/tools/combined/ch133-age-corrections/studio2035g.webp`; 1120×1400; SHA-256 `e8fe338400b2480d6f2369143dda11fb6211a4afbd5c5e865f3b7726afa87141`.
- baseline target: `catalog/desktop-preview/assets/portraits/studio2035g.webp`; 1120×1400; SHA-256 `4f1c16885f30f5e167dbb9919bddeb192339ae868888529e8c11a730022f17fd`.
- preceding anchor: `catalog/desktop-preview/assets/portraits/studio2035f.webp`; 780×975; SHA-256 `d5e2cb8eae3b85254fac955d86a95c0ebe3108af1c8faebd3471503ffbd922f2`.

### studio2036g

- candidate: `catalog/tools/combined/ch133-age-corrections/studio2036g.webp`; 1120×1400; SHA-256 `b76f134fb659843ef2780433790ab0b63ebad78f78358ff0dfa6fb58d08eaa06`.
- baseline target: `catalog/desktop-preview/assets/portraits/studio2036g.webp`; 1120×1400; SHA-256 `89acc71dad414bab1e2a35c2303be88228de67f648eddfe1ad96b79ba345ed16`.
- preceding anchor: `catalog/desktop-preview/assets/portraits/studio2036f.webp`; 780×975; SHA-256 `30532702c09498c1dda848393861abc60782bfa9093e3add089275a20d1ce55b`.

### studio2037e

- candidate: `catalog/tools/combined/ch133-age-corrections/studio2037e.webp`; 1120×1400; SHA-256 `c972804f639fab98dd7720ef742a6e9c4c7ec91240783da44dd9b14e06ad75b9`.
- baseline target: `catalog/desktop-preview/assets/portraits/studio2037e.webp`; 1120×1400; SHA-256 `9c2fb546a05ae625e77ccab2b97d81a1266f441c238a931519e1ccdabdc4b8d2`.
- preceding anchor: `catalog/desktop-preview/assets/portraits/studio2037d.webp`; 780×975; SHA-256 `c2f552980d4ab96c7c0b084310a7508fd85be3fd62ec2ee458a2783cf1827ac0`.

### studio2037g

- candidate: `catalog/tools/combined/ch134-age-correction/studio2037g.webp`; 1120×1400; SHA-256 `916e46fdcd30f5f8b79f0b55c4a36997d90edfd74154a630ffce22ff3553a4a3`.
- baseline target: `catalog/desktop-preview/assets/portraits/studio2037g.webp`; 1120×1400; SHA-256 `e7ece5eb6591ca1ae2e7b4a46b18bbe208e2a9f29e73e8dd665ca277eac0296a`.
- preceding anchor: `catalog/desktop-preview/assets/portraits/studio2037f.webp`; 780×975; SHA-256 `d78e72c97490dedcee86791af71f4254044ce19ee8323d8d5917e1c4e4fad693`.

### studio2038g

- candidate: `catalog/tools/combined/ch132-age-corrections/studio2038g.webp`; 1120×1400; SHA-256 `c3ac7dc52bc18827e542a33125817ebcf057ed72aa1e0098bc69189831498230`.
- baseline target: `catalog/desktop-preview/assets/portraits/studio2038g.webp`; 1120×1400; SHA-256 `d73b064e7c177019fad1d0505a666230bae3ed783e8edfafb00ebbff4d028920`.
- preceding anchor: `catalog/desktop-preview/assets/portraits/studio2038f.webp`; 780×975; SHA-256 `7da54b54131d05493c2221a5601d827f962b009cda4b087de62f94751d97c12a`.

### studio2039g

- candidate: `catalog/tools/combined/ch132-age-corrections/studio2039g.webp`; 1120×1400; SHA-256 `114890f563fc87e574a4d16194012ca3b9b043a666b7e1257b8a485a4cced225`.
- baseline target: `catalog/desktop-preview/assets/portraits/studio2039g.webp`; 1120×1400; SHA-256 `dc7823b9c39a4db56aa049ced1ea57a84bd2eec477251e764f7384238399adb9`.
- preceding anchor: `catalog/desktop-preview/assets/portraits/studio2039f.webp`; 780×975; SHA-256 `9bca19f75cbdf67bbaf0b53cde13c980411db238b6a4599122eb509bd9755fd2`.

### Comparison sheets

- `evidence/ba_a.jpg`: SHA-256 `026f8faa6316ea3ae61ab79bf01b43539c261a6c8a0326466b945c16fbd8e0d7`.
- `evidence/ba_b.jpg`: SHA-256 `04d8a1a968050340e8fa5d084246832c59b8b007ba13b42a2bd3870f92e1f52d`.
