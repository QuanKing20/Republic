"""Write exact hashes, provenance, generation parameters and capture receipts for PORTRAIT-REPAIR-1219."""
import json, hashlib
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
OV = ROOT / 'docs/portrait-repair/overlay/assets/portraits'
CAP = ROOT / 'docs/portrait-repair/capture-report.json'
FACTORY = Path('D:/Documents/Republic')
RAW_DIR = ROOT / 'docs/portrait-repair/raw'


def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(8 * 1024 * 1024), b''):
            h.update(b)
    return h.hexdigest()


def info(p):
    with Image.open(p) as im:
        mode, size, fmt = im.mode, list(im.size), im.format
    try:
        rel = p.relative_to(ROOT).as_posix()
    except ValueError:
        rel = p.as_posix()
    return {'path': rel, 'sha256': sha(p), 'bytes': p.stat().st_size, 'format': fmt, 'mode': mode, 'size': size}


def mean_lum(p):
    im = Image.open(p).convert('RGB').resize((64, 80))
    px = list(im.getdata())
    return round(sum(.2126 * r + .7152 * g + .0722 * b for r, g, b in px) / len(px), 2)


STYLE = 'Realistic hand-painted oil portrait, matte brushwork, muted earth tones, taupe background, close head and shoulders, soft light, editorial political portrait.'
NEG = 'cartoon, caricature, anime, vector, sketch, photo, glossy, shiny, plastic, neon, text, signature, initials, artist mark, watermark, frame, border, cropped head, full body, distorted face, different person, different face, bright background, oversaturated, harsh lines, vertical streaks'
NEG_85 = 'cartoon, caricature, anime, vector, sketch, photo, glossy, shiny, plastic, neon, text, signature, initials, artist mark, watermark, frame, border, cropped head, full body, distorted face, different person, different face, bright background, oversaturated, harsh lines, vertical streaks, hood, hat, hair down, open mouth, teeth, young face, youthful skin, smooth skin'
NEG_85_SKIN = NEG_85 + ', red cheeks, rosy cheeks, blush, heavy makeup'
repairs = {}


def gen(tid, issue, anchor, init, raw_file, seed, denoise, weight, pos, neg, post,
        source_path, steps=30, cfg=6.0, anchor_note=None, raw_generation_file=None):
    old = ROOT / f'assets/portraits/{tid}.webp'
    new = OV / f'{tid}.webp'
    raw = RAW_DIR / f'{tid}.png'
    rec = {
        'issue': issue, 'identity_id': tid[:7],
        'method': 'SDXL image-to-image reference edit with IP-Adapter Plus (existing local weights), low-denoise matte-preserving pass',
        'anchor_asset': info(anchor), 'init_image_asset': info(init),
        'source_factory_stage': source_path,
        'old': info(old), 'new': info(new), 'raw_final_png_sha256': sha(raw),
        'mean_luminance_old_255': mean_lum(old), 'mean_luminance_new_255': mean_lum(new),
        'params': {'seed': seed, 'denoise': denoise, 'steps': steps, 'cfg': cfg, 'sampler': 'dpmpp_2m', 'scheduler': 'karras',
                   'width': 640, 'height': 800, 'size': [640, 800], 'ipadapter_weight': weight, 'ipadapter_weight_type': 'linear',
                   'ipadapter_combine_embeds': 'concat', 'ipadapter_embeds_scaling': 'V only',
                   'positive_prompt': pos, 'negative_prompt': neg},
        'raw_intermediate_filename': raw_file,
        'postprocess': post,
    }
    if raw_generation_file:
        rec['raw_generation_file'] = raw_generation_file
    if anchor_note:
        rec['anchor_note'] = anchor_note
    repairs[tid] = rec


gen('cast251e', 'Acquired unwanted hood over head at age 85; identity drift',
    ROOT / 'assets/portraits/cast251d.webp', ROOT / 'assets/portraits/cast251d.webp', 'cast251e_v6.png',
    251202, 0.36, 0.44,
    STYLE + ' 85-year-old woman with deep brown skin, high cheekbones, dark brown and silver-gray layered chin-length bob, black blazer, calm subtle closed-mouth smile, same face, same clothing, natural gradual aging, soft matte wrinkles, no hood.',
    'hood, hooded cloak, veil, shawl, head covering, headscarf, hat, cowl, open mouth, teeth, young face, different face, ' + NEG,
    'Selected low-denoise v6 after larger strip review; hood removed from head, costume drape retained; corner checked clean; no retouch needed.',
    'Portrait-Lab-Factory-V6/batch-21/framed/cast251-85.webp')

