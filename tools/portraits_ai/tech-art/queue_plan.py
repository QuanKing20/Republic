#!/usr/bin/env python3
"""Build the fixed 12-fictional-identity x 5-stage offline benchmark queue.

The plan is deterministic and does not call a model, download anything or
modify game assets. It reads the TECH-PILOT capacity diagnostic to choose
demand-targeted profiles and records both candidate model arms. Execution
requires a separate, available local GPU endpoint; see preflight.py.
"""
import argparse
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

STYLE = ("formal oil painting portrait, realistic face, subtle brush strokes, muted natural colors, "
         "head and shoulders framing with the head centered and space above it, facing the camera straight on, "
         "plain solid dark navy blue studio backdrop, soft even frontal lighting")
NEG = ("green background, olive, yellow background, teal, purple, pink, orange background, saturated, neon, "
       "cartoon, anime, 3d render, deformed, blurry, text, signature, watermark, frame, border, close-up, "
       "cropped head, profile view, side view, three-quarter view, arms, hands, extra limbs, ugly, teeth")
AGES = (28, 42, 57, 72, 85)
LETTERS = "abcde"
# Stage strengths follow the local SDXL factory pattern: anchor at 42 by generation,
# other stages by image-to-image from the 42 anchor with fixed deterministic strengths.
STAGE_STRENGTH = {42: None, 28: 0.52, 57: 0.64, 72: 0.72, 85: 0.72}

# 12 fixed fictional identities, selected from the highest summed unmatched profile
# counts in docs/research/technology-portrait-capacity-1219.json (TECH-PILOT #380):
# presentation 0/2 = woman/man, skin groups 0..7 as existing metadata().
PROFILES = [
    # id, g, skin target, skin compatibility list, descriptor, hair, color, hc, clothing, expression, glasses, facial hair
    ("taf001", 0, 2, [2, 3, 4], "woman, light olive skin, oval face, calm confident expression",
     "shoulder-length dark brown hair", "brown", 1, "charcoal blazer, cream blouse, small silver earrings", "composed", False, False),
    ("taf002", 2, 3, [2, 3, 4], "man, olive skin, strong jaw, hooded eyes, clean shaven",
     "short black hair, side part", "black", 0, "navy suit, white shirt, slate tie", "steady", False, False),
    ("taf003", 2, 2, [2, 3, 4], "man, warm tan skin, broad face, straight nose, clean shaven",
     "short dark brown hair, textured top", "brown", 1, "charcoal suit, light blue shirt, dark tie", "attentive", True, False),
    ("taf004", 0, 3, [2, 3, 4], "woman, olive skin, heart-shaped face, defined brows",
     "long dark hair tied back", "black", 0, "deep green blazer, ivory blouse", "warm", False, False),
    ("taf005", 0, 5, [4, 5], "woman, warm brown skin, round face, high cheekbones",
     "short natural coils", "black", 0, "burgundy jacket, cream top, thin gold necklace", "thoughtful", True, False),
    ("taf006", 2, 5, [4, 5], "man, warm brown skin, square face, deep-set eyes, trimmed goatee",
     "short black hair, close fade", "black", 0, "slate suit, white shirt, burgundy tie", "resolute", False, True),
    ("taf007", 0, 1, [1, 2], "woman, light skin, narrow oval face, freckles, gentle eyes",
     "auburn hair in a low bob", "red", 2, "navy blazer, white blouse, small pearl earrings", "friendly", False, False),
    ("taf008", 2, 1, [1, 2], "man, light skin, angular face, clean shaven, light eyes",
     "short sandy brown hair", "brown", 1, "charcoal suit, white shirt, olive tie", "focused", False, False),
    ("taf009", 0, 4, [2, 3, 4], "woman, medium skin, oval face, full lips, arched brows",
     "dark wavy hair at shoulder length", "black", 0, "plum blazer, light grey blouse", "calm", True, False),
    ("taf010", 0, 7, [6, 7], "woman, deep brown skin, angular cheekbones, short cropped hair",
     "short natural hair, tapered sides", "black", 0, "mustard blazer, cream blouse, small hoop earrings", "direct", False, False),
    ("taf011", 0, 0, [0, 1], "woman, fair skin, soft round face, rosy cheeks, light freckles",
     "silver-blond hair in a neat chignon", "blond", 3, "blue-grey jacket, white blouse, pearl studs", "kind", True, False),
    ("taf012", 2, 6, [6, 7], "man, deep brown skin, long face, strong brow, clean shaven, graying at temples",
     "short black hair, neat taper", "black", 0, "dark grey suit, pale blue shirt, navy tie", "measured", False, False),
]


def load_demand(path):
    j = json.loads(Path(path).read_text(encoding="utf-8"))
    total = {}
    per_case = []
    for c in j["cases"]:
        prof = c["keepingProminent"]["oneOptimalUnmatchedProfile"]
        per_case.append({
            "state": c["st"], "seed": c["seed"], "rows": c["rows"], "painted_now": c["actual"],
            "best_preserving_prominent": c["keepingProminent"]["matched"],
            "missing_even_at_best": c["keepingProminent"]["missing"],
            "optimistic_player_only": c["optimistic"]["matched"],
            "unmatched_profile_histogram": prof,
        })
        for k, n in prof.items():
            total[k] = total.get(k, 0) + n
    return j, total, per_case


