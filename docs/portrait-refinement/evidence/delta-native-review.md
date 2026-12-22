# Concurrent portrait delta review

Reviewer: `/root/portrait_visual_review`  
Date: 2026-12-22

All **21 native paintings** in the three newly assigned families were fetched from the exact GitHub commits below, verified against Git blob hashes, and visually inspected. Each actual `pface.js` explicitly declares `abcdefg` chronology. The relevant `index.js` catalog entries and source hashes are preserved in the receipts. No runtime files or artwork were edited.

| Family | Exact commit | Native stages | Result |
| --- | --- | ---: | --- |
| studio2043 | `7fffdac716efc0faa5a7b58267c7977616a71409` | 7/7 | no-material-issue-seen |
| studio2044 | `9dff2f78dbb4e83be2b89d42312294f400bee0b2` | 7/7 | advisory |
| studio2142 | `87a5a69266dfdd18cabf447fb70db963378d2e43` | 7/7 | advisory |

**No new conspicuous anatomy or identity blocker was found in these three families.** The advisories below are specific continuity observations. There are **zero actual-game acceptances and zero final artistic acceptances** in this report.

## Family observations

### studio2043

All seven native stages retain recognizable eyes, nose, lips, freckles, chin/cheek marks, curled hair, navy jacket and cream blouse. Face and neck age cues progress coherently. No conspicuous anatomy, identity, background seam or destructive framing defect seen.

| Stage | Age | Native observation |
| --- | --- | --- |
| a | 18–24 | Youthful face, freckled skin and curled red hair; visible ear, eyes, nose and lips appear coherent. No conspicuous malformed feature seen. |
| b | 25–34 | Recognizable face and hair maintained, with slightly stronger eye/cheek definition than a. Pose and framing remain close. |
| c | 35–44 | Fine facial and under-eye detail increases while eye direction, freckles and recognizable structure remain coherent with b. |
| d | 45–54 | Stronger face/neck creasing and limited front hair graying extend the earlier stages. No conspicuous identity or crop break seen. |
| e | 55–64 | Face/neck aging and hair transition continue plausibly. Painted jacket and background remain coherent with d. |
| f | 65–74 | Older eye/cheek/neck detail and fuller gray curls retain identity. Hair-volume change alone is not treated as a defect. |
| g | 75+ | Strong old-age facial/neck detail follows f while retaining recognizable face, skin marks and costume. Higher source dimensions are not used as a quality score. |


### studio2044

All seven native stages retain the recognizable face, parted curls, gold stud, burgundy jacket and cream blouse. The repaired-looking c and oldest g fit the identity and painting style. No new conspicuous anatomy or identity blocker found. The d/e transition has a mild difference in facial finish to check at real game size.

| Stage | Age | Native observation |
| --- | --- | --- |
| a | 18–24 | Youthful face and parted curls with one visible gold stud. Eyes, nose, lips and ear appear coherent; framing is usable at native source size. |
| b | 25–34 | Recognizable face and pose retained with additional fine eye/cheek definition. No obvious malformed ear, hair boundary or eye conflict seen. |
| c | 35–44 | Native 1120×1400 stage retains recognizable eyes, nose, lips, earring and costume, with more facial detail than b. No new conspicuous identity drift seen. |
| d | 45–54 | Stronger forehead/eye/cheek creasing and slight graying provide readable middle-age cues. Face and pose remain coherent. |
| e | 55–64 | More gray curls and older neck cues remain plausible, while the cheek/forehead finish is slightly smoother than d. This is a mild finish advisory rather than a demonstrated anatomy or severe age failure. |
| f | 65–74 | Substantially stronger facial and neck aging follows e. Recognizable eyes, mouth, curls and costume remain coherent. |
| g | 75+ | Native 1120×1400 stage carries stronger age cues across both face and neck, retaining the recognizable identity, ear/stud and costume. No new conspicuous anatomy or crop defect seen. |

