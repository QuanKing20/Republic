# An experimental artwork lane, measured

This lane asks one question: with the card that runs the game's own SDXL checkpoint, can the repository produce
artwork that is good enough to compete with what already ships, and can the machines say which of their own frames are
weak? It does not replace the production environments, it does not merge the two SDXL implementations that PR #226
keeps apart, and it touches no approved portrait, no approved painting and no L-style sheet.

## The tools, compared on what they were asked to do

| Tool | Job here | Measured | Where it fails |
|---|---|---|---|
| **SDXL base 1.0**, hybrid placement | make the picture | 6 frames, 11.1–18.1 s each, peak 5800 MiB reserved, 68–73 °C | composition follows the prompt loosely: the first press room put a speaker at an empty lectern |
| **Deterministic analysis** (this lane) | measure the frame without a model | 8 numbers per frame, 0.2 s per frame | one of them did not transfer: an absolute sharpness floor rejected five good frames (below) |
| **DINOv3**, calibrated | compare a frame with an approved capture | 24 decided, 24 correct, 0 of 36 controls called | blur, docket, contrast and flat-work sit inside the control noise; it abstains (60 of 84 defects) |
| **Qwen3-VL 4B** | review a frame against its brief | unparsable JSON on 3 of 6 frames; when it answered it listed every issue beside a score of 5 | not usable as the only reviewer under a strict schema |
| **Qwen3-VL 8B** | review a frame against its brief | valid JSON 6 of 6, 1.6–6.6 s per frame, and it named a real defect: a man at a lectern in a room whose brief says empty | it cannot measure colour or palette; at 6.2 GB it competes with SDXL for the card |

The division of labour is the result, not a preference. The deterministic code decides what it can prove: clipping,
flatness, saturation, a colour cast against the approved paintings, palette distance, composition balance. The vision
model decides what needs eyes: anatomy, invented text, a subject that contradicts the brief. DINOv3 compares a frame
with a reference and is only trusted when its own screen's controls say the difference is larger than noise.

## The batch

Six directions, one frame each: three political portraits (sitting legislator, governor, justice) and three political
interiors (judicial chamber, law library, press room). One style line, short on purpose, shared by all six; what changes
is the place and the framing.

| Frame | Seconds | Palette distance from the approved paintings | Cast | Sharpness vs house | Reviewer |
|---|---|---|---|---|---|
| portrait-governor | 12.6 | 0.202 | 0.037 | 0.32 | 5 / 5, no defect |
| portrait-justice | 13.8 | 0.262 | 0.027 | 0.18 | 5 / 5, no defect |
| scene-judicial-chamber | 12.9 | 0.087 | 0.017 | 0.39 | 5 / 5, no defect |
| scene-law-library | 11.1 | 0.079 | 0.026 | 0.52 | 5 / 5, no defect |
| portrait-sitting-legislator | 97.8 (repaired) | 0.041 | 0.028 | 0.16 | 4 / 5, artefacts, anatomy |
| scene-press-room | 49.4 (repaired) | 0.208 | 0.007 | 1.05 | 3 / 5, anatomy, composition |

Consistency and variety, measured on the kept frames:

* **Consistency:** palette distance from the approved paintings averages 0.146 with a spread of 0.222; the approved set
  itself reaches 0.410 at its furthest. Every frame sits inside the house range, and none is a copy of the house median.
* **Variety:** all 6 pairs read as different pictures; the closest pair differs by 0.147 mean absolute error and the
  average by 0.201, against a 0.12 floor for "reads as the same picture".
* **Cast:** every frame is within 0.037 of the house white point, against a 0.09 floor.

### Two things went wrong, and both are in the record

1. **The sharpness floor did not transfer.** Measured at native size, the 768 px renders scored 0.0005–0.0012 against
   0.0034–0.0433 for the approved paintings, because the shipped art was rendered larger and downsampled, which adds edge
   energy a raw render does not have. Five good frames were rejected by a metric, not by an eye. The measurement now runs
   at one width (1024 px), the floor is gone from the gate, and sharpness is reported as a ratio to the house set. The
   first batch is kept under `archive-trial1/` with its record, so the mistake is evidence rather than a deletion.
2. **The first style line was cut by CLIP.** A 40-word style line plus a 20-word subject exceeds 77 tokens, and the
   model silently dropped the tail. The style line is now 21 words and the truncation warning is gone from the log.

### The repair loop

The reviewer decides which frames to regenerate; the gate decides whether the regenerated frame is acceptable.

* `portrait-sitting-legislator` scored 3 / 5 with "artefacts, anatomy". The rerun used the same subject, one repair
  phrase and a different seed, and returned 4 / 5. Both frames stay in the record.
* `scene-press-room` scored 3 / 5 because the brief says the room is empty and the first frame had a speaker. The rerun
  removed the lectern figure and was kept. The reviewer still gives it 3 / 5 for composition, so it is a candidate with a
  stated weakness, not an approval.
* Nothing was rejected outright: 2 attempts were superseded, 6 frames were kept.

