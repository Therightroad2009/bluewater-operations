# hits.py prefix scene... : loudness and tone of the sound around each fall of the bow (sea + hull groups), against its measured strength
import numpy as np,sys,re
for n in sys.argv[2:]:
    p=f'{sys.argv[1]}-{n}';d=np.fromfile(p+'.pcm','<i2').reshape(-1,14)/32768;sr=44100
    m=d[:,4]+d[:,5]+d[:,10]+d[:,11];mix=d[:,0]+d[:,1];db=lambda x:10*np.log10(np.mean(x*x)+1e-12)
    print(n,'mix peak %.2f'%np.abs(d[:,:2]).max(),'mix rms %.1f'%db(mix));V=[];L=[]
    for t,v,o in re.findall(r'HIT ([\d.]+) ([\d.]+) (\w+)',open(p+'.log').read()):
        i=int(float(t)*sr);a=m[max(0,i-sr):i];b=m[i:i+int(1.2*sr)]
        if len(b)<sr or len(a)<sr/2:continue
        S=np.abs(np.fft.rfft(b*np.hanning(len(b))))**2;f=np.fft.rfftfreq(len(b),1/sr);low=10*np.log10(S[(f>30)&(f<150)].sum()+1e-9);hi=10*np.log10(S[(f>1500)&(f<8000)].sum()+1e-9)
        c=(m[i+2*sr:i+3*sr]);V.append(float(v));L.append(db(b))
        print(f'  t {float(t):5.1f} v {float(v):5.2f} {"air " if o=="true" else "    "} before {db(a):6.1f} after {db(b):6.1f}  low {low:5.1f} high {hi:5.1f} peak {np.abs(b).max()/2:.2f}  2-3 s later {db(c) if len(c) else 0:6.1f}')
    if len(V)>3:print('  strength against loudness, correlation %.2f'%np.corrcoef(np.log(V),L)[0,1])
