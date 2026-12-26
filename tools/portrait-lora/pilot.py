"""Local-only SDXL pilot for Republic. No network access beyond numeric loopback."""
import argparse, base64, hashlib, io, json, math, random, secrets, shutil, struct, time, uuid
from pathlib import Path
from urllib.request import Request, build_opener, ProxyHandler, HTTPRedirectHandler
from PIL import Image, ImageStat

HERE=Path(__file__).resolve().parent
ART=HERE.parents[1]/'desktop-preview/assets/portraits'
DATA=json.loads((HERE/'selection.json').read_text())
AGES=(22,30,40,50,60,70,80)
CK='sd_xl_base_1.0.safetensors'
CLIP='CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors'
IPA='ip-adapter_sdxl_vit-h.safetensors'
STYLE='rplcbrush, realistic oil on canvas, American civic portrait, nuanced brushwork, natural skin texture'
BRIEFS=[
'deep brown skin, short tight curls, oval face, forest green blazer',
'light olive skin, broad jaw, wavy hair, charcoal suit and rust tie',
'east Asian, blunt bob, high cheekbones, narrow glasses, navy blazer',
'Black, broad cheekbones, close cropped curls, gold tie, dark blue jacket',
'copper complexion, long thick braid, burgundy tailored jacket',
'South Asian, narrow face, side parted hair, round glasses, dark teal suit',
'freckled fair skin, auburn waves, light eyes, charcoal blazer',
'light brown skin, high forehead, neat mustache, tan sport coat',
'olive skin, long nose, expressive brows, dark eyes, cream suit',
'east Asian, angular jaw, straight swept hair, green striped tie',
'medium brown skin, square jaw, natural coils, plum suit, pearl studs',
'fair skin, heavy brows, wide nose, square spectacles, tweed suit',
'South Asian, long face, center part low bun, teal lapels',
'brown skin, cropped curls, broad smile, black rim glasses, grey suit',
'light skin, narrow jaw, cropped hair, gold earrings, navy blazer',
'tan complexion, aquiline nose, wide set eyes, trimmed beard, maroon tie',
'Black, round cheeks, braided updo, rectangular glasses, sand blazer',
'fair ruddy complexion, curly hair, slender nose, dark brown suit',
'light brown skin, shoulder length loose curls, strong chin, cobalt jacket',
'deep brown skin, long face, short coiled hair, neat beard, graphite suit']
def require(ok,msg):
    if not ok: raise ValueError(msg)
def digest(b):return hashlib.sha256(b).hexdigest()
def sha(p):return digest(p.read_bytes())
def save(p,x):
    tmp=p.with_suffix('.writing')
    tmp.write_text(json.dumps(x,indent=2),encoding='utf8')
    tmp.replace(p)
def selection():
    a=DATA['train']; b=DATA['references']
    require(len(a)==len({e['id'] for e in a})==80 and len(b)==21,'incorrect sample size')
    require(len({e['id'] for e in a+b})==101,'reference identity leaked into training')
    pairs=[(e['file'],e['sha256']) for e in a]
    for e in b:
        require(len(e['files'])==len(e['sha256'])==7,'incomplete reference')
        pairs.extend(zip(e['files'],e['sha256']))
    require(len(set(h for _,h in pairs))==len(pairs),'duplicate painting')
    for f,h in pairs:
        require(Path(f).name==f and sha(ART/f)==h,'wrong source '+f)
        with Image.open(ART/f) as im: im.load()
def node(name,**kw): return dict(class_type=name,inputs=kw)
def graph_base():
    return {'1':node('CheckpointLoaderSimple',ckpt_name=CK)}