## DINOv3, corrected

The recorded arm failed for a reason that is now in numbers: every screen has three controls, and a JPEG re-encode moves
the band embedding by 0.054–0.189 cosine while a blur moves it 0.039–0.076 and a cast 0.021–0.091. A re-encode and a
cast are the same size in embedding space, so no absolute floor can separate them.

`tools/qa/art-director/dinov3-calibrated.js` replaces the floor with two things:

1. **Per-screen calibration.** Each case is scored against its own screen family's controls: median, MAD-based scale,
   and the loudest control as a ceiling. A side must clear that ceiling by `k = 1` scale on both the band and the whole
   view. Every screen has three controls, so all twelve pool into their family, and the record says so per screen.
2. **A cast gate on colour evidence.** White-point shift and mean saturation, both required, plus an SSIM ≥ 0.90
   geometry condition so a squeeze or a contrast clamp is not called a cast. Floors: white point 0.0169, saturation
   0.015. The loudest control, holdout included, sits at 0.0135 and 0.012; the quietest cast at 0.0378 and 0.134.

| Rule | Decided | Correct | Wrong | Controls called | Defects missed |
|---|---|---|---|---|---|
| old arm (R2) | 24 | 15 | 9 | 9 / 36 | 69 / 84 |
| calibrated (R2c) | 24 | **24** | **0** | **0 / 36** | 60 / 84 |
| R2c, 40 holdout cases | 8 | 8 | 0 | 0 / 12 | 20 / 28 |

All 12 colour-cast cases are decided, by the gate, not by the embedding. What still fails: blur, `artInDocket`,
`textContrast` and `flatWork` are decided 0 of 12, because their band distance sits inside the control noise — and those
four operations were already decided by the Node instruments in R1. The calibrated arm abstains where it cannot tell;
a looser colour gate decides 50 of 120 with no control called, but decides squeezes for the wrong reason, and is recorded
as `scores.loose` rather than adopted.

## ComfyUI and sustained load

* `POST /prompt` with a small SDXL graph: queued, completed, one 512 × 640 PNG written to the ComfyUI output folder.
* 1134 node classes resolve. All six core classes of the graph are present. The installed custom node pack registers
  `IPAdapter` and `IPAdapterModelLoader`; `IPAdapterApply` is absent, which is a naming change in that pack, not a load
  failure.
* There are no owner-saved workflow files under `user/default/workflows` on this machine, so the check proves the
  graph machinery and the custom nodes, not a saved graph of yours. If you have one, save it there and this stage will
  list it.
* ComfyUI keeps its checkpoint resident; `/free` is called after the graph, which returned the card from 5.9 GB used to
  7.1 GB free. Without it the next SDXL stage opens on 1.3 GB and the allocator cap raises.
* Eight frames in one session: 68–73 °C, peak 5800 MiB reserved, no OOM, no stall. One frame took 97.8 s instead of ~12 s
  while the machine was busy with something else; that outlier is in the record and it is why the module reports a max,
  not only a mean.

## The owner-review gallery

`QA/screenshots/artwork-lab/gallery/index.html` — one page, three sections, 18 cards, 30 links checked, none missing:

* **Courts**, pending review: the shipped capture plus 13 directions, with the gate numbers, the one direction that
  failed the gate listed separately.
* **Laws**, pending review: the shipped page plus the three layouts for the thinnest workspace.
* **Artwork**, this batch: 6 candidates and the 2 superseded attempts, with the eight numbers, the reviewer's verdict,
  the seed and the prompt.

The page measures nothing. Every number is copied from a record, and the absent value prints as an em dash.

## What is preserved

* `src/`, the production environments and every approved asset are untouched. The batch lives under
  `QA/screenshots/artwork-lab/`.
* The L-style sheets, the nine Courts directions and the three Laws layouts are rendered, not edited.
* Both SDXL implementations keep their own evidence and neither is merged into the other: the qualified kit's revision
  `be109f6c` (PR #226) and the alternative placement on `local/sdxl-hybrid-evidence` (`49adcbc3`). This lane imports
  neither; it repeats the measured placement under its own name and says so in the file header.

## Limits

* Six directions is a sample, not a style guide. Two portraits and one interior came from a single prompt each, and a
  second seed would change the judgement of a reviewer.
* The reviewer is a 4-bit local model. It is consistent enough to route a repair and not authoritative enough to approve
  a frame; its 4B sibling cannot hold a strict schema at all.
* Sharpness, palette distance and cast are measured on sRGB PNGs, not on a calibrated display, and the approved set was
  measured after its own compression.
* One GPU, one session, one checkpoint. A different checkpoint moves every number here.

## Owner decisions this lane cannot make

1. Are these six frames good enough to enter the game's art set, and at what size and crop?
2. Which of the 13 Courts directions and 3 Laws layouts survives, if any?
3. Is the palette distance band (mean 0.146, spread 0.222) the house style, or should new artwork sit closer to the
   approved median?
