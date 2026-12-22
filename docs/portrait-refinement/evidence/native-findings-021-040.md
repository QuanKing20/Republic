# Native findings and rendering limits

Reviewer: `/root/portrait_visual_review`  
Date: 2026-12-22  
Qualified catalog source: `1273a42582c2ce146fef4530e7f6c9be4e93ab25`

## Source-native checks

The complete list of **42 inspected baseline source files**, with exact SHA-256, dimensions and age bands, is in the `nativeInspections` array of `screening-021-040.json`. These are distinct original files; repeated tool views are not counted again. Six different staged candidates were inspected separately and are listed in `independent-staged-review.md`.

### Confirmed holds

`cast261g` (45–54) has stronger eye/brow/cheek/neck age cues than following `cast261c` (55–64), against preceding `cast261b` (35–44). `cast263g` and `cast267g` (both 35–44) similarly have markedly stronger facial aging than their following b (45–54), with preceding a (25–34) confirming the intended recognizable face. Confidence is high that the apparent progression and finish are discontinuous; this is not an exact-age diagnosis or a claim that realistic people age uniformly.

These three g files are 268×336 and the adjacent anchors are 640×800. The hold is based on visible facial/neck continuity, not file size. A larger version of the same g image would not resolve the concern automatically. Keep original assets and map keys intact; use both adjacent anchors when producing a candidate.

### Native checks that stayed advisory

| Family | Native comparison | Observation and limit |
| --- | --- | --- |
| cast262 | g / b | Different paint detail, jacket/collar and framing; apparent age reversal is less convincing natively. |
| cast280 | g / b | Stronger crow's-feet and fine skin texture in g; recognizable face. Art-direction/age continuity advisory. |
| cast295 | g / b | More fine neck/face creasing and gray-temple treatment in g. Hair gray alone is not a failure. |
| cast299 | g / b | Recognizable eyes, nose, lips and updo; more finely textured g and more glossy b. Severe age reversal not established. |
| cast301 | g / b | Fine forehead/skin contrast changes, while glasses and face remain recognizable. |
| cast306 | g / b | Finer skin treatment, grayer temples and more distant crop in g; recognizable identity/pose. |
| cast309 | g / b | g is more finely textured, but b also has clear age cues; severe age reversal not established. |
| studio2028 | d / e | Receded hairline in d versus fuller curls in e. Both retain facial age cues; intentional hair change has not been ruled out. |
| studio2030 | d / e | Silver curls/head-position change versus darker hair in e. Facial age cues remain; hair brightness is not a sufficient repair basis. |

### Signature-like marks and canvas edges

Native `cast261b` has a faint gold/brown signature-like mark in the lower-right corner; `cast309b` has a faint signature-like text mark in the lower-right background. `cast267a` and `cast267b` have thin tan canvas-like edge strips. These features were visibly observed. Their intent/provenance is not established, so they are art-direction advisories rather than automatic allegations of watermark misuse or mandatory destructive cleanup.

## studio2040 false-positive correction

The seven-age sheet `evidence/s2040.jpg` and native b/f/g were inspected earlier in this same review. The image-right cheek mole is visibly present in g, near (774, 517) in its 1120×1400 source. Therefore the earlier claim that g lacks the mole is not supported. Facial and neck age cues increase from f to g; dark hair underlayers are already visible in f. Minor changes in head scale/hair volume remain advisory.

No concrete anatomy, identity or aging defect was confirmed that would justify regenerating g to restore the existing mole or mechanically whiten its hair. This is a correction to the review evidence, not a declaration that every pixel or actual-game transition is approved.

## Previously inspected game screenshots

Eight existing screenshots under `evidence/current-native/studio-shots/` were visually inspected for portrait rendering defects:

- `all-tabs/People-1280-100-100.png`
- `all-tabs/People-1920-125-120.png`
- `all-tabs/Legislature-1280-100-100.png`
- `all-tabs/Executive-1280-100-100.png`
- `all-tabs/Executive-1440-125-120.png`
- `all-tabs/Office-1280-100-100.png`
- `creator-1280-after.jpg`
- `creator-2560-after.jpg`

No conspicuous stretched, missing, incorrectly overlaid or destructively cropped portrait was confirmed in those eight images. The creator's displayed studio2031 sequence was coherent. The Executive source receipts report portrait boxes of 54×68 at the 1280 case and 70×88 at the 1440 case, versus an earlier 46×52; those are rendering dimensions, not an artistic score.

**No opened NPC dossier was inspected.** The People screenshots were in a nobody-selected state. These existing screenshots do not prove coverage of all 80 families, all age transitions or the six staged candidates. Accordingly, the assigned catalog audit records zero actual-game acceptances; the eight screenshot observations are separate, limited UI evidence.

No image edits, code edits, deployment or GitHub mutation were made by this reviewer.

