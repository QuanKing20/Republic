"""PORTRAIT-AGE-FIDELITY-1219: localized masked revisions using existing local ComfyUI.

Input: original game stage asset (640x800) as init, original adjacent stage as weak
IP-Adapter identity reference, and a localized paint mask. Unmasked pixels are
composited back from the original untouched, so age cues, hair, costume and
brush texture outside the edit area remain exactly from the init.
No downloads, installs or paid services are used.
"""
import argparse
import hashlib
import json
import time
from pathlib import Path
import requests
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[3]
BASE = 'http://127.0.0.1:8189'
WORK = Path('D:/tmp/agefid')
WORK.mkdir(parents=True, exist_ok=True)
OUT = ROOT / 'docs/portrait-repair-age-fidelity/raw'
OUT.mkdir(parents=True, exist_ok=True)
STYLE = ('Realistic hand-painted oil portrait, matte brushwork, muted earth tones, taupe background, '
         'close head and shoulders, soft light, editorial political portrait.')
NEG_BASE = ('cartoon, caricature, anime, vector, sketch, photo, glossy, shiny, plastic, neon, text, signature, '
            'initials, artist mark, watermark, frame, border, cropped head, full body, distorted face, '
            'different person, different face, bright background, oversaturated, harsh lines, vertical streaks, ')


def upload(path, name=None):
    p = Path(path)
    name = name or p.name
    with p.open('rb') as f:
        r = requests.post(BASE + '/upload/image', files={'image': (name, f, 'image/png')},
                          data={'type': 'input', 'overwrite': 'true'}, timeout=60)
        r.raise_for_status()
        j = r.json()
        return j.get('name', name), j.get('subfolder', '')


def graph(anchor, init, mask, pos, neg, seed, denoise, weight=0.4, steps=32, cfg=5.5,
          wtype='linear', size=(640, 800), prefix='agefid'):
    return {
        '1': {'class_type': 'CheckpointLoaderSimple', 'inputs': {'ckpt_name': 'sd_xl_base_1.0.safetensors'}},
        '2': {'class_type': 'CLIPVisionLoader', 'inputs': {'clip_name': 'CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors'}},
        '3': {'class_type': 'IPAdapterModelLoader', 'inputs': {'ipadapter_file': 'ip-adapter_sdxl_vit-h.safetensors'}},
        '4': {'class_type': 'LoadImage', 'inputs': {'image': anchor}},
        '5': {'class_type': 'LoadImage', 'inputs': {'image': init}},
        '6': {'class_type': 'LoadImage', 'inputs': {'image': mask}},
        '7': {'class_type': 'ImageToMask', 'inputs': {'image': ['6', 0], 'channel': 'red'}},
        '8': {'class_type': 'VAEEncode', 'inputs': {'pixels': ['5', 0], 'vae': ['1', 2]}},
        '9': {'class_type': 'SetLatentNoiseMask', 'inputs': {'samples': ['8', 0], 'mask': ['7', 0]}},
        '10': {'class_type': 'IPAdapterAdvanced', 'inputs': {'model': ['1', 0], 'ipadapter': ['3', 0], 'image': ['4', 0],
                                                             'weight': weight, 'weight_type': wtype, 'combine_embeds': 'concat',
                                                             'start_at': 0.0, 'end_at': 1.0, 'embeds_scaling': 'V only',
                                                             'clip_vision': ['2', 0]}},
        '11': {'class_type': 'CLIPTextEncode', 'inputs': {'text': pos, 'clip': ['1', 1]}},
        '12': {'class_type': 'CLIPTextEncode', 'inputs': {'text': neg, 'clip': ['1', 1]}},
        '13': {'class_type': 'KSampler', 'inputs': {'model': ['10', 0], 'seed': seed, 'steps': steps, 'cfg': cfg,
                                                    'sampler_name': 'dpmpp_2m', 'scheduler': 'karras',
                                                    'positive': ['11', 0], 'negative': ['12', 0],
                                                    'latent_image': ['9', 0], 'denoise': denoise}},
        '14': {'class_type': 'VAEDecode', 'inputs': {'samples': ['13', 0], 'vae': ['1', 2]}},
        '15': {'class_type': 'SaveImage', 'inputs': {'images': ['14', 0], 'filename_prefix': prefix}},
    }


