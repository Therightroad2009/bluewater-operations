import sys,time,json,os
from concurrent.futures import ProcessPoolExecutor
def go(n):
    import importlib,glob
    for m in('pieces1','pieces2','pieces3'):
        try:M=importlib.import_module(m)
        except ModuleNotFoundError:continue
        if hasattr(M,n):
            t=time.time();p=getattr(M,n)();b=p.lint();os.makedirs('out',exist_ok=True);r=p.render(f'out/{p.name}.flac');p.midi(f'out/{p.name}.mid');json.dump(r,open(f'out/{p.name}.json','w'),default=float);return n,round(time.time()-t),r,b
if __name__=='__main__':
    with ProcessPoolExecutor(int(os.environ.get('J',3))) as ex:
        for n,t,r,b in ex.map(go,sys.argv[1:]):
            print(n,t,'s',{k:v for k,v in r.items() if k not in('name','title','sections','layers')});print('  ',r['layers']);print('  rub',b)