def train_graph(names,prefix,steps):
    g=graph_base()
    def add(kind,**kw):
        key=str(len(g)+1);g[key]=node(kind,**kw);return [key,0]
    pairs=[]
    for name,e in zip(names,DATA['train'],strict=True):
        src=add('LoadImage',image=name)
        scale=add('ImageScale',image=src,width=512,height=640,upscale_method='area',crop='center')
        latent=add('VAEEncode',pixels=scale,vae=['1',2])
        caption=STYLE+', '+('woman' if e['gender']==0 else 'man')+', age '+str(e['age'])+', head and shoulders, formal clothing'
        pairs.append((latent,add('CLIPTextEncode',clip=['1',1],text=caption)))
    # Balanced tree keeps cached intermediate latent batches bounded.
    while len(pairs)>1:
        new=[]
        for i in range(0,len(pairs)-1,2):
            (a,b),(c,d)=pairs[i:i+2]
            new.append((add('LatentBatch',samples1=a,samples2=c),add('ConditioningCombine',conditioning_1=b,conditioning_2=d)))
        pairs=new+pairs[len(new)*2:]
    lat,pos=pairs[0]
    out=add('TrainLoraNode',model=['1',0],latents=lat,positive=pos,batch_size=1,
        grad_accumulation_steps=1,steps=steps,learning_rate=.00008,rank=4,optimizer='AdamW',
        loss_function='MSE',seed=122612,training_dtype='bf16',lora_dtype='bf16',
        quantized_backward=False,algorithm='LoRA',gradient_checkpointing=True,
        checkpoint_depth=1,offloading=True,existing_lora='[None]',bucket_mode=False,bypass_mode=False)
    add('SaveLoRA',lora=out,prefix=prefix,steps=steps)
    if steps>2:add('LossGraphNode',loss=[out[0],1],filename_prefix=prefix+'_loss')
    return g
def render_graph(i,k,weight,anchor,attempt=0):
    require(0<=i<20 and 0<=k<7 and (k==2)==(anchor is None),'bad stage')
    g=graph_base()
    g['2']=node('LoraLoaderModelOnly',model=['1',0],lora_name=weight,strength_model=.76)
    hair=['youthful adult','early adulthood','mature adult','subtle silver at temples','visible wrinkles and graying hair','silver hair, prominent wrinkles','white hair, deep age lines'][k]
    text=f"{STYLE}, fictional {'man' if i%2 else 'woman'}, {AGES[k]} years old, {hair}, {BRIEFS[i]}, head and shoulders, entire head centered with room above, subdued slate background, soft window light"
    g['3']=node('CLIPTextEncode',clip=['1',1],text=text)
    g['4']=node('CLIPTextEncode',clip=['1',1],text='photograph, 3D render, cartoon, text, signature, cropped head, hands, extra face, duplicate person, malformed eyes, blurred')
    model=['2',0]
    if anchor:
        g['5']=node('LoadImage',image=anchor)
        g['6']=node('CLIPVisionLoader',clip_name=CLIP)
        g['7']=node('IPAdapterModelLoader',ipadapter_file=IPA)
        g['8']=node('IPAdapterAdvanced',model=model,ipadapter=['7',0],image=['5',0],clip_vision=['6',0],weight=.68 if k in (0,5,6) else .76,weight_type='linear',combine_embeds='concat',start_at=0.,end_at=.89,embeds_scaling='V only')
        model=['8',0]
    g['9']=node('EmptyLatentImage',width=640,height=800,batch_size=1)
    g['10']=node('KSampler',model=model,positive=['3',0],negative=['4',0],latent_image=['9',0],seed=7831000+i*1000+k*10+attempt,steps=28,cfg=6.5,sampler_name='dpmpp_2m',scheduler='karras',denoise=1.)
    g['11']=node('VAEDecode',samples=['10',0],vae=['1',2])
    g['12']=node('SaveImage',images=['11',0],filename_prefix=f'RepublicPilot/character{i+1:02}-{k}-{attempt}')
    return g
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args): raise ValueError('loopback redirect refused')
opener=build_opener(ProxyHandler({}),NoRedirect())
def call(port,path,data=None,typ='application/json'):
    if isinstance(data,dict):data=json.dumps(data).encode()
    req=Request(f'http://127.0.0.1:{port}/'+path,data,{'Content-Type':typ})
    with opener.open(req,timeout=240) as f:return json.load(f)
def upload(port,p):
    name='rp_'+sha(p)[:24]+p.suffix
    boundary=uuid.uuid4().hex
    body=(f'--{boundary}\r\nContent-Disposition: form-data; name="image"; filename="{name}"\r\nContent-Type: application/octet-stream\r\n\r\n'.encode()+p.read_bytes()+f'\r\n--{boundary}--\r\n'.encode())
    v=call(port,'upload/image',body,'multipart/form-data; boundary='+boundary)
    require(v['type']=='input' and not v.get('subfolder'),'unexpected upload')
    return v['name']
