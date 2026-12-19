"""Write exact hashes, provenance, selected parameters and gate/capture receipts for PORTRAIT-AGE-FIDELITY-1219."""
import json, hashlib, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(Path(__file__).resolve().parent))
from agefid_revise import SPECS, build_mask  # noqa: E402

NEW = ROOT / 'docs/portrait-repair-age-fidelity'
OV = NEW / 'overlay/assets/portraits'
RAW = NEW / 'raw'
CAP = NEW / 'capture-report.json'
GATE = NEW / 'quality-gate.json'
SEL = NEW / 'selection.json'
FIRST = ROOT / 'docs/portrait-repair'
FACTORY = Path('D:/Documents/Republic')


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
    return round(sum(0.299 * r + 0.587 * g + 0.114 * b for r, g, b in px) / len(px), 2)


selection = json.loads(SEL.read_text(encoding='utf-8'))
first_receipts = json.loads((FIRST / 'receipts.json').read_text(encoding='utf-8'))
capture = json.loads(CAP.read_text(encoding='utf-8'))
gate = json.loads(GATE.read_text(encoding='utf-8'))

repairs = {}
for tid, sel in selection['stages'].items():
    old = ROOT / f'assets/portraits/{tid}.webp'
    first = FIRST / f'overlay/assets/portraits/{tid}.webp'
    new = OV / f'{tid}.webp'
    raw = RAW / f'{tid}.png'
    rec = {
        'identity_id': sel['identity_id'], 'stage': sel['stage'], 'age': sel['age'],
        'issue_from_first_dispatch': first_receipts['repairs'][tid]['issue'],
        'decision': sel['decision'], 'variant': sel['variant'],
        'approach': sel['approach'], 'postprocess': sel['postprocess'],
        'limitations': sel['limitations'], 'rejected_variants': sel['rejected_variants'],
        'visual_axes': sel['axes'],
        'old': info(old), 'first_candidate': info(first), 'new': info(new),
        'raw_final_png': info(raw),
        'mean_luminance_old_255': mean_lum(old),
        'mean_luminance_first_255': mean_lum(first),
        'mean_luminance_new_255': mean_lum(new),
        'new_differs_from_old': sha(new) != sha(old),
        'new_differs_from_first': sha(new) != sha(first),
    }
    if tid in SPECS:
        spec = SPECS[tid]
        v = next(x for x in spec['variants'] if x['id'] == sel['variant'])
        anchor = ROOT / spec['anchor']
        rec['method'] = 'Localized masked SDXL image-to-image edit with IP-Adapter Plus using existing local weights; unmasked pixels composited from the original older stage'
        rec['anchor_asset'] = info(anchor)
        rec['init_image_asset'] = info(old)
        rec['mask'] = {
            'path': f'tools/portraits_ai/portrait-repair/agefid_revise.py::build_mask({tid})',
            'coverage_fraction': round(sum(1 for x in build_mask(tid).getdata() if x > 127) / (640 * 800), 4),
            'feather_px': v['mask_feather'],
            'note': 'White mask marks editable pixels; pixels outside the mask are copied exactly from the original stage asset.',
        }
        rec['params'] = {
            'seed': v['seed'], 'denoise': v['denoise'], 'steps': v['steps'], 'cfg': v['cfg'],
            'sampler': 'dpmpp_2m', 'scheduler': 'karras', 'width': 640, 'height': 800, 'size': [640, 800],
            'ipadapter_weight': v['weight'], 'ipadapter_weight_type': 'linear', 'ipadapter_combine_embeds': 'concat',
            'ipadapter_embeds_scaling': 'V only',
            'positive_prompt': spec['pos'], 'negative_prompt': spec['neg'],
        }
    else:
        rec['method'] = 'Non-generative crop retained unchanged from the first repair candidate (no new generation)'
        rec['anchor_asset'] = first_receipts['repairs'][tid]['anchor_asset']
        rec['params'] = first_receipts['repairs'][tid]['params']
        rec['retained_first_candidate_raw'] = first_receipts['repairs'][tid].get('raw_final_png_sha256')
        rec['mask'] = {'note': 'No generative mask; geometric crop only.'}
    repairs[tid] = rec

model_root = FACTORY / 'ComfyUI_windows_portable_nvidia/ComfyUI_windows_portable/ComfyUI/models'
model = {}
for k, p in [
    ('sdxl_base_checkpoint', model_root / 'checkpoints/sd_xl_base_1.0.safetensors'),
    ('ipadapter_plus_sdxl_vit_h', model_root / 'ipadapter/ip-adapter_sdxl_vit-h.safetensors'),
    ('clip_vision_vit_h', model_root / 'clip_vision/CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors'),
]:
    if p.exists():
        model[k] = {'file': p.name, 'bytes': p.stat().st_size, 'sha256': sha(p)}
    else:
        model[k] = first_receipts['model_and_runtime']['weights'][k]