gen('cast253d', 'Age and identity drift at age 72; copied anchor signature mark',
    ROOT / 'assets/portraits/cast253c.webp', ROOT / 'assets/portraits/cast253c.webp', 'cast253d_v6.png',
    253102, 0.34, 0.42,
    STYLE + ' 72-year-old woman, East Asian features, light warm skin, angular cheekbones, long dark wavy hair with subtle gray streaks, dark olive green jacket, white blouse, gentle warm closed-mouth smile, same face, same clothing, natural gradual aging, soft matte fine wrinkles.',
    'hood, hooded cloak, veil, shawl, head covering, headscarf, hat, cowl, open mouth, teeth, young face, different face, ' + NEG,
    'Generation used a temp corner-cleaned copy of the anchor; final raw/overlay corner inpainted (179 detected light-stroke pixels in x515..575, y740..795, Telea radius 5). No other retouch.',
    'Portrait-Lab-Factory-V6/batch-22/framed/cast253-72.webp',
    anchor_note='Anchor and init are identical temp PNG copies of cast253c with the bottom-right signature removed.')

gen('cast253e', 'Unwanted hood-like hair and late-stage identity drift at age 85',
    ROOT / 'docs/portrait-repair/raw/cast253d.png', ROOT / 'docs/portrait-repair/raw/cast253d.png', 'cast253e_v9.png',
    253401, 0.42, 0.22,
    STYLE + ' elderly 85-year-old woman, East Asian features, light warm skin, long dark wavy hair with silver-gray streaks, dark olive green jacket, white blouse, gentle warm closed-mouth smile, same face, same clothing, pronounced natural age lines, sagging cheeks, soft matte deep wrinkles, aged 85.',
    NEG_85,
    'Generated from repaired cast253d overlay candidate at low IP-Adapter weight to avoid the hood silhouette and keep matte brushwork; final raw/overlay corner inpainted (58 detected light-stroke pixels in x510..585, y745..798, Telea radius 5). No other retouch.',
    'Portrait-Lab-Factory-V6/batch-22/framed/cast253-85.webp',
    steps=34, cfg=5.2,
    anchor_note='Generation input was cast253d_v6 before the final 179-pixel corner inpaint; the final overlay d differs only in that corner.')

old = ROOT / 'assets/portraits/cast103e.webp'
new = OV / 'cast103e.webp'
raw = RAW_DIR / 'cast103e.png'
rawsrc = FACTORY / 'Portrait-Lab-Factory-V6/batch-09/raw/cast103-85.png'
repairs['cast103e'] = {
    'issue': 'Head and body scale shrink plus rightward shift at age 85', 'identity_id': 'cast103',
    'method': 'Non-generative geometric salvage from original 768x960 factory raw stage to match adjacent 72-year-old framing',
    'anchor_asset': info(ROOT / 'assets/portraits/cast103d.webp'),
    'source_factory_stage': 'Portrait-Lab-Factory-V6/batch-09/framed/cast103-85.webp',
    'source_factory_raw': info(rawsrc),
    'old': info(old), 'new': info(new), 'raw_final_png_sha256': sha(raw),
    'mean_luminance_old_255': mean_lum(old), 'mean_luminance_new_255': mean_lum(new),
    'params': {'source_raw_size': [768, 960], 'crop_box_xyxy': [68, 0, 768, 875], 'crop_size': [700, 875],
               'output_size': [640, 800], 'resample': 'LANCZOS',
               'note': 'Face-width fraction changes from .366 to .401 and face-centre x from .549 to .505; adjacent d uses face-width fraction ~.399 and centre ~.500.'},
    'postprocess': 'None beyond crop and 4:5 resize; no generated pixels.',
}

gen('cast238d', 'Abrupt grey goatee/facial hair at age 72; expression continuity break',
    ROOT / 'assets/portraits/cast238c.webp', ROOT / 'assets/portraits/cast238c.webp', 'cast238d_v6.png',
    238202, 0.36, 0.44,
    STYLE + ' 72-year-old bald Black man, dark brown skin, broad warm smile, clean-shaven, no beard, no goatee, no mustache, navy suit, white shirt, same face, same clothing, natural gradual aging, soft matte wrinkles.',
    'beard, goatee, mustache, facial hair, stubble, closed mouth, frown, different face, young face, ' + NEG,
    'Selected low-denoise v6 after larger strip review; clean-shaven broad smile retained; corner checked clean; no retouch needed.',
    'Portrait-Lab-Factory-V6/batch-20/framed/cast238-72.webp')

