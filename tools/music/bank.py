# Reads the recorded instruments, measures the true pitch of each recording and stores them ready for use.
import subprocess,glob,re,os,sys,numpy as np,pickle
from concurrent.futures import ProcessPoolExecutor
SR=48000
V='/home/user/sgossner/vsco-2-ce/';C='/home/user/sgossner/vcsl/';S='/home/user/sfzinstruments/salamandergrandpiano/Samples/'
N={'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
I={ # name: (pattern, layer regex -> rank)
'piano':(S+'[A-G]*v[3579].flac',r'v(\d+)\.'),
'cello':(V+'Strings/Cello Section/susvib/*.wav',r'_v(\d)'),'viola':(V+'Strings/Viola Section/susvib/*.wav',r'_v(\d)'),
'violins':(V+'Strings/Violin Section/susVib/*.wav',r'_v(\d)'),'bass':(V+'Strings/Solo Contrabass/SusVib/*.wav',r'_v(\d)'),
'vtrem':(V+'Strings/Violin Section/Trem/*.wav',r'_v(\d)'),'ctrem':(V+'Strings/Cello Section/trem/*.wav',r'_v(\d)'),'cpizz':(V+'Strings/Cello Section/pizzT/*.wav',r'_v(\d)'),
'solo':(V+'Strings/Solo Violin/Arco Vib/*.wav',r'_([pf])\.'),
'horn':(V+'Brass/F Horn/sus/*.wav',r'_v(\d)'),'clar':(V+'Woodwinds/Clarinet/susLong/*.wav',r'_v(\d)'),'flute':(V+'Woodwinds/Flute/susvib/*.wav',r'_v(\d)'),'oboe':(V+'Woodwinds/Oboe/Vib/*.wav',r'_v(\d)'),'bassoon':(V+'Woodwinds/Bassoon/vib/*.wav',r'_v(\d)'),
'harp':(C+'Chordophones/Composite Chordophones/Concert Harp/*.wav',r'_(p|mp|mf|f)\d'),
'vibes':(C+'Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/*.wav',r'_v(\d)'),'vbow':(C+'Idiophones/Struck Idiophones/Vibraphone/Bowed/*.wav',r'(x)?'),
'glass':(C+'Idiophones/Friction Idiophones/Wine Glasses/Sustains/*/*[mM]ain.wav',r'(x)?'),'glock':(C+'Idiophones/Struck Idiophones/Glockenspiel/glock_soft*.wav',r'(x)?'),'chime':(C+'Idiophones/Struck Idiophones/Hand Chimes/*.wav',r'(x)?')}
RK={'p':1,'mp':2,'mf':3,'f':4,None:1,'':1}
def load(p):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-ar',str(SR),'-ac','2','-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(r,np.float32).reshape(-1,2).copy()
def f0(x,pc):
    m=x.mean(1);e=np.convolve(m**2,np.ones(2400)/2400,'same');pk=e.argmax()
    a=int(min(max(pk+2400,SR*.25),max(0,len(m)-SR)));w=m[a:a+SR*2]
    if len(w)<SR//2:w=m[-SR:]
    n=1<<20;X=np.abs(np.fft.rfft(w*np.hanning(len(w)),n));fr=lambda f:f*n/SR
    best=None
    for o in range(0,9):
        f=440*2**((pc+12*(o+1)-69)/12)
        if f<25 or f>5000:continue
        sc=0;tot=0;num=0
        for h in range(1,9):
            if f*h>9000:break
            c=np.arange(int(fr(f*h*2**(-60/1200))),int(fr(f*h*2**(60/1200)))+1);s=X[c];k=s.argmax();amp=s[k]
            sc+=amp*(.8**(h-1));
            if h<=4:
                num+=amp**2*1200*np.log2(c[k]/fr(f*h)) ;tot+=amp**2
        # punish if only even harmonics are filled (octave too low)
        odd=sum(X[int(fr(f*h*.985)):int(fr(f*h*1.015))+1].max() for h in(1,3,5) if f*h<9000);ev=sum(X[int(fr(f*h*.985)):int(fr(f*h*1.015))+1].max() for h in(2,4,6) if f*h<9000)
        if odd<.12*ev:sc*=.2
        if best is None or sc>best[0]*1.02:best=(sc,pc+12*(o+1),num/(tot+1e-12))
    return best[1],best[2]
def one(a):
    ins,p,rx=a;b=os.path.basename(p);m=re.search(r'(?:^|_)([A-G]#?)(-?\d)',b)
    if not m:return None
    q=re.search(rx,b);g=q.group(1) if q and q.groups() else None;r=int(g) if g and g.isdigit() else RK.get(g,1)
    x=load(p)
    if len(x)<SR//4:return None
    e=np.abs(x).max(1);th=e.max()*.012;s=max(0,int(np.argmax(e>th))-120);x=x[s:]
    en=np.where(np.abs(x).max(1)>e.max()*.002)[0][-1];x=x[:en+1]
    midi,ct=f0(x,N[m.group(1)])
    return ins,r,int(m.group(2)),midi,ct,x
if __name__=='__main__':
    J=[(i,p,rx) for i,(g,rx) in I.items() for p in sorted(glob.glob(g))]
    B={}
    with ProcessPoolExecutor(4) as ex:
        for q in ex.map(one,J,chunksize=8):
            if q:B.setdefault(q[0],[]).append(q[1:])
    for k,v in B.items():
        v.sort(key=lambda q:(q[2],q[0]));print(k,len(v),' '.join(f"{q[2]}.{q[0]}({q[2]//12-1-q[1]:+d}){q[3]:+.0f}" for q in v))
        d={}
        for r,o,mi,ct,x in v:d.setdefault(r,{}).setdefault(mi,(x,ct))
        pickle.dump(d,open(f'b_{k}.pkl','wb'),4)