def validate(g,info):
    for key,n in g.items():
        cls=n['class_type'];require(cls in info,'Missing node '+cls)
        spec=info[cls]['input'];fields=n['inputs']
        missing=set(spec['required'])-set(fields)
        require(not missing,cls+' missing '+str(missing))
        for field,val in fields.items():
            opts={**spec['required'],**spec.get('optional',{})}
            require(field in opts,cls+' unsupported field '+field)
            if isinstance(val,list):
                require(val[0] in g and int(val[0])<int(key),'broken graph')
            elif cls!='LoadImage':
                allowed=opts[field][0]
                if allowed=='COMBO':allowed=opts[field][1].get('options')
                if isinstance(allowed,list): require(val in allowed,cls+' unavailable '+str(val))
def run(port,graph,log):
    signature=digest(json.dumps(graph,sort_keys=True).encode())
    if log.exists():
        rec=json.loads(log.read_text());require(rec['signature']==signature,'Changed configuration. Use a new work folder.')
        if 'outputs' in rec:return rec['outputs']
        require('id' in rec,'Submission uncertain. Inspect local ComfyUI before retrying.')
    else:
        q=call(port,'queue')
        require(not q['queue_running'] and not q['queue_pending'],'ComfyUI busy. Resume when idle.')
        rec={'signature':signature};save(log,rec)
        rec['id']=call(port,'prompt',{'prompt':graph})['prompt_id'];save(log,rec)
    for _ in range(36000):
        v=call(port,'history/'+rec['id']).get(rec['id'])
        if v:
            require(v['status']['status_str']=='success','ComfyUI failure. Check local history '+rec['id'])
            rec['outputs']=v['outputs'];save(log,rec);return v['outputs']
        time.sleep(2)
    raise TimeoutError('resume against existing prompt id')
def get_file(root,entry):
    p=(root/entry['subfolder']/entry['filename']).resolve()
    require(p.is_relative_to(root.resolve()) and entry['type']=='output','untrusted path')
    return p
def weights(path):
    with path.open('rb') as f:
        size=int.from_bytes(f.read(8),'little');require(1<size<16000000,'invalid header')
        head=json.loads(f.read(size))
        keys=[k for k in head if k!='__metadata__']
        require(keys and any('lora' in k.lower() for k in keys),'no adapter keys')
        active=False
        for k in keys:
            m=head[k];start,end=m['data_offsets']
            require(m['dtype']=='BF16' and end-start==2*math.prod(m['shape']) and 0<=start<end<=path.stat().st_size-size-8,'bad weights')
            f.seek(8+size+start)
            for (x,) in struct.iter_unpack('<H',f.read(end-start)):
                require(x&0x7f80!=0x7f80,'nonfinite weights')
                if ('up' in k.lower() or 'lora_b' in k.lower()) and x&0x7fff:active=True
        require(active,'no nonzero learned up-projection')
    return sha(path)
def learn(port,output,folder,work):
    selection()
    info=call(port,'object_info')
    require(output.is_dir() and folder.is_dir(),'point --output and --loras at existing ComfyUI directories')
    require(not any(str(x).startswith(('http:','https:')) for x in [output,folder]),'local folders required')
    devices=call(port,'system_stats')['devices']
    require(any('cuda' in str(d).lower() for d in devices),'CUDA device unavailable')
    require(shutil.disk_usage(output).free>3*1024**3,'need room for local model and images')
    for c in ('LoraLoaderModelOnly','IPAdapterModelLoader','CLIPVisionLoader','IPAdapterAdvanced','KSampler','SaveImage'):
        require(c in info,'missing '+c)
    for cls,field,expected in [('IPAdapterModelLoader','ipadapter_file',IPA),('CLIPVisionLoader','clip_name',CLIP)]:
        spec=info[cls]['input']['required'][field]
        require(expected in (spec[0] if isinstance(spec[0],list) else spec[1]['options']),'missing '+expected)
    validate(train_graph([x['file'] for x in DATA['train']],'RepublicPilot/probe',320),info)
    ident=work/'id.txt'
    if not ident.exists():ident.write_text(uuid.uuid4().hex[:12])
    token=ident.read_text()
    require(len(token)==12 and all(x in '0123456789abcdef' for x in token),'bad run id')
    for steps in (2,320):
        name=f'rp{token}_{steps}'
        stem='RepublicPilot/'+name
        log=work/(name+'.json')
        names=[upload(port,ART/e['file']) for e in DATA['train']] if not log.exists() else json.loads((work/(name+'.uploads')).read_text())
        save(work/(name+'.uploads'),names)
        graph=train_graph(names,stem,steps)
        validate(graph,info)
        run(port,graph,log)
        candidates=list((output/'RepublicPilot').glob(name+'_*.safetensors'))
        require(len(candidates)==1,'missing or ambiguous weights under '+str(output/'RepublicPilot'))
        model=candidates[0];checksum=weights(model)
        print('validated',steps,checksum,flush=True)
    fname='Republic_'+token+'.safetensors'
    dest=folder/fname
    if not dest.exists():
        with dest.open('xb') as dst, model.open('rb') as src:shutil.copyfileobj(src,dst)
    require(sha(dest)==checksum,'adapter copy mismatch')
    save(work/'adapter.json',dict(file=fname,sha256=checksum,steps=320,source=sha(HERE/'selection.json'),checkpoint=CK))
    return fname
