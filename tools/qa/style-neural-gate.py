#!/usr/bin/env python3
"""Independent DINOv2 reference-based visual examination, CPU inference, no external API.
No learned classifier on people. This narrow environment-style benchmark is deliberately
fail-closed: one missed negative or flagged original blocks neural certification.
"""
import argparse, hashlib, importlib.util, io, json, os, subprocess, sys, time
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter
import numpy as np

MODEL='facebook/dinov2-small'
REVISION='150c8e7bb7cef2d30ec31b13a517af14840ee3f7'
MIN_MARGIN=.025 # conservative promotion buffer; near-ties are quarantined, never certified
REFERENCE={
 'citizen-office':'fb29c28bc865febe8e97ef931987e56c3dd17bc4de06adf851532b2677f56a22',
 'governor-office':'273d034b49ae81b168f5922d81d843472631a18a2347e05224b82b91b49fafdd',
 'legislative-office':'a6ff111d0cf96d739d0fa78ccbdd1d698c7a1e221ba128d5f979be422e092a16',
 'president-office':'1a774f1f19a32ef77e11d65e6ef7c35687c65e996e63986bce23f414300d3335',
}
def sha(raw):return hashlib.sha256(raw).hexdigest()
def pixel_module(root):
    spec=importlib.util.spec_from_file_location('pixel_gate',root/'tools/qa/style-pixel-gate.py')
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod);return mod
def record(label,group,variant,image,source_hash=None):
    return {'label':label,'group':group,'variant':variant,'image':image.convert('RGB'),'sourceHash':source_hash}
def normalize(x):
    return x / max(float(np.linalg.norm(x)),1e-12)
def features(model,processor,records,torch):
    # Content-biased late CLS is not the only signal: summarize middle-layer patch
    # means and standard deviations to represent texture/material statistics.
    chunks=[]
    for i in range(0,len(records),8):
        ims=[r['image'].resize((224,224),Image.Resampling.BILINEAR) for r in records[i:i+8]]
        inputs=processor(images=ims,return_tensors='pt',do_resize=False,do_center_crop=False)
        with torch.inference_mode():
            out=model(**inputs,output_hidden_states=True)
        for j in range(len(ims)):
            parts=[]
            for layer in (3,6,9):
                x=out.hidden_states[layer][j,1:].float().cpu().numpy()
                parts.extend([normalize(x.mean(axis=0)),normalize(x.std(axis=0))])
            chunks.append(normalize(np.concatenate(parts)))
    return np.stack(chunks)
def score(vec, positive, negative):
    # Nearest-reference cosine margin: not a probability. No fit on holdout images.
    p=float((positive@vec).max());n=float((negative@vec).max())
    margin=p-n
    return {'paintedSimilarity':round(p,6),'legacySimilarity':round(n,6),'margin':round(margin,6),'pass':margin>=MIN_MARGIN,'decision':'painted' if margin>=MIN_MARGIN else 'legacy' if margin<=-MIN_MARGIN else 'uncertain'}
