# python3 hull.py folder [folder to compare with]: what the recordings of hull.js contain. Loudness as LUFS (BS.1770, no gate), five bands in dB, left against right,
# how uneven the loudness is (difference between the loud and the quiet tenth of all 50 ms pieces), and how much sharper than its surroundings the sharpest moment is.
import sys,glob,os,numpy as np
from scipy.io import wavfile
from scipy.signal import lfilter,welch,butter,sosfilt
def k(x):
    x=lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],x,axis=0);return lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],x,axis=0)
B=[(30,120),(120,400),(400,1200),(1200,4000),(4000,12000)]
def look(f):
    r,x=wavfile.read(f);x=x[r//2:]/32768;l=-.691+10*np.log10((k(x)**2).mean(0).sum()+1e-12);w,p=welch(x,r,nperseg=8192,axis=0);p=p.sum(1);b=[10*np.log10(p[(w>=a)&(w<c)].sum()*(w[1])+1e-12)for a,c in B]
    e=np.sqrt((x**2).mean(1)[:len(x)//2400*2400].reshape(-1,2400).mean(1))+1e-6;d=20*np.log10(e);lr=10*np.log10((x[:,0]**2).mean()/(x[:,1]**2).mean()+1e-12)
    return l,b,lr,np.percentile(d,90)-np.percentile(d,10),d.max()-np.median(d),20*np.log10(abs(x).max()+1e-9)
A,O=sys.argv[1],sys.argv[2]if len(sys.argv)>2 else None
print('scene        LUFS   30-120  -400   -1.2k   -4k   -12k    L-R  uneven  peak over  top')
for f in sorted(glob.glob(A+'/*.wav')):
    n=os.path.basename(f)[:-4]
    for t,g in(('',f),('  was',O and O+'/'+n+'.wav')):
        if g and os.path.exists(g):l,b,lr,s,m,pk=look(g);print((n if not t else t).ljust(11),f'{l:6.1f} ','  '.join(f'{v:6.1f}'for v in b),f'{lr:6.1f} {s:6.1f} {m:7.1f} {pk:7.1f}')
