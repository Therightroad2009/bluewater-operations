# Notation for the scores: sections of chords by bar, lines of notes, layers with their own loudness curves. Renders to sound and writes MIDI.
import numpy as np,re,struct,zlib,json,subprocess,sys
from engine import *
from engine import _b,_c,_p
# seat (left-right), loudness dB, share sent to the short hall and to the long one, tone
SEAT={'piano':(0,-1,.16,.20,[(30,-6),(80,-1.5),(200,0),(2500,-1),(5000,-5),(12000,-12)]),
'str':(0,-6,.30,.22,[(30,-10),(90,-2),(250,-1),(1500,0),(3000,-3),(6000,-8),(12000,-16)]),
'low':(.12,-7,.22,.10,[(30,-8),(45,-2),(120,0),(500,-2),(2000,-8),(8000,-20)]),
'trem':(-.1,-7,.35,.3,[(80,-6),(300,0),(2000,-3),(5000,-9),(12000,-18)]),
'solo':(-.18,.5,.32,.26,[(150,-3),(400,0),(2200,-3),(3500,-6),(7000,-12),(12000,-20)]),
'vc':(.28,-1.5,.30,.22,[(50,-4),(150,0),(1500,-1),(4000,-8),(12000,-18)]),
'horn':(-.22,-2,.40,.34,[(60,-4),(200,0),(1200,-2),(3500,-9),(12000,-20)]),
'wood':(.12,-3,.36,.30,[(150,-3),(500,0),(3000,-3),(6000,-9),(12000,-18)]),
'harp':(-.35,0,.24,.24,[(60,-4),(200,0),(4000,-2),(9000,-8),(14000,-14)]),
'bell':(.25,-3,.30,.42,[(200,-4),(500,0),(3000,-3),(6000,-9),(12000,-18)]),
'pizz':(.22,-1.5,.26,.16,[(40,-4),(100,0),(1200,-3),(5000,-12)]),
'pad':(0,-13,.06,.32,[(30,-9),(80,-3),(200,0),(4000,-4),(9000,-12)]),
'pad2':(0,-15,.04,.45,[(80,-8),(250,0),(4000,-3),(10000,-10)]),
'sub':(0,-17,0,.05,[(25,-12),(40,-1),(60,0),(200,-6)]),
'fx':(0,-9,.2,.4,[(30,-9),(60,0),(1500,-3),(5000,-9),(12000,-15)])}
PRG={'piano':0,'str':48,'low':43,'trem':44,'solo':40,'vc':42,'horn':60,'wood':73,'harp':46,'bell':11,'pizz':45,'pad':89,'pad2':91,'sub':38,'fx':47}
class Piece:
    def __init__(p,name,title,bpm,beats,key,hall1=2.6,hall2=6.5,rit=.72):
        p.name=name;p.title=title;p.bpm=bpm;p.bb=beats;p.key=key;p.ch=[];p.bars=0;p.auto={};p.ev=[];p.todo=[];p.r=np.random.default_rng(zlib.crc32(name.encode()));p.h=(hall1,hall2);p.rit=rit;p.sections=[];p.sett={}
    def sec(p,name,txt):
        a=p.bars
        for bar in [q.split() for q in txt.split('|')]:
            if bar==['%']:p.ch.append((p.bars*p.bb,p.bb,p.ch[-1][2]))
            else:
                w=[(c.split(':')+[None])[:2] for c in bar];free=[1 for _,d in w if not d];used=sum(float(d) for _,d in w if d);t=p.bars*p.bb
                for c,d in w:d=float(d) if d else (p.bb-used)/len(free);p.ch.append((t,d,c));t+=d
                assert abs(t-(p.bars+1)*p.bb)<1e-6,(name,bar)
            p.bars+=1
        p.sections.append((name,a,p.bars));return a,p.bars
    def dyn(p,bus,*pts):p.auto.setdefault(bus,[]).extend(pts)
    def set(p,bus,**k):p.sett[bus]=k
    def span(p,s):
        out=[]
        for t,d,c in p.ch:
            if s[0]*p.bb<=t<s[1]*p.bb:
                if out and out[-1][2]==c:out[-1][1]+=d
                else:out.append([t,d,c])
        return out
    def at(p,b):
        for t,d,c in p.ch:
            if t<=b<t+d:return c
        return p.ch[-1][2]
    def n(p,bus,ins,m,b,d,vel,**k):p.ev.append((bus,ins,int(m),float(b),float(d),float(np.clip(vel,.03,1)),k))
    # --- layers
    def strings(p,s,vel=.4,rng=((50,62),(57,69),(62,76),(67,81)),parts=('cello','viola','violins','violins'),att=.7,bus='str',prev=None,skip_top=False):
        rows=[[] for _ in rng];v=prev
        for t,d,c in p.span(s):
            v=voices(v,c,rng)
            for i,m in enumerate(v):
                if rows[i] and rows[i][-1][0]==m and rows[i][-1][2]<p.bb*3:rows[i][-1][2]+=d
                else:rows[i].append([m,t,d])
        seat=(.3,.08,-.12,-.38)
        for i,row in enumerate(rows):
            if skip_top and i==len(rows)-1:continue
            for m,t,d in row:p.n(bus,parts[i],m,t,d,vel+p.r.normal(0,.03),att=att,rel=.9,pan=seat[i],swell=.18,late=p.r.uniform(-.02,.05),skip=.05)
        return v
    def low(p,s,vel=.4,oct=True,rng=(36,47),bus='low',bass=True):
        for t,d,c in p.span(s):
            b=chord(c)[1];m=next(q for q in range(rng[0],rng[0]+12) if q%12==b)
            p.n(bus,'cello',m,t,d,vel,att=.5,rel=.8,swell=.12)
            if bass and m-12>=28:p.n(bus,'bass',m-12 if oct else m,t,d,vel*.9,att=.5,rel=.8)
    def pads(p,s,kind='warm',rng=((48,59),(55,67),(62,74),(69,81)),g=1.,bus='pad',att=2.6,rel=3.6,top=True):
        v=None
        for t,d,c in p.span(s):
            v=voices(v,c,rng,True)
            for i,m in enumerate(v if top else v[:-1]):p.n(bus,'~'+kind,m,t,d,g*(1-.12*i),att=att,rel=rel,pan=(-.25,.25,-.45,.45)[i%4])
    def sub(p,s,g=1.,rng=(29,40)):
        for t,d,c in p.span(s):
            b=chord(c)[1];m=next(q for q in range(rng[0],rng[0]+12) if q%12==b);p.n('sub','~sub',m,t,d,g,att=1.2,rel=1.6)
    def ladder(p,c,lo=36):
        t,b=chord(c);m=next(q for q in range(lo,lo+12) if q%12==b);L=[m]
        fifth=[q for q in range(m+7,m+13) if q%12 in t];L+=fifth[:1]
        u=open_(c);r=t[0];small=(r+3)%12 in t and (r+2)%12 in t
        for q in range(max(L[-1]+3,50),92):
            if q%12 not in u or q-L[-1]<2 or (small and q%12==((r+2)%12 if q<67 else (r+3)%12)):continue
            L.append(q)
        return L
    def arp(p,s,pats,div=.5,vel=.35,lo=36,bus='piano',ins='piano',ring=1.,every=1,thin=0.,accent=.08):
        # pats: patterns of ladder steps for one bar, used in turn; '.' is a rest; '+' joins notes struck together
        for k,bar in enumerate(range(s[0],s[1],every)):
            pat=pats[k%len(pats)].split()
            for i,q in enumerate(pat):
                if q=='.' or (i and p.r.random()<thin):continue
                b=bar*p.bb+i*div
                if b>=s[1]*p.bb:break
                L=p.ladder(p.at(b),lo);e=[x for x in p.ch if x[0]<=b<x[0]+x[1]][0];left=e[0]+e[1]-b
                nx=p.span(s);h=next((t+d-b for t,d,c in nx if t<=b<t+d),left)
                for z,j in enumerate(q.split('+')):
                    m=L[min(int(j),len(L)-1)];v=vel+(accent if i==0 else 0)+p.r.normal(0,.035)-.004*max(0,m-72)
                    p.n(bus,ins,m,b,max(.6,min(min(h,p.bb*1.5)*ring,h+.7)),v,late=p.r.normal(.004,.011)+z*.018,rel=.55)
    def line(p,ins,bar,txt,vel=.5,bus=None,oct=0,legato=True,ring=0.,pan=0.,beat=0.,**k):
        bus=bus or {'piano':'piano','solo':'solo','cello':'vc','viola':'vc','horn':'horn','flute':'wood','oboe':'wood','clar':'wood','bassoon':'wood','harp':'harp','vibes':'bell','vbow':'bell','glass':'bell','glock':'bell','chime':'bell','violins':'str','cpizz':'pizz','bass':'low'}[ins]
        t=bar*p.bb+beat;d=1.;N=[]
        for w in txt.replace('|',' | ').split():
            if w=='|':
                assert abs((t-beat)/p.bb-round((t-beat)/p.bb))<1e-6,(p.name,ins,bar,txt,'bar line at',t/p.bb);continue
            q=w.split(':');d=float(q[1]) if len(q)>1 else d
            if q[0]!='r':N.append([[P(x)+12*oct for x in q[0].split('+')],t,d])
            t+=d
        assert abs((t-beat)/p.bb-round((t-beat)/p.bb))<1e-6,(p.name,ins,bar,'length',t/p.bb)
        if not N:return
        mean=np.mean([max(q[0]) for q in N]);sus=ins in SUS
        for i,(ms,b,d) in enumerate(N):
            con=sus and legato and i and abs(N[i-1][1]+N[i-1][2]-b)<1e-6
            v=vel+.012*(max(ms)-mean)+p.r.normal(0,.02)+(.03 if d>=2 else 0)
            for z,m in enumerate(ms):
                if sus:p.n(bus,ins,m,b,d,v,att=.16 if con else .3,rel=.32 if d<3 else .8,skip=.16 if con else 0,swell=.22 if d>=2 else .08,pan=pan,late=-.07 if con else -.03,mel=1,**k)
                else:p.n(bus,ins,m,b,max(d*1.1,ring),v-(.04 if z<len(ms)-1 else 0),late=p.r.normal(0,.01)+z*.02,rel=.6,pan=pan,mel=1,**k)
    def roll(p,bar,beats,m,vel=.3,name=2):p.todo.append(('timp',bar*p.bb,beats,m,vel))
    def cym(p,bar,g=.2):p.todo.append(('cym',bar*p.bb,0,0,g)) # swell that ends on this bar
    # --- time
    def clock(p,tail):
        N=p.bars*p.bb;g=np.arange(0,N*8+1)/8;ph=p.r.random(3)*6.28;x=g/p.bb
        v=p.bpm*(1+.012*np.sin(x*2*np.pi/4+ph[0])+.010*np.sin(x*2*np.pi/9.3+ph[1]))
        k=np.clip((g-(N-2.5*p.bb))/(2.5*p.bb),0,1);v*=1-(1-p.rit)*k**1.5
        T=np.concatenate([[0],np.cumsum(60/((v[1:]+v[:-1])/2)/8)])+.35;last=60/v[-1]
        return lambda b:float(np.interp(b,g,T)) if b<=N else float(T[-1]+(b-N)*last)
    def render(p,out,tail=9.,lufs=-20.):
        T=p.clock(tail);end=T(p.bars*p.bb)+tail;R=Room(end)
        for bus,ins,m,b,d,v,k in p.ev:
            k=dict(k);late=k.pop('late',0);k.pop('mel',0);t=T(b)+late;L=T(b+d)+late-t;pn=np.clip(SEAT[bus][0]*(1 if bus!='str' else 0)+k.pop('pan',0),-.9,.9)
            if ins[0]=='~':R.pad(bus,ins[1:],m,t,L,g=v,pan=pn,att=k['att'],rel=k['rel'])
            else:R.note(bus,ins,m,t,L,v,pan=pn,**k)
        if p.todo:
            import bank
            for kind,b,d,m,g in p.todo:
                if kind=='timp':
                    x=bank.load(bank.V+f'Percussion/Timpani/Rolls/Timpani3_Roll_v3_rr1_Sum.wav')
                    if not hasattr(p,'_tf'):
                        X=np.abs(np.fft.rfft(x[SR:SR*9].mean(1)));f=np.fft.rfftfreq(SR*8,1/SR);w=(f>50)&(f<250);p._tf=69+12*np.log2(f[w][X[w].argmax()]/440)
                    y=ratio(x,2**((m-p._tf)/12));n=int((T(b+d)-T(b)+1.6)*SR);y=y[:n]/np.sqrt((y[:n]**2).mean())*.1;e=np.linspace(0,1,len(y));y=y*(np.sin(np.pi*np.minimum(1,e*1.02))**1.5)[:,None].astype(np.float32);R.add('fx',y,T(b),g,.1)
                else:
                    x=bank.load(bank.V+'VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_softmall_roll5_long_p.wav');x=x/np.sqrt((x**2).mean())*.1;pk=int(np.convolve((x**2).mean(1),np.ones(9600),'same').argmax());R.add('fx',x*np.minimum(1,np.arange(len(x))/SR/2.5)[:,None].astype(np.float32),T(b)-pk/SR,g,-.1)
        dry=np.zeros((R.n,2),np.float32);s1=dry.copy();s2=dry.copy();stat={}
        _c.clear();_p.clear();_b.clear()
        for bus in list(R.st):
            x=R.st.pop(bus)
            _,lv,a,b,eq=SEAT[bus];q=p.sett.get(bus,{});lv+=q.get('db',0);a*=q.get('hall',1);b*=q.get('sea',1);x=shape(x,eq)
            pts=sorted(p.auto.get(bus,[(0,0)]));x*=(curve([(T(k*p.bb),v) for k,v in pts],R.n)*10**(lv/20))[:,None].astype(np.float32)
            w=(x[:len(x)//SR*SR]**2).reshape(-1,SR*2).mean(1);stat[bus]=float(np.sqrt(w[w>w.max()*.02].mean()));dry+=x;s1+=x*np.float32(a);s2+=x*np.float32(b)
        lows=[(40,-14),(120,-4),(300,0),(5000,-3),(12000,-12)]
        y=dry+wet(shape(s1,lows),hall(p.h[0],.022,5))*1.0+wet(shape(s2,lows),hall(p.h[1],.045,9,.8))*1.0
        y=shape(y,[(18,-40),(32,-6),(50,-1.5),(90,0),(2500,0),(6000,-2),(12000,-5),(18000,-14)])
        mid=y.mean(1,keepdims=True);y=mid+(y-mid)*np.float32(.74)
        n=len(y);e=np.ones(n,np.float32);f=int(6*SR);e[-f:]=np.cos(np.linspace(0,np.pi/2,f))**2;y*=e[:,None]
        def I(z):
            r=subprocess.run(['ffmpeg','-hide_banner','-nostats','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','ebur128=peak=true','-f','null','-'],input=z.astype(np.float32).tobytes(),capture_output=True).stderr.decode();return [float(re.findall(k+r'\s+(-?[\d.]+)',r)[-1]) for k in('I:','LRA:','Peak:')]
        a=I(y);gain_=10**((lufs-a[0])/20);y*=gain_;pk=np.abs(y).max();lim=.79
        if pk>lim: # only the very highest tops are rounded, by a slow gain dip, no saturation
            from scipy.ndimage import minimum_filter1d,uniform_filter1d
            g=np.minimum(1,lim/np.maximum(np.abs(y).max(1),1e-6));g=uniform_filter1d(minimum_filter1d(g,9601),4801);y*=g[:,None].astype(np.float32)
        a=I(y);raw=(np.clip(y,-1,1)*8388607).astype(np.int32)
        subprocess.run(['ffmpeg','-y','-v','error','-f','s32le','-ar',str(SR),'-ac','2','-i','-','-c:a','flac','-sample_fmt','s32','-bits_per_raw_sample','24','-metadata',f'title={p.title}','-metadata','album=Sea of Seven Colors','-metadata','genre=Ambient',out],input=(raw*256).tobytes(),check=True)
        p.info={'name':p.name,'title':p.title,'seconds':round(n/SR,1),'bpm':p.bpm,'key':p.key,'beats':p.bb,'bars':p.bars,'lufs':a[0],'lra':a[1],'peak':a[2],'notes':len(p.ev),'sections':[(q,round(T(a_*p.bb),1)) for q,a_,_ in p.sections],'layers':{k:round(20*np.log10(v+1e-9)+20*np.log10(gain_),1) for k,v in stat.items()}}
        p.T=T;return p.info
    def midi(p,path):
        tr={}
        for bus,ins,m,b,d,v,k in p.ev:tr.setdefault(bus,[]).append((m,b,d,v))
        def var(n):
            o=[n&127];n>>=7
            while n:o.insert(0,(n&127)|128);n>>=7
            return bytes(o)
        def chunk(x):return b'MTrk'+struct.pack('>I',len(x))+x
        out=[chunk(b'\0\xff\x03'+var(len(p.title))+p.title.encode()+b'\0\xff\x51\x03'+struct.pack('>I',int(6e7/p.bpm))[1:]+b'\0\xff\x58\x04'+bytes([p.bb,2,24,8])+b'\0\xff\x2f\0')]
        for i,(bus,N) in enumerate(sorted(tr.items())):
            c=i if i<9 else i+1;c%=16;E=[]
            for m,b,d,v in N:E+=[(round(b*480),1,m,int(20+v*90)),(round((b+d)*480)-1,0,m,0)]
            E.sort();x=b'\0\xff\x03'+var(len(bus))+bus.encode()+b'\0'+bytes([0xC0|c,PRG[bus]]);t=0
            for a,on,m,v in E:x+=var(max(0,a-t))+bytes([(0x90 if on else 0x80)|c,m,v]);t=max(t,a)
            out.append(chunk(x+b'\0\xff\x2f\0'))
        open(path,'wb').write(b'MThd'+struct.pack('>IHHH',6,1,len(out),480)+b''.join(out))
    def lint(p): # melody notes that rub hard against the chord on a held note
        bad=[]
        for bus,ins,m,b,d,v,k in p.ev:
            if k.get('mel') and d>=1:
                t,bs=chord(p.at(b));t=set(t)|{bs}
                if m%12 not in t and ((m-1)%12 in t) :bad.append((round(b/p.bb,2),p.at(b),m,'CDbDEbEFGbGAbABbB'and 'C C# D D# E F F# G G# A A# B'.split()[m%12]+str(m//12-1),d,bus))
        return bad
