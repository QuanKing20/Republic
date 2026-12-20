"""Sequential, resumable ComfyUI producer using already installed local models.
Candidate output only. Never downloads a model, sends externally or edits game files.
"""
import argparse,hashlib,json,time,uuid,urllib.request,urllib.parse
from pathlib import Path
from io import BytesIO
from PIL import Image
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def atomic(path,data):
    temp=path.with_suffix(path.suffix+'.tmp');temp.write_bytes(data);temp.replace(path)
class Comfy:
    def __init__(self,port,checkpoint):
        self.url=f'http://127.0.0.1:{port}';self.ckpt=checkpoint
        info=self.get('/object_info')
        models=info['CheckpointLoaderSimple']['input']['required']['ckpt_name'][0]
        if checkpoint not in models:raise ValueError(f'Checkpoint not installed. Available: {models}')
        if self.get('/queue').get('queue_running') or self.get('/queue').get('queue_pending'):raise ValueError('Local ComfyUI is already working; use an idle instance')
    def request(self,path,data=None,headers=None,timeout=30):
        with urllib.request.urlopen(urllib.request.Request(self.url+path,data=data,headers=headers or {}),timeout=timeout) as r:return r.read()
    def get(self,path):return json.loads(self.request(path))
    def upload(self,path):
        boundary=uuid.uuid4().hex;name='republic_'+sha(path)[:20]+path.suffix
        # ComfyUI image loader accepts PNG/WebP. Send only local synthetic portrait pixels.
        data=(f'--{boundary}\r\nContent-Disposition: form-data; name="image"; filename="{name}"\r\nContent-Type: image/webp\r\n\r\n'.encode()+path.read_bytes()+f'\r\n--{boundary}--\r\n'.encode())
        r=json.loads(self.request('/upload/image',data,{'Content-Type':f'multipart/form-data; boundary={boundary}'}))
        return (r.get('subfolder','')+'/' if r.get('subfolder') else '')+r['name']
    def generate(self,prompt,negative,seed,width,height,init=None,denoise=1):
        def node(cls,**inputs):return dict(class_type=cls,inputs=inputs)
        graph={'1':node('CheckpointLoaderSimple',ckpt_name=self.ckpt),'2':node('CLIPTextEncode',clip=['1',1],text=prompt),'3':node('CLIPTextEncode',clip=['1',1],text=negative)}
        if init:
            graph.update({'4':node('LoadImage',image=self.upload(init)),'5':node('ImageScale',image=['4',0],upscale_method='lanczos',width=width,height=height,crop='disabled'),'6':node('VAEEncode',pixels=['5',0],vae=['1',2])})
            latent=['6',0]
        else:
            graph['6']=node('EmptyLatentImage',width=width,height=height,batch_size=1);latent=['6',0]
        graph.update({'7':node('KSampler',model=['1',0],positive=['2',0],negative=['3',0],latent_image=latent,seed=seed,steps=24,cfg=5.5,sampler_name='dpmpp_2m',scheduler='karras',denoise=denoise),'8':node('VAEDecode',samples=['7',0],vae=['1',2]),'9':node('SaveImage',images=['8',0],filename_prefix='republic_portrait_candidate')})
        resp=json.loads(self.request('/prompt',json.dumps({'prompt':graph,'client_id':uuid.uuid4().hex}).encode(),{'Content-Type':'application/json'}))
        ident=resp['prompt_id'];start=time.monotonic()
        while time.monotonic()-start<900:
            hist=self.get('/history/'+ident).get(ident)
            if hist:
                if hist.get('status',{}).get('status_str')=='error':raise RuntimeError(str(hist['status']))
                images=hist.get('outputs',{}).get('9',{}).get('images',[])
                if images:
                    data=self.request('/view?'+urllib.parse.urlencode(images[0]))
                    with Image.open(BytesIO(data)) as im:
                        im.load()
                        if im.size!=(width,height):raise ValueError(f'Unexpected image dimensions {im.size}')
                        out=BytesIO();im.convert('RGB').save(out,'WEBP',quality=90,method=6)
                    return out.getvalue(),time.monotonic()-start
            time.sleep(2)
        raise TimeoutError('Job did not finish; inspect Comfy queue before resuming.')
def main():
    p=argparse.ArgumentParser();p.add_argument('game',type=Path);p.add_argument('queue',type=Path);p.add_argument('out',type=Path);p.add_argument('--checkpoint',required=True);p.add_argument('--port',type=int,default=8189);p.add_argument('--limit',type=int,default=12,help='new identity attempts this invocation');p.add_argument('--repairs',action='store_true');p.add_argument('--repair-limit',type=int,default=9);p.add_argument('--repairs-only',action='store_true');a=p.parse_args()
    q=json.loads(a.queue.read_text());a.out.mkdir(parents=True,exist_ok=True);rec=a.out/'receipts.json'
    receipts=json.loads(rec.read_text()) if rec.exists() else {};c=Comfy(a.port,a.checkpoint)
    def produce(file,prompt,seed,w,h,init=None,denoise=1):
        out=a.out/file;sig=dict(prompt=prompt,seed=seed,width=w,height=h,denoise=denoise,checkpoint=a.checkpoint,source=sha(init) if init else None)
        if out.exists():
            if file not in receipts or receipts[file]['inputs']!=sig or receipts[file]['sha256']!=sha(out):raise ValueError(f'Existing candidate does not match receipt: {file}')
            return out
        data,secs=c.generate(prompt,q['negative'],seed,w,h,init,denoise);atomic(out,data)
        receipts[file]=dict(inputs=sig,sha256=sha(out),seconds=round(secs,2),review='pending')
        atomic(rec,(json.dumps(receipts,indent=2)+'\n').encode());print(file,round(secs,2),'seconds, pending art review',flush=True);return out
    if a.repairs or a.repairs_only:
        repaired=0
        for j in q['repairs']:
            original=a.game/'assets/portraits'/j['file']
            if sha(original)!=j['original']:raise ValueError(f'Original differs: {original}')
            if not (a.out/j['file']).exists():
                if repaired>=a.repair_limit:continue
                repaired+=1
            produce(j['file'],j['prompt'],j['seed'],j['width'],j['height'],original,j['denoise'])
    if a.repairs_only:return
    completed=0
    for j in q['new']:
        i=j['entry']['i']
        if all((a.out/(i+letter+'.webp')).exists() for letter in 'abcde'):
            for letter in 'abcde':
                f=i+letter+'.webp'
                if f not in receipts or sha(a.out/f)!=receipts[f]['sha256']:raise ValueError('Corrupt completed identity '+i)
            continue
        if completed>=a.limit:break
        anchor=produce(i+'b.webp',f"{j['style']}, {j['description']}, age 42",j['seed'],640,800)
        for b in (0,2,3,4):
            age=j['ages'][b];add='silver hair and natural age lines' if age>=72 else 'naturally aged skin'
            produce(i+'abcde'[b]+'.webp',f"{j['style']}, exact same person and facial structure as reference, {j['description']}, age {age}, {add}",j['seed']+b+1,640,800,anchor,{0:.45,2:.42,3:.55,4:.62}[b])
        completed+=1
if __name__=='__main__':main()
