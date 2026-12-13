import urllib.request as u,json,concurrent.futures as cf,sys
def check(row):
 n,v=row.split('==')
 try:
  with u.urlopen('https://pypi.org/pypi/'+n+'/'+v+'/json',timeout=15) as r:
   d=json.load(r)
   return [row,[(s['id'],s['aliases'],s['fixed_in']) for s in d['vulnerabilities'] if not s['withdrawn']]]
 except Exception as e:return [row,str(e)[:130]]
print(json.dumps(list(cf.ThreadPoolExecutor(5).map(check,sys.argv[1:]))))