gen('cast280e', 'Expression and facial structure change at age 85',
    ROOT / 'assets/portraits/cast280c.webp', ROOT / 'assets/portraits/cast280d.webp', 'cast280e_v7.png',
    280203, 0.36, 0.44,
    STYLE + ' 85-year-old man, light skin, salt-and-pepper gray wavy hair, light gray stubble, warm subtle gentle smile, charcoal suit, dark red tie, white shirt, same face, same clothing, natural gradual aging, soft matte wrinkles, plain taupe background.',
    'beard, full beard, long hair, stern frown, angry, open mouth, teeth, paint blotch, different face, young face, ' + NEG,
    'Selected low-denoise v7 using the warm-smiling c stage as IP-Adapter anchor and d as init for expression continuity; no retouch needed.',
    'Portrait-Lab-Factory-V6/batch-24/framed/cast280-85.webp')

gen('cast261e', 'Late-stage age and identity drift at age 85',
    ROOT / 'assets/portraits/cast261d.webp', ROOT / 'assets/portraits/cast261d.webp', 'cast261e_v6.png',
    261202, 0.34, 0.44,
    STYLE + ' 85-year-old woman, olive skin, silver-streaked dark brown hair in a neat bun, olive green jacket, white top, calm slight smile, same face, same clothing, natural gradual aging, soft matte wrinkles.',
    'hood, hat, hair down, open mouth, teeth, different face, young face, ' + NEG,
    'Selected low-denoise v6 after larger strip review; retains olive jacket, bun silhouette and matte texture; corner checked clean; no retouch needed.',
    'Portrait-Lab-Factory-V6/batch-22/framed/cast261-85.webp')

gen('cast127d', 'Age and identity drift at age 72',
    ROOT / 'assets/portraits/cast127c.webp', ROOT / 'assets/portraits/cast127c.webp', 'cast127d_v6.png',
    127102, 0.34, 0.42,
    STYLE + ' 72-year-old woman, olive skin, angular cheekbones, sleek dark brown bun hair with subtle gray at temples, navy suit, pale blue shirt, composed focused expression, same face, same clothing, natural gradual aging, soft matte fine lines.',
    'narrow gaunt face, severe frown, angry, open mouth, teeth, hair down, young face, scar, ' + NEG,
    'Selected low-denoise v6 after rejecting cheek/neck crack artifacts in the first high-IP-Adapter pass; no retouch needed.',
    'Portrait-Lab-Factory-V6/batch-11/framed/cast127-72.webp')

gen('cast127e', 'Age and identity drift at age 85',
    ROOT / 'docs/portrait-repair/raw/cast127d.png', ROOT / 'docs/portrait-repair/raw/cast127d.png', 'cast127e_v11.png',
    127403, 0.42, 0.22,
    STYLE + ' elderly 85-year-old woman, olive skin, angular cheekbones, silver-gray brown bun hair, navy suit, pale blue shirt, calm dignified expression, same face, same clothing, pronounced natural age lines, sagging cheeks, soft matte deep wrinkles, aged 85.',
    NEG_85_SKIN,
    'Generated from repaired cast127d at low IP-Adapter weight; selected v11 after rejecting glossy cheeks, rosy blotches and vertical background strokes; no retouch needed.',
    'Portrait-Lab-Factory-V6/batch-11/framed/cast127-85.webp',
    steps=34, cfg=5.0)

for tid, rec in repairs.items():
    sp = rec.get('source_factory_stage')
    if sp:
        rawpath = FACTORY / sp
        rec['source_factory_stage_sha256'] = sha(rawpath) if rawpath.exists() else None
        rec['old_matches_factory_framed'] = rec['source_factory_stage_sha256'] == rec['old']['sha256']

old_files = list((ROOT / 'assets/portraits').glob('*.webp'))
new_payloads = [(OV / f.name if (OV / f.name).exists() else f).read_bytes() for f in old_files]
old_hashes = [hashlib.sha256(f.read_bytes()).hexdigest() for f in old_files]
new_hashes = [hashlib.sha256(b).hexdigest() for b in new_payloads]
cap = json.loads(CAP.read_text())
model_root = FACTORY / 'ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/ComfyUI/models'
model = {}
for k, p in [
    ('sdxl_base_checkpoint', model_root / 'checkpoints/sd_xl_base_1.0.safetensors'),
    ('ipadapter_plus_sdxl_vit_h', model_root / 'ipadapter/ip-adapter_sdxl_vit-h.safetensors'),
    ('clip_vision_vit_h', model_root / 'clip_vision/CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors'),
]:
    model[k] = {'file': p.name, 'bytes': p.stat().st_size, 'sha256': sha(p)}

