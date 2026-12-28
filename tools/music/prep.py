# corrects octave names, evens out the level of held notes, removes room rumble; writes r_*.pkl
import pickle,numpy as np,sys
from concurrent.futures import ProcessPoolExecutor
SR=48000
SUS={'cello','viola','violins','bass','vtrem','ctrem','solo','horn','clar','flute','oboe','bassoon','vbow','glass'}
def go(n):
    from bank import I,N,one,RK
    import glob,os,re
    g,rx=I[n];off=0 if n in('piano','harp','solo') else 1;D={};lv={}
    for p in sorted(glob.glob(g)):
        q=one((n,p,rx))
        if not q:continue
        _,r,o,mi,ct,x=q;m=re.search(r'(?:^|_)([A-G]#?)(-?\d)',os.path.basename(p));true=N[m[1]]+12*(o+off+1)
        if true!=mi:ct=0 if n!='violins' else 0
        if n=='piano':ct=0
        if n in('ctrem','vtrem'):ct=np.clip(ct,-15,15)
        f0=440*2**((true-69)/12);X=np.fft.rfft(x,axis=0);f=np.fft.rfftfreq(len(x),1/SR);k_=.8 if n in('harp','vibes','glock','chime','cpizz') else .55;hp=1/(1+(f0*k_/np.maximum(f,1))**8);x=np.fft.irfft(X*hp[:,None],len(x),axis=0).astype(np.float32)
        if n in SUS:
            w=int(.5*SR);k=np.hanning(w);k/=k.sum()
            from scipy.signal import fftconvolve
            e=np.sqrt(np.maximum(1e-12,fftconvolve((x**2).mean(1),k,'same')));top=np.median(np.sort(e)[-len(e)//2:]);good=np.where(e>top*.18)[0];end=good[-1];x=x[:end];e=e[:end]
            gain=np.clip(top/np.maximum(e,top*.15),.4,3.);i=int(.35*SR);gain[:i]=gain[i]; x=x*gain[:,None].astype(np.float32);x*=.1/np.sqrt((x**2).mean())
        lv.setdefault(r,[]).append(np.sqrt((x[:SR]**2).mean()))
        x=x.astype(np.float32)
        if true in D.get(r,{}):continue
        D.setdefault(r,{})[true]=(x,ct)
    if n not in SUS:
        for r in D:
            ref=np.median(lv[r])
            for m in D[r]:
                x,ct=D[r][m];l=np.sqrt((x[:SR]**2).mean());g=.1/ref*(ref/l)**.55;D[r][m]=(x*np.float32(g),ct)
    pickle.dump(D,open(f'r_{n}.pkl','wb'),4);return n,{r:sorted(D[r]) for r in D}
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex:
        for q in ex.map(go,['piano','cello','viola','violins','bass','vtrem','ctrem','cpizz','solo','horn','clar','flute','oboe','bassoon','harp','vibes','vbow','glass','glock','chime']):print(q)
