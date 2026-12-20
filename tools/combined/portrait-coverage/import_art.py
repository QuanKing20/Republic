"""Post-clearance only. Append the exact #467 art from an existing Git object store."""
import json,subprocess,hashlib
from pathlib import Path
from io import BytesIO
from PIL import Image
PIN='0fce9ba41420795d7f984d53f694dadbc2a2d598'
def append(root,repo,items):
    def blob(path):
        return subprocess.check_output(['git','-C',str(repo),'show',PIN+':'+path])
    parse=lambda data:json.JSONDecoder().raw_decode(data.decode().split('=',1)[1].lstrip())[0]
    approved=json.loads(Path(__file__).with_name('approved-467.json').read_text())
    libpath='assets/portraits/index.js'
    incoming=blob(libpath)
    assert hashlib.sha1(b'blob '+str(len(incoming)).encode()+b'\0'+incoming).hexdigest()=='2b4d1d04cd5b31a66844672bf16e3bada1ac7e17'
    old=(root/libpath).read_bytes();core=parse(old)
    existing={e['i'] for e in core}
    ch57=json.JSONDecoder().raw_decode((root/'src/chamber-ch57-catalog.js').read_text().split('=',1)[1].lstrip())[0]
    existing.update(e['i'] for e in ch57['added'])
    existing.update(e['i'] for e in parse((root/'src/ch102-art-catalog.js').read_bytes()))
    assert parse(incoming)[-36:]==approved and len(approved)==36
    pending={}
    for e in approved:
        assert e['i'] not in existing
        existing.add(e['i'])
        for b in e['b']:
            key='assets/portraits/'+e['i']+'abcde'[b]+'.webp'
            if (root/key).exists() or key in items:raise ValueError('Existing portrait '+key)
            data=blob(key)
            with Image.open(BytesIO(data)) as im:
                im.load()
                assert im.format=='WEBP' and im.mode=='RGB' and im.size==(640,800)
            pending[key]=data
    assert len(pending)==180
    # All checks precede writes. Preserve original catalog entries and art bytes.
    pending[libpath]=('const PLIB='+json.dumps(core+approved,separators=(',',':'))+';\n').encode()
    for key,data in pending.items():
        (root/key).write_bytes(data)
        items[key]=hashlib.sha256(data).hexdigest()
