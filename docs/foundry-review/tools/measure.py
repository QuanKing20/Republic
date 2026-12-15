#!/usr/bin/env python3
"""Run a command, print JSON {code, wall_s, user_s, sys_s, maxrss_kib}. Usage: measure.py OUT.json -- cmd args...
stdout/stderr of the command pass through to this process unchanged."""
import json, resource, subprocess, sys, time
out = sys.argv[1]; cmd = sys.argv[sys.argv.index("--") + 1:]
t = time.time(); p = subprocess.run(cmd); w = time.time() - t
r = resource.getrusage(resource.RUSAGE_CHILDREN)
json.dump({"cmd": cmd, "code": p.returncode, "wall_s": round(w, 2), "user_s": round(r.ru_utime, 2),
           "sys_s": round(r.ru_stime, 2), "maxrss_kib": r.ru_maxrss}, open(out, "w"))
print(open(out).read(), file=sys.stderr)
sys.exit(p.returncode)