def fingerprint(im):
    # Average luminance over adjacent cells for analysis, without modifying source files.
    px=im.convert('L').resize((17,16))
    return sum(int(px.getpixel((x,y))>px.getpixel((x+1,y)))<<(16*y+x) for y in range(16) for x in range(16))
def inspect(p):
    with Image.open(p) as im:
        im.load()
        require(im.size==(640,800),'wrong resolution')
        l=ImageStat.Stat(im.convert('L'))
        require(25<=l.mean[0]<=225 and l.stddev[0]>14,'bad exposure or contrast')
        return fingerprint(im)
def render(port,output,work,weight):
    info=call(port,'object_info')
    validate(render_graph(0,0,weight,'anchor.png'),info)
    dest=work/'frames';dest.mkdir(exist_ok=True)
    taken={}
    for path in ART.glob('*.webp'):
        with Image.open(path) as im:taken[fingerprint(im)]=path.name
    for i in range(20):
        anchor=None
        for k in (2,0,1,3,4,5,6):
            key=f'rp{i+1:02}'+chr(97+k)
            path=dest/(key+'.png')
            for attempt in range(3):
                log=work/f'{key}-{attempt}.json'
                graph=render_graph(i,k,weight,anchor,attempt)
                rec=run(port,graph,log)
                source=get_file(output,rec['12']['images'][0])
                try:
                    fp=inspect(source)
                    require(all((fp^x).bit_count()>=10 for x in taken),'possible duplicate')
                except ValueError as ex:
                    save(work/f'{key}-{attempt}.reject',dict(reason=str(ex),file=source.name))
                    continue
                taken[fp]=key
                if path.exists():require(sha(path)==sha(source),'changed frame '+key)
                else:shutil.copyfile(source,path)
                break
            else:raise ValueError('three rejected attempts on '+key+'; review evidence')
            if k==2:
                tag=work/(key+'.input')
                if not tag.exists():tag.write_text(upload(port,path))
                anchor=tag.read_text()
            print(key,flush=True)
    save(work/'frames.json',{p.name:sha(p) for p in sorted(dest.glob('rp*.png'))})
def frames(work,i):return [work/'frames'/f'rp{i+1:02}{k}.png' for k in 'abcdefg']
def fileset(work):
    expected=json.loads((work/'frames.json').read_text())
    actual={p.name:sha(p) for i in range(20) for p in frames(work,i)}
    require(expected==actual and len(set(actual.values()))==140,'missing, altered or duplicate files')
    return digest(json.dumps(actual,sort_keys=True).encode())
def audit(work,model):
    stamp=fileset(work)
    require(model in [m['name'] for m in call(11434,'api/tags')['models']] and 'cloud' not in model.lower(),'local vision model required')
    allowed={'identity_drift','anatomy','age_reversal','crop','wrong_subject','uncertain'}
    schema={'type':'object','properties':{'flags':{'type':'array','items':{'type':'string','enum':sorted(allowed)}},'reason':{'type':'string'}},'required':['flags','reason'],'additionalProperties':False}
    results=[]
    for i in range(20):
        fn=work/f'vision{i:02}.json'
        if fn.exists():
            item=json.loads(fn.read_text())
            if item.get('stamp')==stamp and item.get('model')==model:
                results.append(item);continue
        data={'model':model,'stream':False,'format':schema,'options':{'temperature':0},'keep_alive':0,
              'messages':[{'role':'user','content':'Review these seven fictional oil paintings in order ages 22,30,40,50,60,70,80. Flag visible identity drift, malformed eyes, hands or anatomy, reversed or missing age progression, cropping, extra people or uncertainty. No flags only if all seven meet the brief. Explain the largest visual differences including the first and last image. Brief: '+BRIEFS[i],
              'images':[base64.b64encode(p.read_bytes()).decode() for p in frames(work,i)]}]}
        v=json.loads(call(11434,'api/chat',data)['message']['content'])
        require(type(v['flags']) is list and set(v['flags'])<=allowed and isinstance(v['reason'],str) and len(v['reason'].strip())>=15,'invalid vision reply')
        item=dict(stamp=stamp,model=model,flags=v['flags'],reason=v['reason'])
        results.append(item);save(fn,item)
    save(work/'vision.json',results)
    print('Reviews',len(results),'held for review',sum(bool(r['flags']) for r in results))