- **Advisory:** The d→e facial finish is not perfectly even: e appears slightly smoother around parts of the cheek/forehead despite additional gray hair. Both retain age cues. Check at identical actual game display size; do not regenerate solely to force every wrinkle or gray strand to increase.

### studio2142

All seven native stages retain the recognizable frontal face, curls, two studs, navy jacket and cream blouse. Later face/neck aging is coherent; no conspicuous anatomy or identity blocker found. Early a/c age distinction is subtle, and b/d use slightly different pose/face occupancy. These are bounded continuity advisories, not a final acceptance or automatic replacement requirement.

| Stage | Age | Native observation |
| --- | --- | --- |
| a | 18–24 | Youthful frontal face, full curls and two studs. Eyes, nose and lips appear coherent; no conspicuous anatomy defect seen. |
| b | 25–34 | Recognizable face remains, with slightly narrower/longer face presentation and different neckline/pose from a. This creates modest framing variation rather than definite identity drift. |
| c | 35–44 | Close in pose and facial fullness to a, with modest additional under-eye and cheek detail. The 18–24 to 35–44 distinction is subtle; no exact-age failure is asserted. |
| d | 45–54 | Additional facial creasing and limited graying provide readable middle-age cues. Pose/face occupancy is closer to b than c, creating a mild visual alternation. |
| e | 55–64 | Additional skin/neck detail and gray strands extend the sequence. Recognizable eyes, nose, smile and studs remain coherent. |
| f | 65–74 | Older face and neck cues and gray curls retain the same recognizable identity. No conspicuous eye conflict or malformed jewelry seen. |
| g | 75+ | Stronger eye/cheek/mouth/neck aging follows f, with coherent face, studs and costume. Hair volume changes plausibly; no conspicuous native blocker seen. |

- **Advisory:** a and c are visually close in pose and facial fullness; c has only subtle added aging. Confirm the intended early-age distinction in the game, without assuming every decade needs heavy wrinkles.
- **Advisory:** The b/d face presentation and neckline differ modestly from a/c/e. Check transition stability at fixed display size; no destructive crop or categorical identity change is established.

## Existing studio2041 identity collision

Different recognizable people occupy studio2041a: qualified #574 baseline has light hair and glasses; #576 exact commit has dark hair, no glasses, different facial structure, shirt/tie and background. This is an identity-key collision, not merely an age or lighting variation.

| Source | Catalog identity metadata |
| --- | --- |
| #574 baseline, and the #575/#579 fetched catalogs | `g:2, sk:[0,1], hc:3, fh:0, gl:1` |
| #576 exact commit `87a5a69266dfdd18cabf447fb70db963378d2e43` | `g:2, sk:[2,3], hc:0, fh:0, gl:0` |

Baseline a SHA-256: `3a5709bd01150d29626a5e0cbe7421b0436f5c6f51c509bfe7077c1e06072047`.  
#576 a SHA-256: `6dc1252a5333dc8a85e22d7f071ad2fd6b8f1402759bc36739a5be2ddfb564be`.  
The a-stage images differ in bytes and visibly show different recognizable people. This is not a gray-hair or age-progression disagreement. Only that a-stage pair was inspected for this collision, so no claim is made about the other six collision-stage binaries.

**Keep the collision under an integration hold.** Preserve the established saved identity and each source variant. Do not overwrite the shared key or import an entire conflicting catalog as an incidental part of another portrait correction. The review leaves the collision untouched.

## Exact native bindings

### studio2043 — 7fffdac716efc0faa5a7b58267c7977616a71409

