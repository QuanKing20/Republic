import json, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
import pilot as p

class Pilot(unittest.TestCase):
    def test_input_hashes(self):
        p.selection()
    def test_aligned(self):
        names=[e['file'] for e in p.DATA['train']]
        g=p.train_graph(names,'test',320)
        t=next(n['inputs'] for n in g.values() if n['class_type']=='TrainLoraNode')
        def seq(link,lat):
            n=g[link[0]];v=n['inputs']
            if n['class_type']=='CLIPTextEncode':return [v['text']]
            if n['class_type']=='LoadImage':return [v['image']]
            if n['class_type']=='VAEEncode':return seq(v['pixels'],lat)
            if n['class_type']=='ImageScale':return seq(v['image'],lat)
            a,b=('samples1','samples2') if lat else ('conditioning_1','conditioning_2')
            return seq(v[a],lat)+seq(v[b],lat)
        self.assertEqual(seq(t['latents'],True),names)
        captions=seq(t['positive'],False)
        self.assertEqual(len(captions),80)
        for e,cap in zip(p.DATA['train'],captions):self.assertIn('age '+str(e['age'])+',',cap)
        self.assertTrue(t['offloading'] and t['gradient_checkpointing'])
    def test_140(self):
        seeds=set()
        for i in range(20):
            for k in range(7):
                g=p.render_graph(i,k,'x',None if k==2 else 'anchor')
                self.assertEqual('8' in g,k!=2)
                self.assertEqual(g['2']['inputs']['lora_name'],'x')
                seeds.add(g['10']['inputs']['seed'])
        self.assertEqual(len(seeds),140)
    def test_busy(self):
        with tempfile.TemporaryDirectory() as d,patch.object(p,'call',return_value={'queue_running':[1],'queue_pending':[]}):
            with self.assertRaises(ValueError):p.run(8189,{},Path(d)/'log')
    def test_resume(self):
        with tempfile.TemporaryDirectory() as d,patch.object(p,'call',side_effect=[{'queue_running':[],'queue_pending':[]},{'prompt_id':'id'},{'id':{'status':{'status_str':'success'},'outputs':{'12':{}}}}]) as call:
            log=Path(d)/'job.json'
            p.run(8189,{},log);p.run(8189,{},log)
            self.assertEqual(call.call_count,3)
            with self.assertRaises(ValueError):p.run(8189,{'other':{}},log)
    def test_nonfinite(self):
        with tempfile.TemporaryDirectory() as d:
            f=Path(d)/'fake'
            head=json.dumps({'model.lora_up.weight':{'shape':[1],'dtype':'BF16','data_offsets':[0,2]}}).encode()
            for x in (0,0x7f80,0xffc1):
                f.write_bytes(len(head).to_bytes(8,'little')+head+x.to_bytes(2,'little'))
                with self.assertRaises(ValueError):p.weights(f)
    def test_scoring(self):
        with tempfile.TemporaryDirectory() as d,patch.object(p,'fileset',return_value='token'):
            w=Path(d);p.save(w/'answer-key.json',dict(stamp='token',sides=['A']*10+['B']*10))
            clean=[dict(stamp='token',flags=[]) for _ in range(20)]
            p.save(w/'vision.json',clean)
            for count in (11,12):
                p.save(w/'ballot.json',dict(stamp='token',votes=['A']*10+['B']*(count-10)+['tie']*(20-count)))
                p.score(w,w/'ballot.json')
                self.assertEqual(json.loads((w/'decision.json').read_text())['eligible_for_independent_review'],count==12)
            clean[0]['flags']=['uncertain'];p.save(w/'vision.json',clean);p.score(w,w/'ballot.json')
            self.assertFalse(json.loads((w/'decision.json').read_text())['eligible_for_independent_review'])
    def test_gallery_fixture(self):
        with tempfile.TemporaryDirectory() as d:
            w=Path(d);(w/'frames').mkdir()
            with patch.object(p,'uri',side_effect=lambda q:q.name),patch.object(p,'fileset',return_value='fixture'):
                p.compare(w)
                key=json.loads((w/'answer-key.json').read_text())
                doc=(w/'blind.html').read_text()
                self.assertEqual(key['sides'].count('A'),10)
                self.assertIn('rp20g.png',doc)
                self.assertNotIn('civic4401a.webp',doc)
                self.assertIn('civic4401a.webp',(w/'after-voting.html').read_text())
    def test_bad_paths(self):
        with self.assertRaises(ValueError):p.get_file(Path.cwd(),dict(filename='../escape',subfolder='',type='output'))
if __name__=='__main__':unittest.main()
