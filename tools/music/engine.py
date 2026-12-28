# A small recording studio in numbers: players, seating, hall, pads. Used by the twelve scores.
import numpy as np,pickle,re,os,zlib
from scipy.signal import fftconvolve,resample
import scipy.fft as sf
from scipy.fft import next_fast_len
from itertools import product
SR=48000;HERE=os.path.dirname(os.path.abspath(__file__))
PC={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def P(s):
    m=re.match(r'([A-G])([#b]*)(-?\d)$',s);return PC[m[1]]+m[2].count('#')-m[2].count('b')+12*(int(m[3])+1)
OCT={'piano':0,'harp':0,'solo':0}
_b={}
def bank(n):
    if n not in _b:_b[n]=pickle.load(open(f'{HERE}/r_{n}.pkl','rb'))
    return _b[n]
SUS={'cello','viola','violins','bass','vtrem','ctrem','solo','horn','clar','flute','oboe','bassoon','vbow','glass'}
def ratio(x,r): # play a recording r times as fast, exact band limit
    n=len(x);m=max(8,int(round(n/r)));N=next_fast_len(n+2048);M=int(round(N/r));y=resample(np.pad(x,((0,N-n),(0,0))),M,axis=0)
    return y[:m].astype(np.float32)
_c={}
def rec(ins,midi,vel):
    B=bank(ins);L=sorted(B);k=L[min(len(L)-1,int(vel*len(L)))] if ins!='piano' else L[int(np.clip(round(vel*4-.4),0,len(L)-1))]
    D=B[k];mi=min(D,key=lambda q:(abs(q-midi)+(.4 if q>midi else 0)));key=(ins,k,mi,midi)
    if key not in _c:
        x,ct=D[mi];_c[key]=ratio(x,2**((midi-mi-ct/100)/12))
        if len(_c)>110:_c.pop(next(iter(_c)))
    return _c[key]
def hold(x,n,skip): # a sustained recording as long as needed: its steady middle is crossfaded onto itself
    a=int(skip*SR);x=x[a:]
    if len(x)>=n:return x[:n].copy()
    f=int(.9*SR);e=len(x)-int(.35*SR);s=min(int(1.1*SR),e//4)
    if e-s<2.2*f:f=(e-s)//3
    w=np.sin(np.linspace(0,np.pi/2,f))[:,None]
    out=x[:e].copy()
    while len(out)<n:
        y=x[s:e];o=out[-f:]*w[::-1]+y[:f]*w;out=np.concatenate([out[:-f],o,y[f:]])
    return out[:n].copy()
def curve(pts,n,sr=SR): # list of (second, dB) -> amplitude per sample
    t=np.arange(n)/sr;p=np.array(pts,float);return 10**(np.interp(t,p[:,0],p[:,1])/20)
class Room:
    def __init__(s,sec):s.n=int(sec*SR);s.st={}
    def bus(s,name):
        if name not in s.st:s.st[name]=np.zeros((s.n,2),np.float32)
        return s.st[name]
    def add(s,name,x,t,g=1.,pan=0.):
        b=s.bus(name);i=int(t*SR)
        if i<0:x=x[-i:];i=0
        x=x[:max(0,s.n-i)]
        if not len(x):return
        a=(pan+1)*np.pi/4;b[i:i+len(x)]+=x*np.array([np.cos(a),np.sin(a)],np.float32)*np.float32(g*1.414)
    def note(s,name,ins,midi,t,d,vel=.5,att=None,rel=None,skip=0.,pan=0.,swell=0.):
        x=rec(ins,midi,vel);
        if ins in SUS:
            att=.12 if att is None else att;rel=.35 if rel is None else rel;n=int((d+rel)*SR);x=hold(x,n,skip)
            e=np.ones(len(x),np.float32);a=min(int(att*SR),len(x)//2);e[:a]=np.sin(np.linspace(0,np.pi/2,a))**2;r=min(int(rel*SR),len(x)//2);e[-r:]*=np.cos(np.linspace(0,np.pi/2,r))**2
            if swell:e*=1-swell*.5*(1+np.cos(2*np.pi*np.linspace(0,1,len(x))))
            g=.25+.75*vel
        else:
            rel=.5 if rel is None else rel;n=min(len(x),int((d+rel)*SR));x=x[:n].copy();e=np.ones(n,np.float32);r=min(int(rel*SR),n);e[-r:]=np.cos(np.linspace(0,np.pi/2,r))**2
            if att:a=min(int(att*SR),n//2);e[:a]*=np.linspace(0,1,a)
            g=.06+1.35*vel**1.5
        s.add(name,x*e[:,None],t,g,pan)
# pads: a spectrum of soft, slightly spread partials, turned into sound with random phases (nothing repeats audibly for 11 s)
_p={}
PADS={'warm':lambda h,f:h**-1.7*np.exp(-f/1500),'air':lambda h,f:h**-1.1*np.exp(-((f-900)/900)**2)*.5+h**-2.4,'glow':lambda h,f:(h in(1,2,3,5))*h**-1.3*np.exp(-f/2600),'dark':lambda h,f:h**-1.5*np.exp(-f/420),'sub':lambda h,f:(h<3)*h**-3.}
def pad(kind,midi,seed=0):
    k=(kind,midi,seed)
    if k not in _p:
        N=1<<19;f0=440*2**((midi-69)/12);r=np.random.default_rng(zlib.crc32(repr(k).encode()));out=[]
        A=np.zeros(N//2+1)
        for h in range(1,40):
            f=f0*h
            if f>9000:break
            a=float(PADS[kind](h,f))
            if a<1e-4:continue
            bw=f0*h**.9*(2**((9 if kind!='sub' else 1.5)/1200)-1)+.12;c=f*N/SR;w=max(1.,bw*N/SR);i=np.arange(max(1,int(c-5*w)),int(c+5*w)+2);A[i]+=a*np.exp(-((i-c)/w)**2)/np.sqrt(w)
        for c in range(2):out.append(np.fft.irfft(A*np.exp(2j*np.pi*r.random(N//2+1))))
        x=np.array(out,np.float32).T;_p[k]=x/np.sqrt((x**2).mean())*.1
        if len(_p)>45:_p.pop(next(iter(_p)))
    return _p[k]
def padnote(s,name,kind,midi,t,d,g=1.,att=2.5,rel=3.5,seed=0,pan=0.):
    x=pad(kind,midi,seed);n=int((d+rel)*SR);o=zlib.crc32(f'{t}{midi}'.encode())%len(x);y=np.take(x,np.arange(o,o+n),axis=0,mode='wrap')
    e=np.ones(n,np.float32);a=min(int(att*SR),n//2);r=min(int(rel*SR),n//2);e[:a]=np.sin(np.linspace(0,np.pi/2,a))**2;e[-r:]*=np.cos(np.linspace(0,np.pi/2,r))**2
    s.add(name,y*e[:,None],t,g,pan)
Room.pad=padnote
def shape(x,pts): # tone: list of (Hz, dB), smooth in between, no phase shift
    N=next_fast_len(len(x)+SR//4,real=True);f=np.fft.rfftfreq(N,1/SR);p=np.array(pts,float);g=10**(np.interp(np.log2(np.maximum(f,8)),np.log2(p[:,0]),p[:,1])/20)
    g=g.astype(np.float32)
    return np.stack([sf.irfft(sf.rfft(x[:,c],N)*g,N)[:len(x)] for c in range(x.shape[1])],1).astype(np.float32)
def hall(rt,pre,seed,bright=1.): # echo of a room: dense, high notes die sooner
    r=np.random.default_rng(seed);n=int(SR*rt*1.25);t=np.arange(n)/SR;out=np.zeros((n,2),np.float32)
    ed=[60,180,400,900,1800,3600,7000,14000];rr=[1.0,1.08,1.05,.95,.78,.55*bright,.34*bright,.2*bright];lv=[.45,.85,1,1,.85,.6,.35,.15]
    for c in range(2):
        W=np.fft.rfft(r.standard_normal(n));f=np.fft.rfftfreq(n,1/SR);y=np.zeros(n)
        for k,fc in enumerate(ed):
            b=np.exp(-(np.log2(np.maximum(f,5)/fc)/.62)**2);y+=lv[k]*np.fft.irfft(W*b,n)*10**(-3*t/(rt*rr[k]))
        y*=1-np.exp(-t/.035);out[:,c]=y
    out/=np.sqrt((out**2).sum(0).mean());return np.pad(out,((int(pre*SR),0),(0,0)))
def wet(x,h):return np.stack([fftconvolve(x[:,c],h[:,c].astype(np.float32))[:len(x)] for c in(0,1)],1).astype(np.float32)
# chords by name -> tones above the root, the most telling ones first
Q={'':[0,4,7],'m':[0,3,7],'maj7':[0,4,11,7],'maj9':[0,4,14,11,7],'add9':[0,4,14,7],'6':[0,4,9,7],'69':[0,4,9,14,7],'m7':[0,3,10,7],'m9':[0,3,14,10,7],'madd9':[0,3,14,7],'m6':[0,3,9,7],'m11':[0,3,17,10,7,14],'sus2':[0,2,7],'sus4':[0,5,7],'7sus':[0,5,10,7],'9sus':[0,5,14,10,7],'7':[0,4,10,7],'9':[0,4,14,10,7],'5':[0,7],'maj7#11':[0,4,18,11,7],'add#11':[0,4,18,7],'dim7':[0,3,6,9],'m7b5':[0,3,6,10],'m9b6':[0,3,8,14,7],'maj13':[0,4,21,14,11]}
# soft pads carry only tones that leave room: no tone half a step beside one that the strings or the piano may hold
CORE={'maj7':[4,7,14],'maj9':[4,7,14],'maj13':[4,7,14],'maj7#11':[4,14],'add#11':[4,14],'m9':[0,7,10],'m11':[0,7,10],'madd9':[0,7],'m7b5':[0,3,10],'9':[0,10,14],'7':[0,4,7],'maj7x':[4,7]}
def core(sym):
    s=sym.split('/')[0];m=re.match(r'([A-G][#b]?)(.*)$',s);r=P(m[1]+'4')%12;return [(r+q)%12 for q in CORE.get(m[2],Q[m[2]])]
def chord(sym):
    b=None
    if '/' in sym:sym,b=sym.split('/')
    m=re.match(r'([A-G][#b]?)(.*)$',sym);r=P(m[1]+'4')%12;t=[(r+q)%12 for q in Q[m[2]]];return t,(P(b+'4')%12 if b else r)
def open_(sym): # in a chord with a major seventh the root stays in the bass
    t,b=chord(sym);return t[1:] if (t[0]+11)%12 in t else t
def voices(prev,sym,rng,soft=False): # each part moves as little as it can; all telling tones are there; no crossing
    t=core(sym) if soft else open_(sym);need=set(t[0 if soft or len(t)<4 else (0 if chord(sym)[0][0] not in t else 1):4]);C=[[m for m in range(a,b+1) if m%12 in t] or [m for m in range(a-3,b+4) if m%12 in t] for a,b in rng];best=None
    for v in product(*C):
        if any(v[i+1]-v[i] in (1,) or v[i+1]<v[i] for i in range(len(v)-1)):continue
        pcs=[m%12 for m in v];c=6*len(need-set(pcs))+sum(1.5 if v[i+1]==v[i] else .8*(v[i+1]-v[i]==2 and i==0) for i in range(len(v)-1))+1.6*(len(pcs)-len(set(pcs)))+.12*sum(max(0,v[i+1]-v[i]-9) for i in range(len(v)-1))
        if prev:
            c+=sum(abs(a-b)*(.22 if abs(a-b)<3 else .4) for a,b in zip(v,prev))
            for i in range(len(v)):
                for j in range(i):
                    q=(v[i]-v[j])%12
                    if q in(0,7) and (prev[i]-prev[j])%12==q and v[i]!=prev[i]:c+=1.2
        else:c+=.1*sum(abs(m-(a+b)/2) for m,(a,b) in zip(v,rng))
        if best is None or c<best[0]:best=(c,v)
    return best[1]