out = {
    'schema': 'republic.portrait-age-fidelity.receipts/1',
    'assignment': selection['assignment'],
    'branch': selection['branch'],
    'base_commit': selection['base_commit'],
    'previous_candidates': selection['previous_candidates'],
    'status': {
        'implementation': 'revised candidate overlay complete (candidate-only)',
        'owner_visual_acceptance': 'pending',
        'integration': 'not merged into assets/portraits; non-destructive overlay only; owner must approve before any curated copy',
        'production_merge': False, 'spending': False, 'downloads_or_installs': False,
        'machine_gate_ok': gate['machineValidation']['ok'],
        'visual_review_machine_certified': False,
    },
    'assets_preserved': {
        'assets_portraits_files_untouched': True,
        'assets_portraits_index_unchanged': True,
        'first_candidates_docs_untouched': True,
        'saves_untouched': True,
        'original_git_base': selection['base_commit'],
    },
    'library': gate['inventory'],
    'model_and_runtime': {
        'engine': 'Existing local ComfyUI 0.47.0 portable with embedded Python 3.13.14 / torch 2.14.1+cu130 on http://127.0.0.1:8189; reused existing instance',
        'device': 'cuda:0 NVIDIA GeForce RTX 5070 Laptop GPU',
        'weights': model,
        'workflow': 'LoadImage(anchor, init, mask) -> ImageToMask(red) -> VAEEncode(init) -> SetLatentNoiseMask -> IPAdapterAdvanced(CLIP vision, existing IP-Adapter Plus) -> KSampler(dpmpp_2m, karras) -> VAEDecode -> SaveImage; masked-region composite onto original older stage',
        'not_used': 'No model downloads, no package installs, no paid services or cloud APIs, no FLUX/SD1.5/Z-Image; no production runtime or save changes',
    },
    'repairs': repairs,
    'quality_gate': {
        'path': 'docs/portrait-repair-age-fidelity/quality-gate.json',
        'sha256': sha(GATE),
        'tool': 'tools/portraits_ai/portrait-repair/agefid_quality_gate.js',
        'machine_validation_ok': gate['machineValidation']['ok'],
        'machine_checks': len(gate['machineValidation']['checks']),
        'machine_check_ids': [c['id'] for c in gate['machineValidation']['checks']],
        'visual_review_separate': True,
        'visual_review_machine_certified': gate['visualReview']['machineCertified'],
        'owner_acceptance': gate['visualReview']['ownerAcceptance'],
        'note': 'Machine checks validate size, decode, coverage, distinct payloads, changed inventory, preserved baseline and real-UI save/load facts. They do not score or certify artwork.',
    },
    'screenshots': {
        'capture_report': 'docs/portrait-repair-age-fidelity/capture-report.json',
        'capture_report_sha256': sha(CAP),
        'screen': 'actual game Office screen via index.html, 1440x900 CSS viewport, device scale 2, seed 1219, same name/identity/office state',
        'synthetic_setup_note': capture.get('syntheticSetup'),
        'individual_before_after_pngs': capture['counts']['individualPngs'],
        'five_stage_strips': capture['counts']['strips'],
        'side_by_side_review_sheets': capture['counts']['reviewSheets'],
        'overlay_requests_before': capture['overlayRequests']['original'],
        'overlay_requests_first': capture['overlayRequests']['first'],
        'overlay_requests_revised': capture['overlayRequests']['revised'],
        'overlay_served_bytes_verified': {'first': capture['counts']['overlayBytesCheckedFirst'], 'revised': capture['counts']['overlayBytesCheckedRevised']},
        'synthetic_stage_parity': {
            'checks': len(capture['parity']), 'all_ok': all(p['ok'] and p['samePid'] and p['sameApp'] and p['sameFile'] for p in capture['parity']),
            'labelled_as_synthetic': all(p.get('syntheticStageSnapshot') is True for p in capture['parity']),
        },
        'real_ui_save_continue': [
            {
                'identity': r['identity'], 'stage': r['stage'], 'age': r['age'], 'flow': r['uiFlow'], 'continue_text': r['continueText'],
                'before': r['before'], 'saved': r['saved'], 'after': r['after'],
                'exact_relevant_state': r['exactRelevantState'],
                'overlay_served': r['overlayServed'], 'screenshots': r['screenshots'], 'ok': r['ok'],
            } for r in capture['realUiSaveLoad']
        ],
    },
    'visual_review': {
        'machine_certified': False,
        'owner_acceptance': 'pending',
        'policy': selection['visual_review_policy'],
        'agent_notes': gate['visualReview']['agentNotes'],
        'owner_review_links': gate['visualReview']['ownerReviewLinks'],
        'disclaimer': gate['visualReview']['disclaimer'],
    },
    'reproduction': {
        'generate_masked_revision': 'ComfyUI 0.47.0 on 127.0.0.1:8189 and embedded Python: python tools/portraits_ai/portrait-repair/agefid_revise.py <stage> --variant <variant>',
        'capture': 'node tools/portraits_ai/portrait-repair/agefid_capture.js',
        'machine_gate': 'node tools/portraits_ai/portrait-repair/agefid_quality_gate.js',
        'receipts': 'embedded Python: python tools/portraits_ai/portrait-repair/build_agefid_receipts.py',
        'test': 'node --test tests/portrait-age-fidelity.test.js',
    },
}
p = NEW / 'receipts.json'
p.write_text(json.dumps(out, indent=2, ensure_ascii=False) + '\n', encoding='utf-8', newline='\n')
print('wrote', p, p.stat().st_size)
for k, v in repairs.items():
    print(k, v['variant'], v['old']['sha256'][:12], '->', v['first_candidate']['sha256'][:12], '->', v['new']['sha256'][:12], v['new']['bytes'])
print('machine gate ok', out['status']['machine_gate_ok'], 'real ui checks', len(out['screenshots']['real_ui_save_continue']))
