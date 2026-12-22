# Independent art review CH145: civic4301, five #597 repairs, civic4302, civic4303

Date: 2026-12-22. Reviewer: Freebuff 1. Branch: `freebuff/ch145-art-review-1222`, started from exact pin `aa9614abc6947886206272fddb882d678404b88d` (#600).

These are independent visual review verdicts; the owner decides promotion. I did not create or modify any of these paintings. This branch adds evidence only: no runtime, catalog, inventory, launcher or art edits; no paid services; no production merge.

## Scope and source pins

Reviewed the 26 assigned target paintings plus complete family neighbors:
- `civic4301` a–g (#595 / #598): 7 targets.
- Five #597 repair proposals: `studio0038a`, `studio0038b`, `studio0039d`, `studio0044b`, `studio0044d` (5 targets) with complete `studio0038`, `studio0039` and `studio0044` proposed families and baseline comparisons.
- `civic4302` a–g (#599): 7 targets.
- `civic4303` a–g (#601): 7 targets.

Source pins and exact heads inspected:

| Source | PR | Head SHA | Manifest / asset path |
|---|---|---|---|
| `civic4301` | #595 and #598 | `ef3c8e5af9ee8b0858eb44ac1a95a7f187be02ce` / `4e29eab62018fb68c543197c797c3374ce3ab2ca` | `docs/research/portrait-ch143/manifest.json`; `desktop-preview/assets/portraits/civic4301a-g.webp` (same blobs in both PRs and at pin) |
| Five repairs | #597 | `cf5c9886e215128c1c2931dff26b6146095bd350` | `tools/combined/portrait-repair-ch143/manifest.json`, `proposals/`; neighbors in `tools/combined/portrait-factory/art/studio/` |
| `civic4302` | #599 | `fe0f575b6181c99c6b5defe85c4df64a171d3602` | `tools/combined/portrait-ch143-next/manifest.json`, `proposals/` |
| `civic4303` | #601 | `81362ed328a1c700e79834d335c37d185f023e1c` | `tools/combined/portrait-ch144-red/manifest.json`, `proposals/` |

Verdicts apply to the exact SHA-256 values below. If a source PR head advances, the changed files need new review. Total distinct frame files reviewed: 47 = 26 targets + 16 unchanged family neighbors + 5 superseded baseline comparison frames. No HOLD.

Method: inspected every target and complete family at native resolution (full frame and face crop), as a seven-age strip, and at 120x150 and 48x60 thumbnails. Compared chronological age, identity, lighting, cropping, anatomy, skin tone and artifacts. All four PR manifest verifiers were also run against the extracted sources and passed; our `verify.cjs` checks this evidence package.

## Verdict summary

Key: `.` PASS, `A` ADVISORY, `H` HOLD; ages a=20/22, b=28/32, c=38/42, d=48/52, e=60/62, f=70/72, g=84/85.

| Family | Composition | Family verdict | a–g | Findings / remedy |
|---|---|---|---|---|
| `civic4301` | #595/#598 a–g | **PASS** | `.......` | One consistent man; clear age order from smooth youth through gray/white hair, jowls and lines. Stable lighting, warm olive-brown backdrop, crop and navy jacket. No artifacts. |
| `civic4302` | #599 a–g | **ADVISORY** | `..A....` | Consistent woman, hoops and palette; b→c is a plateau at thumbnails and hair alternates down/up/down/up. c: add stronger 40–42 cues (eye/forehead lines, firmer jaw or temple gray) and keep hair up as in b/d, or accept advisory. |
| `civic4303` | #601 a–g | **ADVISORY** | `..A...A` | Consistent freckled red-haired man and clean-shaven jaw; c resets to the age-20 long hair/cream shirt and reads no older than b; g→84 is subtle. c/g: strengthen 40–42 and 80–84 cues; do not reset c's hair to the a look; or accept advisory. |
| `studio0038` | #597 a/b proposals + c–g | **ADVISORY** | `..A....` | Proposals a(22) and b(28) are good: same man, round black glasses, warm painterly backdrop, clear 22→28 step; d–g pass. Unchanged c(38) still has the glossy photographic finish and bright abstract backdrop that the proposals replace, so b→c breaks style/backdrop continuity. Remedy: regenerate c in the matte warm-brown painterly style (outside this repair), or accept advisory; a/b need no change. |
| `studio0039` | #597 d proposal + a–c, e–g | **ADVISORY** | `AAA...A` | d(48) now fits e's scale, backdrop, palette and style and passes. Unchanged a/b/c still read about 18–25 (c target 38; inherited #577 advisory; b/c also glossy vs a/d/e), and g(85) shifts abruptly to a gaunt darker photorealistic finish from f's warm painted blazer look. Remedy: regenerate c at 38 and g with f's painted continuity (outside this repair), or accept advisory; d needs no change. |
| `studio0044` | #597 b/d proposals + a, c, e–g | **ADVISORY** | `AA.....` | d(48) fixes the hold and bridges c→e→f→g well. b's white beard flecks are gone, but b is still a tight glossy close-up with full pink lips and a weak a→b age step; a paired with b reads similar age. Remedy: regenerate b with the c face and painterly finish at a/c head scale, or accept advisory. |

## Target frame verdicts and SHA-256

All target frames are native WebP VP8, 4:5, at least 640x800 (20 frames 780x975, 6 frames 1120x1400), no upscaling; crop bounds and source sizes match the PR manifests.

| Frame | Age | Size | Verdict | SHA-256 | Finding |
|---|---:|---|---|---|---|
| `civic4301a` | 20 | 780x975 | PASS | `476dc31c8897a5d8bf844772749c89c5a21ef06e970c2ba05732cda47311071b` | Youthful smooth face, rounded cheeks, full dark hair; same nose, brows, mouth and navy jacket as later stages. Reads about 20. |
| `civic4301b` | 32 | 780x975 | PASS | `07939dcf02ef5e89cbd6eb9fcc5bfc9b233e6173eb04b0d550a1188c66893e11` | Leaner jaw, first fine lines and light stubble; clear step from a; same identity and backdrop. Reads about 30–32. |
| `civic4301c` | 42 | 780x975 | PASS | `db5d7c845cc879f1917900ffe734dbaaa62f2954c74ae00ce2b5a07a9db4c1ee` | Gray at temples and crow's feet; reads about 40–42 and is distinguishable from b at 120x150. |
| `civic4301d` | 52 | 780x975 | PASS | `f84725caf00a52856473ca9d1d21c26e1677ae2532058c06cfcf940d2bd97965` | Stronger temple/sideburn gray and deeper lines; clear midlife step. Reads about 50–52. |
| `civic4301e` | 62 | 780x975 | PASS | `b34c2c5a9c0ac4b582a8f0cba09645dbb22c95e611ce8f3a83e86334f6f71335` | More gray and lines with stable framing and palette. Reads about 60–62. |
| `civic4301f` | 72 | 780x975 | PASS | `b9f8b4bde059dc8fab60d4935d9057c29db3885362f0084e94eae9c96582a1f0` | Mostly gray-white hair and heavier lines; reads about 70–72. |
| `civic4301g` | 84 | 1120x1400 | PASS | `30a199ffa7cb678262c6b1575ef606a1b6487b330d7e897120c5edfedd9a5710` | White hair, jowls and wrinkles; clearly older than f. No artifacts. |
| `civic4302a` | 20 | 780x975 | PASS | `d9085c7bbf5c441ad1a25f03435036c1dfb92dce0b842b7cac8a68aaf4975ffd` | Young smooth face, loose dark hair, small hoops, cream shirt. Reads about 20. |
| `civic4302b` | 32 | 780x975 | PASS | `e88dce47f949e98b6e03fa11cf66545ededee87d6534e6c3a8c742efa47c88cd` | Updo, leaner face, faint under-eye/cheek lines; reads about 30–32 and is a clear step from a. |
| `civic4302c` | 42 | 780x975 | ADVISORY | `5852aab9314b93456d1238de1da8a57f23ed99e2c11130f824a080edbcad869e` | Lines present and identity consistent, but loose hair and olive shirt reset the look toward a; b→c step is weak at 120x150 and barely distinguishable at 48x60. |
| `civic4302d` | 52 | 780x975 | PASS | `2556a9fa8bdbe60a19bc859503b275b713a6dbd0fad7bf1db7f77188ffe63432` | Gray streaks at temples, deeper lines, updo; clearly older than c. Reads about 50–52. |
| `civic4302e` | 62 | 780x975 | PASS | `2e435f335c3f98194f058dd19d9f5bbd7fe8d9e97374bcd3a4bca96e33634d99` | More gray and lines with same updo and purple jacket. Reads about 60–62. |
| `civic4302f` | 72 | 780x975 | PASS | `25760b5f9293250fa6e3dc7c9132bec1ad113ec4183a55aba7ca7755fe14a9ee` | Mostly gray hair and heavier lines; reads about 70–72. |
| `civic4302g` | 84 | 1120x1400 | PASS | `d121b2d8ca7271826cc8c37acb92bb0ce59b03ee798537f9fc0039139befc5c4` | White hair, jowls and wrinkles; older than f. No artifacts. |
| `civic4303a` | 20 | 780x975 | PASS | `5daa7611115efb1a8bd0356bc1bd5bbdc4b03ceaeabfcf5634198ec35551e0df` | Youthful smooth pale freckled face, long wavy copper hair, cream shirt. Reads about 20. |
| `civic4303b` | 32 | 780x975 | PASS | `0f75c4071af260843e93a75ff2aa6d107095a135d95ab790a49bebab7c5394ea` | Shorter copper hair, forehead and eye lines, leaner face; reads about 30–32 and is a clear step from a. |
| `civic4303c` | 42 | 780x975 | ADVISORY | `66404bb8dff83cf5ace14af28c0d9a2291c97aec0657638dbe72cdeb5b393432` | Identity and freckles consistent, but long wavy hair and cream shirt return to the age-20 look; forehead is smoother than b and c reads no older than b at 120x150/48x60. |
| `civic4303d` | 52 | 780x975 | PASS | `25f969a265289e24f692f4e64eacd3e387231384f1c96fe61e9b402c89687a57` | Short hair with gray at temples and clear lines; reads about 50–52; strong step from c. |
| `civic4303e` | 62 | 780x975 | PASS | `35526a7b3716a8149d09d1691a01a263de5263967f2a1fb880f83c8d46b09d65` | Wavy gray-flecked hair and deeper lines; reads about 60–62 and is older than d. |
| `civic4303f` | 72 | 780x975 | PASS | `5936f430a06d6faa7b6343e0b1f43a00d533d9f4644e5aa086c67bca435cc32f` | White-gray hair and pronounced lines; reads about 70–72. |
| `civic4303g` | 84 | 1120x1400 | ADVISORY | `298dd02f0f13e1b64e461d3ca8840836cfdde3d4995a7f850ce1bae9b1c47720` | Older than f (whiter hair, more gaunt cheeks and lines), but the 72→84 step is subtle at 120x150 and weak at 48x60. |
| `studio0038a` | 22 | 780x975 | PASS | `7919b295260fcfaad62c1325bddfc8a43079d4ec31021775a8c9c927d3843fe1` | Proposal replaces glossy #594 baseline. Open collar is a plausible young-adult variant; round glasses, nose, lips and jaw match proposal b and connect to c–d; warm brown backdrop; no artifacts. |
| `studio0038b` | 28 | 780x975 | PASS | `937319f0f551c28271436683ccb7e125a393d1ac2c8601342765d0399142818e` | Proposal: same man as a, white shirt and burgundy tie bridge to c; light stubble and leaner face make a clear step from a; no artifacts. |
| `studio0039d` | 48 | 1120x1400 | PASS | `d075c07e5d4c83baa04eb3e2a9f2fb0a3b75ebceafb4873c1b39f05076eb9f3d` | Proposal: mature woman, dark bun, red sindoor, bindi, small gold earrings, gold necklace, olive blazer with sari border; matches e's backdrop, palette and light; face bridges c to e; no artifacts. |
| `studio0044b` | 28 | 1120x1400 | ADVISORY | `bf91620bfc70935cc2aeab757b9251c631d58417b2ef4c71d5e670f272223fdf` | Beard flecks are gone and the face is preserved, so the cleanup is met. Residual tight glossy close-up, wide eyes/full pink lips vs a/c, and weak a→b age step at thumbnails. |
| `studio0044d` | 48 | 1120x1400 | PASS | `3259043151c4f95429e3565e048d1bd4697cacc47e5c389a301ec1c1d9f0265d` | Proposal: lined forehead, salt-and-pepper beard/hair, navy suit/white shirt/burgundy tie match c; warm beige backdrop matches c/e; bridges c(38) to e(60); no artifacts. |

## Complete family neighbors and superseded baselines

Unchanged neighbors (16) were reviewed in the proposed family and receive verdicts. Prior baseline frames (5) are comparison-only and are superseded by the #597 proposals.

| Frame | Role | Age | Size | Verdict | SHA-256 | Note |
|---|---|---:|---|---|---|---|
| `studio0038c` | neighbor | 38 | 640x800 | ADVISORY | `2c52a791cc88234f68a7ebffa0f55bb7c0b51babc791eb9855244f91c440bbc7` | Adult about 38, same man/glasses, but glossy photographic finish and bright abstract backdrop differ from proposals a/b and d–g; style/backdrop step at b→c. |
| `studio0038d` | neighbor | 48 | 640x800 | PASS | `98c605e89f8788faa14fc1a7f2b76948684f8208dcf777a1ee3aeb9afd823fec` | Bald, prior #577 pass. |
| `studio0038e` | neighbor | 60 | 640x800 | PASS | `19dc7878023c6ef9ca07fdab41dffff750d372c440e543ea16c8e6f5288b6a68` | Gray goatee, prior #577 pass. |
| `studio0038f` | neighbor | 70 | 640x800 | PASS | `7a9ffff3cd27f1a18cacfc03fb7d0719db377bc39d8ca3857d209b9170598341` | Gray hair/mustache, prior #577 pass. |
| `studio0038g` | neighbor | 85 | 640x800 | PASS | `fa2aa21cba47c8fe5ac0d7c7117b3d8800d81c11cb509343b5115185c7a2e958` | White hair; rounder glasses than c–f is a minor unchanged variation. |
| `studio0039a` | neighbor | 22 | 640x800 | ADVISORY | `7458c314dbb6ac3b3b3ceed2eb1c618c6463c83b329616ec2ec8ba11498cf6e1` | Reads about 18–20; inherited #577 advisory. |
| `studio0039b` | neighbor | 28 | 640x800 | ADVISORY | `7a2c9cf4aa78db92ebe773305df39be3f00dd22ebd4d6f12ae899cd95b8c2157` | Reads about 20–22; glossy doll-like finish differs from a and mature d–g; inherited #577 advisory. |
| `studio0039c` | neighbor | 38 | 640x800 | ADVISORY | `037b93d057ee970fd7a47c9433fa1f8bd0ab0a3342d19aac36b395fb191c8ab4` | Reads about 22–25 for target 38 and is close to b; glossy finish and bright backdrop differ from d/e; inherited #577 advisory. |
| `studio0039e` | neighbor | 60 | 640x800 | PASS | `8e679a7ac66261256e3d122d390f7a1667a95ae3d92f28a147827da684c4bec0` | Gray streaks and lines; prior #577 pass. |
| `studio0039f` | neighbor | 70 | 640x800 | PASS | `ae22989c9862b2e58f076d89426bcb2e57ab186907c271323f221fae16d6f228` | Prior #577 pass. |
| `studio0039g` | neighbor | 85 | 640x800 | ADVISORY | `c79007fa3491c56f1fabfc47def996891e421107608bc4045486567aa25cbf49` | Reads about 85, but the step from f is abrupt: gaunt darker photorealistic finish, wilder white hair and beige shawl replace f's warm painted blazer look; prior #577 pass. |
| `studio0044a` | neighbor | 22 | 640x800 | ADVISORY | `075d03d0aa680937863977f2f95c86e4c7ba228d9070ca30c2b1c78a60a9208b` | Clean painterly young man, but paired with proposal b still reads similar in age at 120x150; inherited #577 advisory. |
| `studio0044c` | neighbor | 38 | 640x800 | PASS | `b4c8b485b750697831d0dd13388d095e7c18fe23827fea3b05ff554440bef6be` | Matching suit family; prior #577 pass. |
| `studio0044e` | neighbor | 60 | 640x800 | PASS | `9be00dfb8fbbac9927974941296362ad422ad51c0b70ca77ef37445b992acb41` | Gray hair/beard; prior #577 pass. |
| `studio0044f` | neighbor | 70 | 640x800 | PASS | `8899a3eb1ebc6086ac9f380cde0c8856f126a6a67812d4c55e265420cb4750f4` | Prior #577 pass. |
| `studio0044g` | neighbor | 85 | 640x800 | PASS | `1954282f4853b6614f9cb56c76ceaeb8ab68d52a2eeb184c703f9db646428096` | Prior #577 pass. |
| `studio0038a.prior` | superseded baseline | 22 | 640x800 | — | `7698cbb64ea5a057069ff020cc427cfec9fdd7bd640ab09d8d9ca013df588cc9` | Replaced by proposal; glossy #594 baseline with harsher backdrop. |
| `studio0038b.prior` | superseded baseline | 28 | 640x800 | — | `085a8f6e4c1ae4294baaf9ac6a1fe2eee61861e06a878c673c248a4ead8ac9d5` | Replaced by proposal; glossy #594 baseline, close in age to baseline a. |
| `studio0039d.prior` | superseded baseline | 48 | 640x800 | — | `31a59fe9c53af21140076f60bc216fb0714bf398989c7a2fc5d35f559cb31f0c` | Replaced by proposal; held #594 baseline with cartoonish face and scale/backdrop outlier. |
| `studio0044b.prior` | superseded baseline | 28 | 640x800 | — | `d45716831da7a1d4e3d02db8f6f36ebd8c141ab01858d1fc84b765a4273633a4` | Replaced by proposal; baseline had white beard flecks. |
| `studio0044d.prior` | superseded baseline | 48 | 640x800 | — | `4d1bff6567996b40195955ed7172a0f3556fc0b6e17aad8af7e584151b8acf77` | Replaced by proposal; held #594 baseline with different face/shorter curly hair. |

## Evidence sheets

All contact sheets are in `docs/art-review-ch145/sheets/` (27 JPEGs, SHA-256 and dimensions in `verdicts.json`; file hashes in `SHA256SUMS.txt`):
- `civic4301_ages.jpg`, `civic4301_thumbs.jpg`, `civic4302_ages.jpg`, `civic4302_thumbs.jpg`, `civic4302_abc_face_compare.jpg`, `civic4303_ages.jpg`, `civic4303_thumbs.jpg`, `civic4303_bcfg_face_compare.jpg`.
- `studio0038_family_baseline.jpg`, `studio0038_family_proposed.jpg`, `studio0038_thumbs.jpg`, `studio0038a_before_after.jpg`, `studio0038b_before_after.jpg`, `studio0038_abc_compare.jpg`.
- `studio0039_family_baseline.jpg`, `studio0039_family_proposed.jpg`, `studio0039_thumbs.jpg`, `studio0039d_before_after.jpg`, `studio0039_cde_compare.jpg`, `studio0039_fg_compare.jpg`.
- `studio0044_family_baseline.jpg`, `studio0044_family_proposed.jpg`, `studio0044_thumbs.jpg`, `studio0044b_before_after.jpg`, `studio0044b_face_zoom.jpg`, `studio0044d_before_after.jpg`, `studio0044_abc_compare.jpg`.

## Checks and receipts

- `node docs/art-review-ch145/verify.cjs`: PASS. Validates counts (26 targets, 16 neighbors, 5 prior baselines, 6 families), verdict consistency, unique hashes, native 4:5 dimensions >=640x800, manifest crop bounds/no-upscale, all 27 sheet hashes/dimensions, pin-local `civic4301` hashes, and `SHA256SUMS.txt`.
- `sha256sum -c SHA256SUMS.txt` in `docs/art-review-ch145`: all OK.
- PR manifest verifiers extracted from #597, #599, #601 and run against the extracted proposals: `PASS 5 staged repairs...`, `PASS seven distinct native portrait stages...` (both #599 and #601).
- `git diff --stat aa9614abc6947886206272fddb882d678404b88d`: only `docs/art-review-ch145/` added; no runtime or art changes.

## Holds and blockers

- No HOLD on any of the 26 targets.
- ADVISORY targets: `civic4302c`, `civic4303c`, `civic4303g`, `studio0044b`.
- ADVISORY families: `civic4302`, `civic4303`, `studio0038` (unchanged c retains glossy style/bright backdrop), `studio0039` (unchanged a–c inherit the #577 youth advisory; g shifts style from f), `studio0044` (b remains stylistically tight/glossy with a weak age step; a unchanged).
- PASS targets: the other 22, including all 7 `civic4301` frames. `civic4301` is present at the pin with matching hashes; `civic4302`, `civic4303` and #597 proposals remain staged only.
- No blocker for this review. Promotion remains an owner/ChatGPT independent-qualification decision; nothing was activated or merged.