def main(root):
    start=time.perf_counter();out=root/'qa-report/visual-style';out.mkdir(parents=True,exist_ok=True)
    report={'mode':'neural-reference-screening','model':MODEL,'modelRevision':REVISION,'minimumPromotionMargin':MIN_MARGIN,'status':'blocked','referenceHashes':REFERENCE,'validation':[],'candidates':[],'repairQueue':[],'limitations':['DINOv2 is a general visual encoder, not an aesthetic expert; features can encode content as well as style.','Four painted environments and generated legacy variants are a narrow benchmark, not independent generalization evidence.','Leave-one-environment-family-out excludes all variants of a tested original.','The 0.025 buffer was selected after the first benchmark exposed a near tie; seeds 97 and 113 are newly generated holdout variants.','Pinned reference weights and images, no paid inference or external image upload.']}
    try:
        import cairosvg
        import torch
        from transformers import AutoImageProcessor, AutoModel
        from huggingface_hub import hf_hub_download
        torch.set_num_threads(min(4,max(1,os.cpu_count() or 1)))
        report['commit']=subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()
        report['manifestSha256']=sha((root/'assets/scenes/index.js').read_bytes())
        report['legacyGeneratorSha256']=sha((root/'src/scenes.js').read_bytes())
        weights=Path(hf_hub_download(MODEL,'model.safetensors',revision=REVISION))
        report['weightsSha256']=sha(weights.read_bytes())
        model=AutoModel.from_pretrained(MODEL,revision=REVISION,use_safetensors=True,trust_remote_code=False).eval()
        processor=AutoImageProcessor.from_pretrained(MODEL,revision=REVISION,trust_remote_code=False)
        records=[]
        for key,h in REFERENCE.items():
            path=root/'tools/qa/style-reference/positive'/(key+'.webp')
            raw=path.read_bytes()
            if sha(raw)!=h:raise RuntimeError('Pinned reference mismatch '+key)
            im=Image.open(io.BytesIO(raw)).convert('RGB')
            for variant,v in [('original',im),('darkened',ImageEnhance.Brightness(im).enhance(.55)),('blurred',im.filter(ImageFilter.GaussianBlur(2)))]:records.append(record('painted',key,variant,v,h))
        px=pixel_module(root)
        fixtures=json.loads(subprocess.check_output(['node','-e',px.FIXTURES.replace('[17,3,42]','[17,3,42,97,113]'),str(root/'src/scenes.js'),json.dumps(px.LEGACY)],timeout=30,text=True))
        for f in fixtures:
            raw=cairosvg.svg2png(bytestring=f['svg'].encode(),output_width=768,output_height=144)
            im=Image.open(io.BytesIO(raw)).convert('RGB');records.append(record('legacy',f['k'],str(f['seed']),im,sha(raw)))
            if f['seed'] in (42,97,113):
                # Hard negatives: noise can fool pixel-flatness metrics, but should not
                # magically turn flat vector illustration into a painterly environment.
                rng=np.random.default_rng(4102+f['seed']);a=np.asarray(im,dtype=np.float32)
                sigma={42:12,97:8,113:18}[f['seed']]
                noisy=Image.fromarray(np.clip(a+rng.normal(0,sigma,a.shape),0,255).astype(np.uint8))
                records.append(record('legacy',f['k'],'noisy-'+str(f['seed']),noisy,sha(raw)))
        vec=features(model,processor,records,torch)
        pos=[i for i,r in enumerate(records) if r['label']=='painted' and r['variant']=='original']
        neg=[i for i,r in enumerate(records) if r['label']=='legacy' and r['variant']=='17']
        for i,r in enumerate(records):
            p=[j for j in pos if records[j]['group']!=r['group']]
            n=[j for j in neg if records[j]['group']!=r['group']]
            s=score(vec[i],vec[p],vec[n])
            correct=s['pass']==(r['label']=='painted')
            report['validation'].append({k:v for k,v in r.items() if k!='image'}|s|{'correct':correct})
        candidates=[]
        for key in REFERENCE:
            path=root/'assets/scenes'/(key+'.webp');raw=path.read_bytes()
            candidates.append(record('candidate',key,'current',Image.open(io.BytesIO(raw)),sha(raw)))
        feats=features(model,processor,candidates,torch)
        for i,r in enumerate(candidates):
            # An exact original must pass a leave-one-family-out test, not compare to itself.
            p=[j for j in pos if records[j]['sourceHash']!=r['sourceHash']]
            s=score(feats[i],vec[p],vec[neg])
            report['candidates'].append({k:v for k,v in r.items() if k!='image'}|s)
            if not s['pass']:
                report['repairQueue'].append({'key':r['group'],'sha256':r['sourceHash'],'action':'regenerate-environment-and-retest','reason':'Neural embedding closer to rejected vector art than painted references','evidence':s,'instructions':'Keep original portrait assets and career identities unchanged. Replace only this environment with a credible contemporary painted interior, natural lighting, textured materials and restrained palette.'})
        valid=report['validation'];painted=[r for r in valid if r['label']=='painted'];legacy=[r for r in valid if r['label']=='legacy']
        report['summary']={'paintedCorrect':sum(r['correct'] for r in painted),'paintedTotal':len(painted),'legacyCorrect':sum(r['correct'] for r in legacy),'legacyTotal':len(legacy),'candidatesPassed':sum(r['pass'] for r in report['candidates']),'candidateTotal':len(candidates),'uncertainNegatives':sum(r['decision']=='uncertain' for r in legacy),'newHoldoutCorrect':sum(r['correct'] for r in legacy if r['variant'] in ('97','113','noisy-97','noisy-113')),'newHoldoutTotal':sum(r['variant'] in ('97','113','noisy-97','noisy-113') for r in legacy)}
        if not all(r['correct'] for r in valid):raise RuntimeError('Held-out reference calibration failed; no neural certification')
        # Automatic correction is evidence-bound and stages only scene assets. Re-examine
        # the recovered bytes with the real neural model before offering a patch to the sprint.
        import copy
        from importlib.util import spec_from_file_location,module_from_spec
        spec=spec_from_file_location('scene_recovery',root/'tools/qa/style-recovery.py')
        recovery=module_from_spec(spec);spec.loader.exec_module(recovery)
        def examine_dir(directory):
            batch=[]
            for k in REFERENCE:
                raw=(directory/(k+'.webp')).read_bytes()
                batch.append(record('candidate',k,'current',Image.open(io.BytesIO(raw)),sha(raw)))
            vv=features(model,processor,batch,torch);result=[]
            for i,r in enumerate(batch):
                p=[j for j in pos if records[j]['sourceHash']!=r['sourceHash']]
                result.append({k:v for k,v in r.items() if k!='image'}|score(vv[i],vec[p],vec[neg]))
            return result
        def recover_and_retest(source,evidence,destination):
            plan=recovery.stage(root,source,evidence,destination,REFERENCE,report['commit'],report['weightsSha256'])
            retest=examine_dir(destination/'assets/scenes')
            plan['retest']=retest
            plan['status']='recovered-and-retested' if all(r['pass'] for r in retest) else 'recovery-rejected'
            (destination/'plan.json').write_text(json.dumps(plan,indent=2)+'\n',encoding='utf-8')
            if plan['status']!='recovered-and-retested':raise RuntimeError('Recovered candidate failed re-examination')
            return plan
        if not all(r['pass'] for r in report['candidates']):
            report['recovery']=recover_and_retest(root/'assets/scenes',report,out/'recovery-plan')
            raise RuntimeError('Candidate rejected; verified recovery patch staged, original revision remains blocked')
        # Real negative injection, in a temporary directory only. Use the held-out old
        # People vector and recompute features after conversion to WebP. This is not
        # a fabricated score or a mutation of the current production manifest.
        import tempfile, shutil
        with tempfile.TemporaryDirectory(prefix='art-recovery-drill-') as td:
            source=Path(td)/'scenes';shutil.copytree(root/'assets/scenes',source)
            cat=recovery.read_manifest((source/'index.js').read_bytes())
            original_hashes={k:sha((source/(k+'.webp')).read_bytes()) for k in cat}
            neg_img=next(r['image'] for r in records if r['label']=='legacy' and r['group']=='people' and r['variant']=='113')
            path=source/'legislative-office.webp';neg_img.save(path,format='WEBP',quality=85)
            raw=path.read_bytes();cat['legislative-office']=recovery.image_meta(raw,'legislative-office')
            (source/'index.js').write_bytes(recovery.manifest_bytes(cat))
            fixture=copy.deepcopy(report);fixture['manifestSha256']=sha((source/'index.js').read_bytes());fixture['candidates']=examine_dir(source)
            bad=[r['group'] for r in fixture['candidates'] if not r['pass']]
            if bad!=['legislative-office']:raise RuntimeError('Recovery drill did not isolate the actual injected legacy scene: '+str(bad))
            destination=out/'recovery-drill'
            plan=recover_and_retest(source,fixture,destination)
            for k,h in original_hashes.items():
                if sha((root/'assets/scenes'/(k+'.webp')).read_bytes())!=h:raise RuntimeError('Recovery drill modified production assets')
            if sha(path.read_bytes())!=cat['legislative-office']['sha256']:raise RuntimeError('Recovery drill changed rejected source')
            for k in plan['unscoredPreserved']:
                if sha((destination/'assets/scenes'/(k+'.webp')).read_bytes())!=original_hashes[k]:raise RuntimeError('Recovery lost additional scene '+k)
            report['recoveryDrill']={'injected':'legislative-office','rejectedHash':cat['legislative-office']['sha256'],'recovered':plan['status'],'retested':len(plan['retest']),'additionalPreserved':len(plan['unscoredPreserved']),'productionUnchanged':True}
        print('STYLE RECOVERY:',json.dumps(report['recoveryDrill']))

        # Screen all additional families against the existing held-out classifier.
        # No self-reference and no automatic recovery baseline for these images.
        # A passing score is exploratory style evidence, not independent calibration.
        scene_dir=root/'assets/scenes';catalog=recovery.read_manifest((scene_dir/'index.js').read_bytes())
        additional=[]
        for key in sorted(set(catalog)-set(REFERENCE)):
            if not __import__('re').fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',key):raise RuntimeError('Unsafe scene key')
            raw=(scene_dir/(key+'.webp')).read_bytes();recovery.validate_image(raw,key,catalog[key])
            additional.append(record('additional-candidate',key,'current',Image.open(io.BytesIO(raw)),sha(raw)))
        report['additionalCandidates']=[]
        if additional:
            extra_vec=features(model,processor,additional,torch)
            for i,r in enumerate(additional):
                p=[j for j in pos if records[j]['sourceHash']!=r['sourceHash']]
                s=score(extra_vec[i],vec[p],vec[neg])
                report['additionalCandidates'].append({k:v for k,v in r.items() if k!='image'}|s|{'calibration':'cross-family exploratory; no validated recovery source'})
                if not s['pass']:
                    report['repairQueue'].append({'key':r['group'],'sha256':r['sourceHash'],'action':'stage-regenerated-environment-and-retest','reason':'Additional uncalibrated scene below existing style margin; no approved replacement','evidence':s})
        report['summary']['additionalTotal']=len(additional)
        report['summary']['additionalPassed']=sum(r['pass'] for r in report['additionalCandidates'])
        report['limitations'].append('Additional scene families are exploratory cross-family screens; do not infer independent aesthetic certification or use them as recovery references.')
        if not all(r['pass'] for r in report['additionalCandidates']):raise RuntimeError('Additional scene screening flagged candidates; preserve originals and require regeneration and independent review')
        report['status']='neural-reference-pass'
    except Exception as e:report['error']=str(e)
    finally:
        report['elapsedSeconds']=round(time.perf_counter()-start,2)
        (out/'neural-screening.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
        (out/'neural-repair-queue.json').write_text(json.dumps(report['repairQueue'],indent=2)+'\n',encoding='utf-8')
        print('NEURAL STYLE:',json.dumps({k:report.get(k) for k in ('status','summary','elapsedSeconds','error','weightsSha256','commit')}))
    return 0 if report['status']=='neural-reference-pass' else 1
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[2]);a=p.parse_args();sys.exit(main(a.root.resolve()))
