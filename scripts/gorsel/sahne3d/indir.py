import json,sys,os,urllib.request
from concurrent.futures import ThreadPoolExecutor as T
D=(__import__('os').environ.get('PH') or './ph').rstrip('/')+'/'
def get(u,p):
    if os.path.exists(p) and os.path.getsize(p): return
    os.makedirs(os.path.dirname(p),exist_ok=True)
    for _ in range(3):
        try:
            r=urllib.request.Request(u,headers={'User-Agent':'asset-fetch/1.0'}); open(p,'wb').write(urllib.request.urlopen(r,timeout=60).read()); return
        except Exception as e: err=e
    print('HATA',u,err)
def one(a):
    k,i,res=a.split(':'); 
    f=D+'j/'+i+'.json'; get('https://api.polyhaven.com/files/'+i,f); j=json.load(open(f))
    out=[]
    if k=='m':
        r=j['gltf'].get(res) or list(j['gltf'].values())[0]; g=r['gltf']; out.append((g['url'],D+i+'/'+i+'.gltf'))
        for n,v in g['include'].items(): out.append((v['url'],D+i+'/'+n))
    if k=='t':
        for n in ('Diffuse','nor_gl','Rough','Displacement','AO'):
            if n in j: r=j[n].get(res) or list(j[n].values())[0]; v=r.get('jpg') or r.get('png'); out.append((v['url'],D+i+'/'+n+'.jpg'))
    if k=='h':
        v=j['hdri'][res]['hdr']; out.append((v['url'],D+i+'.hdr'))
    for u,p in out: get(u,p)
    return i+' '+str(sum(os.path.getsize(p) for _,p in out)//1024)+'K'
with T(8) as t:
    for r in t.map(one,sys.argv[1:]): print(r)