out = {
    'schema': 'republic.portrait-repair.receipts/1',
    'assignment': {'issue': 65, 'comment_id': 7874065339, 'branch': 'freebuff/portrait-repair-1219', 'base_pr': 397, 'base_head': 'fa32a28e6b99dd7413ad7ff1ec769f8eed8aedec'},
    'status': {'implementation': 'repaired candidate overlay complete', 'owner_visual_acceptance': 'pending', 'integration': 'not merged into assets/portraits; non-destructive overlay only', 'production_merge': False, 'spending': False, 'downloads_or_installs': False},
    'assets_preserved': {'assets_portraits_files_untouched': True, 'assets_portraits_index_unchanged': True, 'saves_untouched': True, 'original_git_head_base': 'fa32a28e6b99dd7413ad7ff1ec769f8eed8aedec'},
    'library': {'identity_count_before': 100, 'identity_count_after_overlay': 100, 'stage_count_before': 500, 'stage_count_after_overlay': 500,
                'new_identities_added': 0, 'repaired_stages_overlaid': 9, 'unique_payloads_before': len(set(old_hashes)),
                'unique_payloads_after_overlay': len(set(new_hashes)), 'duplicate_payload_groups_after_overlay': len(new_hashes) - len(set(new_hashes)),
                'index_sha256': sha(ROOT / 'assets/portraits/index.js')},
    'model_and_runtime': {'engine': 'ComfyUI 0.47.0 portable, existing embedded Python 3.13.14 / torch 2.14.1+cu130',
                          'endpoint_used': 'http://127.0.0.1:8189 (new local instance; old PID 31024 on 8188 was unreachable/hung and left alone)',
                          'weights': model,
                          'workflow': 'nodes: CheckpointLoaderSimple -> IPAdapterAdvanced(clip_vision, ipadapter) -> KSampler(dpmpp_2m, karras) -> VAEDecode -> SaveImage; 640x800 source anchors resized to 640x800 and VAE-encoded',
                          'not_used': 'FLUX.2 klein 4B, SD1.5/LCM, Z-Image-Turbo, cloud services, paid APIs, downloads, package installs'},
    'repairs': repairs,
    'screenshots': {'capture_report': 'docs/portrait-repair/capture-report.json', 'capture_report_sha256': sha(CAP),
                    'screen': 'actual game Office screen via index.html, 1440x900 CSS viewport, device scale 2, seed 1219, same name/identity/office state',
                    'individual_before_after_pngs': cap['screenshotCount'], 'full_five_stage_strip_pngs': cap['stripCount'],
                    'overlay_requests_before': cap['overlayHits']['before'], 'overlay_requests_after': cap['overlayHits']['after'],
                    'save_load_identity_parity': {'checks': len(cap['parity']), 'all_ok': all(p['ok'] and p['samePid'] and p['sameApp'] and p['sameFile'] for p in cap['parity'])}},
    'review': {'agent_visual_review': 'Reviewed all full 5-stage strips and larger crops after regeneration: cast251e/cast253e have no head hood; cast253d/e and cast127d/e age gradually from the same face; cast103e aligns head scale with adjacent d; cast238d is clean-shaven with smile continuity; cast280e keeps a warm subtle smile and light stubble; cast261e retains the bun and olive jacket; taupe/dark matte backgrounds and brushwork retained. This is agent review, not owner acceptance.',
               'rejected_variants': 'First high-IP-Adapter pass (weight .78-.84, denoise .46-.52) rejected after larger strip review showed glossy skin, vertical background panels and cheek/neck crack artifacts (especially cast127d/e and cast253d/e). Low-denoise pass selected. cast253d v7/v8, cast253e v10/v11 and cast127e v10/v12 rejected for background panels, gloss or rosy blotches; cast127e v11 selected.',
               'limits': 'No claim of perfection; owner must review the PNG evidence before any integration. Identity preservation is visual judgment, not biometric verification.'}
}
p = ROOT / 'docs/portrait-repair/receipts.json'
p.write_text(json.dumps(out, indent=2, ensure_ascii=False) + '\n', encoding='utf-8', newline='\n')
print('wrote', p, p.stat().st_size)
for k, v in repairs.items():
    print(k, v['old']['sha256'][:16], '->', v['new']['sha256'][:16], v['new']['bytes'])
print('library', out['library'])
