"""Run CH93 evidence validators together. Exit 1 when any missing/failed check.
Even an exit 0 means machine evidence only, not artistic approval or release readiness.
Usage: quality-entrypoint.py PANEL ARCHIVE ATLAS_RECEIPT SHOT_DIR PORTRAIT_RECEIPT
"""
import importlib.util,json,sys
from pathlib import Path
def load(n,f):
 s=importlib.util.spec_from_file_location(n,f);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def run(args):
 p,a,r,s,pr=args;root=Path(__file__).parent
 ag=load('atlas_gate',root/'atlas-gate.py')
 path=root/'gate.py'
 if not path.exists():path=root.parent/'ch92'/'gate.py'
 pg=load('portrait_gate',path)
 panel=ag.read_json(p);atlas=ag.verify(ag.read_json(r),panel,s,a);portrait=pg.verify(ag.read_json(pr),panel,a)
 clear=atlas['machine_visual_clear'] and portrait['visual_coverage_gate_pass']
 return {'machine_clear':clear,'release_accepted':False,'independent_art_review_required':True,'atlas':atlas,'portrait':portrait}
if __name__=='__main__':
 try:r=run(sys.argv[1:]);print(json.dumps(r,indent=2));sys.exit(0 if r['machine_clear'] else 1)
 except Exception as e:print(json.dumps({'machine_clear':False,'release_accepted':False,'error':str(e)}));sys.exit(1)