| File | Age | Dimensions | SHA-256 |
| --- | --- | --- | --- |
| `studio2043a.webp` | 18–24 | 780×975 | `16a53aec510d949d79a465f420634c6e18c3b703cceaa1edccc035cec0cba57d` |
| `studio2043b.webp` | 25–34 | 780×975 | `26bea7d004e5c3f83c07f3efec47af11c5aa4a0a249fb97ae9e5c19cd390f1ea` |
| `studio2043c.webp` | 35–44 | 780×975 | `1af753616f40218e6568faaba6cea59a76de0197200f29772ce5d70f127c47b0` |
| `studio2043d.webp` | 45–54 | 780×975 | `346849c5028d60b3120ae7c8cd2625ba584532afc3e69b04841382be077478f6` |
| `studio2043e.webp` | 55–64 | 780×975 | `5a3745d69dc389938e4d1e96445ec1621e5be5e04f11f4fff0a2220163c00047` |
| `studio2043f.webp` | 65–74 | 780×975 | `2387796fabc2b2da6b6c5864bc67e94b317d5f44d20439b37ed90e53a0a7dafa` |
| `studio2043g.webp` | 75+ | 1120×1400 | `a588feafa78757d75b41e5ef0be61be731dcf3555683583b5ca1d1fa6fee86f3` |

### studio2044 — 9dff2f78dbb4e83be2b89d42312294f400bee0b2

| File | Age | Dimensions | SHA-256 |
| --- | --- | --- | --- |
| `studio2044a.webp` | 18–24 | 780×975 | `09c875fa7c31fddee0e574136964c4988ee5dd5beb662f465212d94445b958f4` |
| `studio2044b.webp` | 25–34 | 780×975 | `a7447b2fec7cf0f782f2f84ba5144f0313e78734828fcc53b8553f19e203382f` |
| `studio2044c.webp` | 35–44 | 1120×1400 | `05745bf93d01818b65b76eefaf6e3c8c3cb37822d8ce400310fa251bc78b7b70` |
| `studio2044d.webp` | 45–54 | 780×975 | `c83b4097641bc5caf30b49ca249f2b7176228586da94640b9ace866610bbb40e` |
| `studio2044e.webp` | 55–64 | 780×975 | `c24d5da6d68459917514a2e85fd7f8854eab346e9611f5fdbf199ef875726e62` |
| `studio2044f.webp` | 65–74 | 780×975 | `453ca61a10a8def068a597e558ff965f5b6a2f901357dc6423ebf4e014259618` |
| `studio2044g.webp` | 75+ | 1120×1400 | `d77f5039ef93f16ea215285fb2ad0b1c44e7d21f8957931dadf57ba8bb0d3b97` |

### studio2142 — 87a5a69266dfdd18cabf447fb70db963378d2e43

| File | Age | Dimensions | SHA-256 |
| --- | --- | --- | --- |
| `studio2142a.webp` | 18–24 | 780×975 | `440337f9b10788a863b80ae5b26a6064f23d70e7fd609954af35d0505873cda4` |
| `studio2142b.webp` | 25–34 | 780×975 | `14d5efec7518658bf96d41796d0cbdb75ca4550be3319d32f2b5d2956573bef5` |
| `studio2142c.webp` | 35–44 | 780×975 | `71d5ea74feb6b04bcff935e8b32c44f019764cf360e01a3d5d554e6c69110150` |
| `studio2142d.webp` | 45–54 | 780×975 | `82795de8fed9b7385f0596e07d3b555a1995a3fed55fd7951c22e23181bf1170` |
| `studio2142e.webp` | 55–64 | 780×975 | `89c5d668e0d06d129785da7d7e6a424b88732d2aa436724f67865ead8190f887` |
| `studio2142f.webp` | 65–74 | 780×975 | `f3018c9c3133534fa0075a74a344b0cb8fbda1a1b5b2e164010769e46df9cf3c` |
| `studio2142g.webp` | 75+ | 1120×1400 | `e74a4ec1127dd8c124223d43d31729d9868f295d0ab3da0aa383da6ebbd30c25` |

## Remaining checks

Render each integrated family in the creator, small roster and an opened dossier at the required desktop sizes. Exercise actual age transitions against the final active asset hashes, preserving save mapping and historical pins. Compare the mild finish/framing advisories at identical display size before deciding whether any refinement is warranted. Source dimensions or decode success cannot close these visual runtime gates.