def canonical_sha256(path):
    data = Path(path).read_bytes()
    if Path(path).suffix.lower() in (".js", ".json", ".md", ".py", ".txt", ".css", ".html"):
        data = data.replace(b"\r\n", b"\n")
    return hashlib.sha256(data).hexdigest()


def profile_key(g, skin):
    return "presentation %d / skin %d" % (g, skin)


def build_prompt(desc, hair, color, clothing, expression, glasses, fh, age):
    d = "%s, %d year old, with %s" % (desc, age, hair)
    if glasses:
        d += ", wearing glasses"
    if fh:
        d += ", with a short trimmed beard"
    return "head and shoulders portrait of %s, wearing %s, %s expression, looking at camera, %s" % (
        d, clothing, expression, STYLE)


def aging_prompt(base_desc, hair, clothing, glasses, fh, target_age, anchor_age=42):
    if target_age == anchor_age:
        return build_prompt(base_desc, hair, "brown", clothing, "calm", glasses, fh, target_age)
    hair_old = hair
    if target_age >= 72:
        hair_old = "white or silver " + hair
    elif target_age >= 57:
        hair_old = "grey-streaked " + hair
    elif target_age <= 28:
        hair_old = hair
    d = "%s, %d year old, with %s" % (base_desc, target_age, hair_old)
    if glasses:
        d += ", wearing glasses"
    if fh:
        if target_age >= 72:
            d += ", with a short trimmed white beard"
        elif target_age >= 57:
            d += ", with a short trimmed grey-flecked beard"
        else:
            d += ", with a short trimmed beard"
    age_cue = {28: "youthful smooth skin", 57: "faint lines around the eyes",
               72: "deeper age lines, greying hair", 85: "deep wrinkles, aged skin, white hair"}[target_age]
    return "head and shoulders portrait of %s, wearing %s, %s, calm expression, looking at camera, %s" % (
        d, clothing, age_cue, STYLE)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--capacity", type=Path,
                    default=Path("docs/research/technology-portrait-capacity-1219.json"))
    ap.add_argument("--out", type=Path, default=Path("docs/tech-art/queue-plan.json"))
    args = ap.parse_args()
    capacity, demand_total, per_case = load_demand(args.capacity)
    profiles_sorted = sorted(demand_total.items(), key=lambda kv: (-kv[1], kv[0]))
    target_rank = {k: i + 1 for i, (k, _) in enumerate(profiles_sorted)}

    identities = []
    for idx, row in enumerate(PROFILES, 1):
        ident, g, skin, sk, desc, hair, color, hc, clothing, expr, glasses, fh = row
        key = profile_key(g, skin)
        target = {
            "profile": key, "demand_rank": target_rank.get(key),
            "teched_unmatched_sum_across_6_cases": demand_total.get(key, 0),
            "skin_groups_covered_by_descriptor": sk,
        }
        stages = []
        for j, age in enumerate(AGES):
            letter = LETTERS[j]
            is_anchor = age == 42
            stages.append({
                "letter": letter,
                "target_age": age,
                "mode": "text2img_anchor" if is_anchor else "img2img_from_anchor",
                "init_stage": None if is_anchor else "42",
                "strength": STAGE_STRENGTH[age],
                "prompt": build_prompt(desc, hair, color, clothing, expr, glasses, fh, age)
                if is_anchor else aging_prompt(desc, hair, clothing, glasses, fh, age),
                "negative_prompt": NEG,
                "seed": 190000 + idx * 1000 + age,
                "target_filename": "%s%s.webp" % (ident, letter),
            })
        identities.append({
            "id": ident,
            "fictional": True,
            "not_in_existing_library": True,
            "metadata": {"i": ident, "g": g, "sk": sk, "hc": hc, "fh": int(fh),
                         "gl": int(glasses), "b": list(range(5)), "n": 5},
            "descriptor": {
                "face": desc, "hair": hair, "color": color, "clothing": clothing,
                "expression": expr, "glasses": glasses, "facial_hair": bool(fh),
                "anchor_age": 42,
            },
            "demand_target": target,
            "stages": stages,
        })

    candidate_refs = [
        {"path": "docs/tech-art/style-references/style-swatch.jpg",
         "origin": "origin/art-review/local-gpu:review-v3/style-swatch.jpg",
         "status": "candidate-only, not owner-approved; palette/texture swatch only"},
        {"path": "docs/tech-art/style-references/new-cast-1.jpg",
         "origin": "origin/art-review/local-gpu:review-v4/new-cast-1.jpg",
         "status": "candidate-only, not owner-approved; six-portrait painted cast sheet"},
    ]
    for ref in candidate_refs:
        p = Path(ref["path"])
        if p.exists():
            ref["sha256"] = hashlib.sha256(p.read_bytes()).hexdigest()

    observed = sum(c["painted_now"] for c in per_case)
    best = sum(c["best_preserving_prominent"] for c in per_case)
    missing_best = sum(c["missing_even_at_best"] for c in per_case)
    optimistic = sum(c["optimistic_player_only"] for c in per_case)
    rosters = [c["world"]["roster"] for c in capacity["cases"]]
    world_painted = [c["world"]["painted"] for c in capacity["cases"]]
    world_gaps = [c["world"]["gaps"] for c in capacity["cases"]]
    capacity_summary = {
        "panel_cases": len(per_case),
        "observed_painted_total": observed,
        "max_preserving_prominent_total": best,
        "missing_even_at_best_total": missing_best,
        "optimistic_player_only_total": optimistic,
        "world_roster_range": [min(rosters), max(rosters)],
        "world_painted_total_values": sorted(set(world_painted)),
        "world_gap_range": [min(world_gaps), max(world_gaps)],
        "current_library_identities": 100,
        "approved_coverage_identities": 0,
        "note": "TECH-PILOT #380 read-only diagnostic; observed 441 vs maximum 444 preserving prominent/player; world upper bound 99 painted NPCs out of 735-1039 roster rows. Unmatched profile histogram is one optimum, not a unique recipe.",
    }
    coverage_forecast = {
        "current_provisional_identities": 100,
        "new_plan_identities": 12,
        "max_library_identities_if_all_accepted": 112,
        "max_extra_distinct_npcs_per_career": 12,
        "identity_increase_percent": 12.0,
        "note": "Pilot only: at most +12 distinct NPC identities per career if every identity is accepted; cannot close 74 missing TX or 324 missing NH gap in the TECH-PILOT panel. Do not scale before human quality/style acceptance.",
    }
    report = {
        "schema": "republic-tech-art-queue/1",
        "generated_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "tool": "tools/portraits_ai/tech-art/queue_plan.py",
        "offline_plan_only": True,
        "no_generated_art_accepted": True,
        "demand_source": {
            "path": str(args.capacity).replace("\\", "/"),
            "sha256": canonical_sha256(args.capacity),
            "schema_version": capacity.get("version"),
            "cases": per_case,
            "capacity_summary": capacity_summary,
            "summed_unmatched_profile_histogram": dict(profiles_sorted),
            "capacity_note": capacity_summary["note"],
            "coverage_forecast": coverage_forecast,
        },
        "coverage_forecast": coverage_forecast,
        "panel": {
            "fixed": True,
            "identity_count": 12,
            "stages_per_identity": 5,
            "jobs_per_arm": 60,
            "ages": list(AGES),
            "fresh_fictional_ids": True,
            "does_not_replace_runtime_assets": True,
        },
        "style_references": candidate_refs,
        "arms": [
            {
                "name": "sd15_lcm_baseline",
                "model": "stable-diffusion-v1-5/stable-diffusion-v1-5",
                "adapter": "latent-consistency/lcm-lora-sdv1-5",
                "license_evidence": "docs/research/portrait-ai.md: OpenRAIL-M + OpenRAIL++; legal review to verify; existing local HF cache weights present (unet 3.3G, LCM 129M symlinks verified); diffusers package not installed; ComfyUI endpoint unreachable in preflight.",
                "availability": "blocked_without_installation_or_endpoint",
                "measurements": None,
            },
            {
                "name": "flux2_klein_4b",
                "model": "black-forest-labs/FLUX.2-klein-4B",
                "license_evidence": "docs/research/technology-advancement-1219.md: Apache-2.0, ~13GB VRAM per model card; local ComfyUI diffusion_models/flux-2-klein-4b.safetensors and qwen_3_4b_fp4_flux2.safetensors present; not benchmarked because laptop GPU is 8GB and endpoint is unavailable.",
                "availability": "incompatible_unverified_8gb_vram",
                "measurements": None,
            },
            {
                "name": "z_image_turbo",
                "model": "Tongyi-MAI/Z-Image-Turbo",
                "license_evidence": "docs/research/technology-advancement-1219.md: Apache-2.0, 6B family; weights not present locally.",
                "availability": "not_downloaded_not_attempted",
                "measurements": None,
            },
        ],
        "acceptance_rule": "Generated art is unreviewed until named human review records identity continuity, style, crop/geometry, duplicates, resemblance and explicit acceptance. Zero generated assets are accepted by this plan or harness. Existing catalog approval coverage remains 0.",
        "identities": identities,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(report, indent=2, ensure_ascii=False) + "\n"
    with open(args.out, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
    print(json.dumps({
        "ok": True, "out": str(args.out).replace("\\", "/"),
        "identities": len(identities), "jobs_per_arm": sum(len(i["stages"]) for i in identities),
        "demand_profiles_targeted": [i["demand_target"] for i in identities],
        "sha256": hashlib.sha256(text.encode("utf-8")).hexdigest(),
    }, indent=2))


if __name__ == "__main__":
    main()