def uri(p):
    mime='webp' if p.suffix=='.webp' else 'png'
    return 'data:image/'+mime+';base64,'+base64.b64encode(p.read_bytes()).decode()
def compare(work):
    stamp=fileset(work)
    keyfile=work/'answer-key.json'
    if not keyfile.exists():
        keys=['A']*10+['B']*10;secrets.SystemRandom().shuffle(keys)
        save(keyfile,dict(stamp=stamp,sides=keys))
    key=json.loads(keyfile.read_text());require(key['stamp']==stamp,'comparison changed')
    def row(paths):return [uri(p) for p in paths]
    pairs=[]
    for i in range(20):
        refs=[ART/f for f in DATA['references'][i+1]['files']]
        pair=[row(frames(work,i)),row(refs)]
        pairs.append(pair if key['sides'][i]=='A' else pair[::-1])
    doc=(HERE/'compare.html').read_text(encoding='utf8')
    (work/'blind.html').write_text(doc.replace('/*DATA*/null',json.dumps(dict(pairs=pairs,stamp=stamp))),encoding='utf8')
    # This separate, explicitly labelled reference view must stay closed until voting is done.
    ref=row([ART/f for f in DATA['references'][0]['files']])
    (work/'after-voting.html').write_text(doc.replace('/*DATA*/null',json.dumps(dict(pairs=[p[0] if k=='A' else p[1] for p,k in zip(pairs,key['sides'])],reference=ref,stamp=stamp))),encoding='utf8')
def score(work,ballot):
    token=fileset(work)
    key=json.loads((work/'answer-key.json').read_text())
    result=json.loads(ballot.read_text(encoding='utf8'))
    reviews=json.loads((work/'vision.json').read_text())
    require(token==result['stamp']==key['stamp'] and len(reviews)==20 and all(v['stamp']==token for v in reviews),'stale review')
    votes=result['votes'];require(len(votes)==20 and all(x in ['A','B','tie','reject'] for x in votes),'incomplete votes')
    wins=sum(x==y for x,y in zip(votes,key['sides']))
    eligible=wins>=12 and 'reject' not in votes and not any(r['flags'] for r in reviews)
    report=dict(stamp=token,wins=wins,ties=votes.count('tie'),rejected=votes.count('reject'),eligible_for_independent_review=eligible,auto_import=False)
    save(work/'decision.json',report);print(report)
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('mode',choices=['check','train','run','compare','audit','score'])
    ap.add_argument('--port',default=8189,type=int)
    ap.add_argument('--work',type=Path,default=Path.home()/'RepublicLoRA-pilot')
    ap.add_argument('--output',type=Path);ap.add_argument('--loras',type=Path)
    ap.add_argument('--model',default='qwen3-vl:8b-instruct');ap.add_argument('--ballot',type=Path)
    a=ap.parse_args();selection()
    if a.mode=='check':print('Verified 80 source paintings and 21 separate reference identities');return
    work=a.work.resolve();require(not work.is_relative_to(HERE.parents[1]),'keep output outside project')
    work.mkdir(exist_ok=True,parents=True)
    if a.mode in ('train','run'):
        require(a.output and a.loras,'provide --output and --loras')
        w=learn(a.port,a.output,a.loras,work)
        if a.mode=='train':return
        render(a.port,a.output,work,w)
    if a.mode in ('compare','run'):compare(work)
    if a.mode in ('audit','run'):audit(work,a.model)
    if a.mode=='score':score(work,a.ballot)
if __name__=='__main__':main()