def run(wf, timeout=600):
    r = requests.post(BASE + '/prompt', json={'prompt': wf}, timeout=30)
    if r.status_code != 200:
        print('PROMPT ERROR', r.status_code, r.text[:3000])
        r.raise_for_status()
    pid = r.json()['prompt_id']
    t = time.time()
    while True:
        time.sleep(3)
        h = requests.get(f'{BASE}/history/{pid}', timeout=30).json()
        if pid in h:
            out = h[pid]
            if out.get('status', {}).get('status_str') == 'error':
                print('EXEC ERROR', json.dumps(out.get('status'), indent=2)[:3000])
                raise SystemExit(1)
            imgs = []
            for node in out.get('outputs', {}).values():
                for im in node.get('images', []):
                    imgs.append(im)
            if imgs:
                return imgs, time.time() - t
        if time.time() - t > timeout:
            raise SystemExit('TIMEOUT')


def fetch(im, dest):
    r = requests.get(BASE + '/view', params={'filename': im['filename'], 'subfolder': im.get('subfolder', ''),
                                             'type': im.get('type', 'output')}, timeout=60)
    r.raise_for_status()
    Path(dest).parent.mkdir(parents=True, exist_ok=True)
    Path(dest).write_bytes(r.content)
    return dest


def poly_mask(size, polys=None, ellipses=None):
    m = Image.new('L', size, 0)
    d = ImageDraw.Draw(m)
    for p in (polys or []):
        d.polygon(p, fill=255)
    for e in (ellipses or []):
        d.ellipse(e, fill=255)
    return m


def minus(a, b):
    return Image.fromarray(np.where((np.array(a) > 0) & (np.array(b) == 0), 255, 0).astype(np.uint8))


def build_mask(tid):
    size = (640, 800)
    if tid == 'cast251e':
        keep = poly_mask(size, [[
            (298, 126), (232, 140), (178, 188), (152, 262), (162, 338), (196, 414),
            (228, 466), (266, 500), (270, 540), (262, 590), (252, 640), (248, 720),
            (384, 720), (380, 640), (366, 590), (354, 540), (354, 500), (414, 486),
            (454, 420), (464, 338), (446, 236), (412, 174), (352, 138),
        ]])
        hood = poly_mask(size, [[
            (180, 0), (480, 0), (520, 40), (560, 120), (600, 252), (574, 362),
            (534, 456), (512, 524), (570, 560), (576, 634), (466, 642), (424, 642),
            (410, 566), (360, 540), (270, 540), (255, 566), (245, 642), (105, 642),
            (88, 564), (115, 500), (148, 442), (108, 362), (42, 322), (34, 268),
            (56, 198), (98, 138), (150, 70),
        ]])
        return minus(hood, keep)
    if tid == 'cast280e':
        return poly_mask(size, [[
            (224, 394), (258, 386), (342, 386), (386, 392), (394, 424), (372, 446),
            (318, 455), (260, 448), (230, 430),
        ]])
    if tid == 'cast253d':
        return poly_mask(size, [[
            (300, 94), (238, 106), (182, 150), (156, 226), (156, 300), (188, 378),
            (234, 422), (282, 438), (332, 430), (386, 392), (422, 334), (436, 264),
            (434, 194), (406, 138), (355, 106),
        ]])
    if tid == 'cast253e':
        outer = poly_mask(size, [[
            (140, 35), (310, 22), (480, 40), (530, 130), (555, 300), (610, 430),
            (615, 540), (600, 640), (480, 620), (450, 470), (430, 430), (455, 340),
            (465, 240), (430, 140), (350, 95), (265, 105), (195, 150), (165, 250),
            (190, 355), (225, 420), (218, 480), (120, 520), (55, 480), (35, 380),
            (80, 220), (115, 90),
        ]])
        keep = poly_mask(size, [[
            (305, 102), (250, 116), (205, 155), (182, 220), (186, 290), (210, 355),
            (255, 400), (305, 420), (358, 405), (405, 365), (430, 300), (434, 225),
            (418, 165), (372, 122),
        ], [
            (280, 420), (345, 420), (355, 470), (360, 540), (390, 600), (400, 650),
            (240, 650), (255, 580), (275, 520), (278, 460),
        ]])
        return minus(outer, keep)
    if tid == 'cast127d':
        return poly_mask(size, [[
            (320, 218), (262, 230), (214, 275), (196, 352), (204, 432), (230, 504),
            (276, 566), (330, 590), (382, 566), (422, 506), (448, 432), (460, 346),
            (448, 268), (404, 228), (364, 218),
        ]])
    if tid == 'cast127e':
        outer = poly_mask(size, [[
            (205, 50), (320, 42), (445, 55), (485, 130), (485, 225), (465, 265),
            (485, 330), (495, 405), (460, 420), (445, 380), (462, 330), (468, 280),
            (448, 240), (420, 225), (360, 210), (305, 205), (255, 220), (218, 255),
            (202, 325), (208, 405), (185, 418), (160, 385), (158, 320), (172, 245),
            (198, 150),
        ]])
        keep = poly_mask(size, [[
            (318, 212), (262, 226), (222, 270), (205, 345), (212, 420), (238, 490),
            (282, 545), (330, 568), (378, 545), (416, 492), (440, 422), (450, 350),
            (440, 275), (400, 232),
        ]])
        return minus(outer, keep)
    if tid == 'cast238d':
        return poly_mask(size, [[
            (222, 296), (392, 296), (408, 338), (402, 398), (386, 432), (340, 446),
            (282, 444), (236, 428), (218, 386), (212, 336),
        ]])
    if tid == 'cast261e':
        outer = poly_mask(size, [[
            (155, 45), (305, 38), (455, 50), (505, 135), (505, 265), (480, 330),
            (495, 390), (455, 410), (430, 360), (445, 300), (455, 240), (425, 170),
            (360, 140), (300, 135), (245, 145), (205, 180), (195, 255), (205, 350),
            (195, 405), (150, 390), (135, 300), (145, 190), (160, 110),
        ]])
        keep = poly_mask(size, [[
            (300, 140), (252, 156), (220, 200), (208, 270), (216, 340), (244, 400),
            (286, 436), (334, 450), (380, 430), (414, 380), (432, 308), (432, 238),
            (406, 180), (356, 148),
        ]])
        return minus(outer, keep)
    raise KeyError(tid)


