import os,numpy as np,sys,subprocess,re
# ana.py prefix scene[@a-b] ... : loudness (LUFS) of the mix and of each group, plus tone balance. STEMS=0 hides the groups.
TMP='/tmp/_a%d.pcm'%os.getpid();pre=sys.argv[1];B=[(20,60),(60,125),(125,250),(250,500),(500,1000),(1000,2000),(2000,4000),(4000,8000),(8000,16000)]
CAT=['engine','ocean','wind','weather','hull','other']
def bands(x):
    n=8192;w=np.hanning(n);S=np.mean([np.abs(np.fft.rfft(x[i:i+n]*w))**2 for i in range(0,len(x)-n,n//2)],0)/(n*n*.375)*2;f=np.fft.rfftfreq(n,1/44100)
    return [10*np.log10(S[(f>=a)&(f<b)].sum()+1e-12) for a,b in B]
def lufs(d):
    open(TMP,'wb').write((d*32767).astype('<i2').tobytes())
    e=subprocess.run('ffmpeg -hide_banner -f s16le -ar 44100 -ac 2 -i '+TMP+' -af ebur128 -f null -',shell=True,capture_output=True,text=True,stdin=subprocess.DEVNULL).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1])
print('scene'.ljust(16),'LUFS  peak  L-R |',' '.join(f'{b[0]:>5}' for b in B),'| '+' '.join(c[:7].rjust(7) for c in CAT))
for a in sys.argv[2:]:
    name,*seg=a.split('#')[0].split('@');d=np.fromfile(f'{pre}-{name}.pcm','<i2').reshape(-1,14)/32768
    p,q=map(float,seg[0].split('-')) if seg else (1.5,len(d)/44100)
    k=a.split('#')[1] if '#' in a else None
    d=d[int(p*44100):int(q*44100)];
    if k: i=CAT.index(k);d[:,:2]=d[:,2+2*i:4+2*i]
    r=lambda x:10*np.log10(np.mean(x*x)+1e-12)
    st=' '.join(f'{lufs(d[:,2+2*i:4+2*i]):7.1f}' for i in range(6)) if os.environ.get('STEMS')!='0' else ''
    print(a.ljust(16),f'{lufs(d[:,:2]):5.1f}',f'{20*np.log10(np.abs(d[:,:2]).max()+1e-9):6.1f} {r(d[:,0])-r(d[:,1]):5.1f} |',' '.join(f'{v:5.0f}' for v in bands(d[:,:2].mean(1))),'|',st)
os.path.exists(TMP) and os.remove(TMP)