# Bounded revision specs: original older stage is always the init.
SPECS = {
    'cast251e': {
        'anchor': 'assets/portraits/cast251d.webp',
        'pos': STYLE + ' 85-year-old woman with deep brown skin, high cheekbones, dark brown and silver-gray layered chin-length bob hair, black blazer, calm subtle closed-mouth smile, same face, same clothing, natural gradual aging, soft matte deep wrinkles, no hood, plain neckline, no jewelry.',
        'neg': 'hood, hooded cloak, veil, shawl, head covering, headscarf, hat, cowl, necklace, pendant, chain, earring, jewelry, brooch, collar pin, young face, different face, open mouth, teeth, ' + NEG_BASE,
        'variants': [
            {'id': 'revC', 'seed': 251338, 'denoise': 0.82, 'weight': 0.34, 'steps': 32, 'cfg': 6.0, 'mask_feather': 1.5},
            {'id': 'revD', 'seed': 251349, 'denoise': 0.88, 'weight': 0.40, 'steps': 32, 'cfg': 5.5, 'mask_feather': 1.5},
        ],
    },
    'cast280e': {
        'anchor': 'assets/portraits/cast280c.webp',
        'pos': STYLE + ' 86-year-old man, light skin, warm subtle gentle closed-mouth smile, mouth corners gently raised, relaxed lips, same mature lips, clean-shaven, no beard, deep matte wrinkles, same face, same skin tone, same clothing, natural gradual aging, plain taupe background.',
        'neg': 'white patch, pale patch, white beard, goatee, mustache, full beard, facial hair, stubble, white stubble, gray stubble, chin patch, down-turned mouth, frown, stern, angry, open mouth, teeth, bright smile, long hair, young face, smooth skin, glossy lips, different face, ' + NEG_BASE,
        'variants': [
            {'id': 'revE', 'seed': 280361, 'denoise': 0.88, 'weight': 0.45, 'steps': 34, 'cfg': 5.5, 'mask_feather': 2.0},
        ],
    },
    'cast253d': {
        'anchor': 'assets/portraits/cast253c.webp',
        'pos': STYLE + ' 72-year-old woman, East Asian features, light warm skin, angular cheekbones, long dark wavy hair, dark olive green jacket, white blouse, gentle warm closed-mouth smile, same face, same hairstyle, same clothing, natural gradual aging, soft matte fine wrinkles, matte painted skin, no glossy highlight.',
        'neg': 'young face, smooth skin, glossy, shiny, plastic, different face, open mouth, teeth, bright lips, hood, ' + NEG_BASE,
        'variants': [
            {'id': 'revA', 'seed': 253412, 'denoise': 0.42, 'weight': 0.40, 'steps': 32, 'cfg': 5.5, 'mask_feather': 3.0},
            {'id': 'revB', 'seed': 253427, 'denoise': 0.50, 'weight': 0.34, 'steps': 32, 'cfg': 5.8, 'mask_feather': 3.0},
        ],
    },
    'cast253e': {
        'anchor': 'assets/portraits/cast253d.webp',
        'pos': STYLE + ' elderly 85-year-old woman, East Asian features, light warm skin, long dark wavy hair with silver-gray streaks at front, loose natural waves, dark olive green jacket, white blouse, gentle warm closed-mouth smile, same face, same clothing, natural aging, matte brushwork, plain taupe background, no hood.',
        'neg': 'hood, hooded cloak, head covering, hat, scarf, veil, young face, smooth skin, different face, open mouth, teeth, ' + NEG_BASE,
        'variants': [
            {'id': 'revA', 'seed': 253512, 'denoise': 0.78, 'weight': 0.40, 'steps': 32, 'cfg': 5.5, 'mask_feather': 2.0},
            {'id': 'revB', 'seed': 253527, 'denoise': 0.68, 'weight': 0.34, 'steps': 32, 'cfg': 5.8, 'mask_feather': 2.0},
        ],
    },
    'cast127d': {
        'anchor': 'assets/portraits/cast127c.webp',
        'pos': STYLE + ' 72-year-old woman, olive skin, angular cheekbones, natural healthy cheek volume, sleek dark brown bun hair, navy suit, pale blue shirt, composed focused expression, same face, same clothing, natural gradual aging, soft matte fine wrinkles, matte painted skin, no glossy highlight.',
        'neg': 'narrow gaunt face, hollow cheeks, severe frown, angry, open mouth, teeth, hair down, young face, smooth skin, glossy, shiny, plastic, scar, different face, ' + NEG_BASE,
        'variants': [
            {'id': 'revA', 'seed': 127412, 'denoise': 0.42, 'weight': 0.38, 'steps': 32, 'cfg': 5.5, 'mask_feather': 3.0},
            {'id': 'revB', 'seed': 127427, 'denoise': 0.50, 'weight': 0.32, 'steps': 32, 'cfg': 5.8, 'mask_feather': 3.0},
        ],
    },
    'cast127e': {
        'anchor': 'assets/portraits/cast127d.webp',
        'pos': STYLE + ' elderly 85-year-old woman, olive skin, silver-gray brown bun hair, salt-and-pepper silver streaks, same neat high bun hairstyle, sharp cheekbones, navy suit, pale blue shirt, calm dignified expression, same face, same clothing, natural aging, matte brushwork, plain taupe background.',
        'neg': 'dark hair only, smooth plastic hair, hood, hat, hair down, young face, smooth skin, different face, glossy, shiny, plastic, open mouth, teeth, ' + NEG_BASE,
        'variants': [
            {'id': 'revA', 'seed': 127512, 'denoise': 0.62, 'weight': 0.38, 'steps': 32, 'cfg': 5.5, 'mask_feather': 2.5},
            {'id': 'revB', 'seed': 127527, 'denoise': 0.55, 'weight': 0.32, 'steps': 32, 'cfg': 5.8, 'mask_feather': 2.5},
        ],
    },
    'cast238d': {
        'anchor': 'assets/portraits/cast238c.webp',
        'pos': STYLE + ' 72-year-old bald Black man, dark brown skin, broad warm smile, clean-shaven, no beard, no goatee, no mustache, same face, same broad smile, natural matte skin, soft mature age lines, navy suit, light blue shirt, same clothing, plain taupe background.',
        'neg': 'goatee, beard, mustache, facial hair, grey facial hair, white goatee, stubble, young face, smooth skin, closed mouth, frown, different face, ' + NEG_BASE,
        'variants': [
            {'id': 'revA', 'seed': 238412, 'denoise': 0.80, 'weight': 0.38, 'steps': 32, 'cfg': 5.5, 'mask_feather': 3.0},
            {'id': 'revB', 'seed': 238427, 'denoise': 0.88, 'weight': 0.32, 'steps': 32, 'cfg': 5.8, 'mask_feather': 3.0},
        ],
    },
    'cast261e': {
        'anchor': 'assets/portraits/cast261d.webp',
        'pos': STYLE + ' elderly 85-year-old woman, olive skin, brown hair with silver-gray streaks swept up in a neat updo bun, gray hair at temples, olive green jacket, white top, calm slight smile, same face, same clothing, natural aging, matte brushwork, plain taupe background.',
        'neg': 'dark smooth hair, youthful hair, hood, hat, hair down, young face, smooth skin, different face, glossy, shiny, plastic, open mouth, teeth, ' + NEG_BASE,
        'variants': [
            {'id': 'revA', 'seed': 261512, 'denoise': 0.62, 'weight': 0.38, 'steps': 32, 'cfg': 5.5, 'mask_feather': 2.5},
            {'id': 'revB', 'seed': 261527, 'denoise': 0.55, 'weight': 0.32, 'steps': 32, 'cfg': 5.8, 'mask_feather': 2.5},
        ],
    },
}


def revise(tid, only_variant=None):
    spec = SPECS[tid]
    orig = Image.open(ROOT / 'assets/portraits' / (tid + '.webp')).convert('RGB')
    if orig.size != (640, 800):
        orig = orig.resize((640, 800), Image.Resampling.LANCZOS)
    init_path = WORK / 'input' / f'init_{tid}.png'
    anchor_path = WORK / 'input' / f'anchor_{tid}.png'
    mask_path = WORK / 'input' / f'mask_{tid}.png'
    init_path.parent.mkdir(parents=True, exist_ok=True)
    orig.save(init_path)
    anchor_img = Image.open(ROOT / spec['anchor']).convert('RGB')
    if anchor_img.size != (640, 800):
        anchor_img = anchor_img.resize((640, 800), Image.Resampling.LANCZOS)
    anchor_img.save(anchor_path)
    mask = build_mask(tid)
    mask.save(mask_path)
    init_name, _ = upload(init_path)
    anchor_name, _ = upload(anchor_path)
    mask_name, _ = upload(mask_path)
    orig_a = np.array(orig).astype(np.float32)
    for v in spec['variants']:
        if only_variant and v['id'] != only_variant:
            continue
        wf = graph(anchor_name, init_name, mask_name, spec['pos'], spec['neg'],
                   seed=v['seed'], denoise=v['denoise'], weight=v['weight'],
                   steps=v['steps'], cfg=v['cfg'], prefix=f'agefid_{tid}_{v["id"]}')
        imgs, dt = run(wf)
        raw_gen = WORK / 'gen' / f'{tid}_{v["id"]}.png'
        fetch(imgs[0], raw_gen)
        gen = Image.open(raw_gen).convert('RGB')
        if gen.size != (640, 800):
            gen = gen.resize((640, 800), Image.Resampling.LANCZOS)
        gen.save(WORK / 'gen' / f'{tid}_{v["id"]}_640.png')
        alpha = mask.filter(ImageFilter.GaussianBlur(v['mask_feather']))
        a = (np.array(alpha).astype(np.float32) / 255.0)[..., None]
        comp = orig_a * (1 - a) + np.array(gen).astype(np.float32) * a
        comp_im = Image.fromarray(np.clip(comp + 0.5, 0, 255).astype(np.uint8))
        dest_png = OUT / f'{tid}_{v["id"]}.png'
        comp_im.save(dest_png)
        comp_im.save(WORK / f'{tid}_{v["id"]}_preview.webp', quality=88, method=6)
        print(f'{tid} {v["id"]} done in {round(dt, 1)}s seed={v["seed"]} denoise={v["denoise"]} weight={v["weight"]} '
              f'sha={hashlib.sha256(dest_png.read_bytes()).hexdigest()[:16]} -> {dest_png}')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('stages', nargs='+')
    ap.add_argument('--variant')
    args = ap.parse_args()
    for s in args.stages:
        revise(s, args.variant)
