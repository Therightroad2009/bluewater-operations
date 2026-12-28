import numpy as np,sys
from scipy.io import wavfile
from scipy.signal import butter,sosfiltfilt
def load(p):
    fs,x=wavfile.read(p);x=x.astype(float)/32768;return fs,(x.mean(1) if x.ndim>1 else x)
def run(m,fs,a0,a1):
    m=m[int(a0*fs):int(a1*fs)]
    for a,b in [(30,120),(120,400),(400,1200),(1200,3000),(3000,6000),(6000,11000)]:
        y=sosfiltfilt(butter(3,[a,b],'band',fs=fs,output='sos'),m);L=fs//400;e=np.sqrt((y[:len(y)//L*L].reshape(-1,L)**2).mean(1));lev=20*np.log10(np.sqrt((y**2).mean()));e=e/e.mean()-1
        w=np.hanning(len(e));s=2*np.abs(np.fft.rfft(e*w,8192))/w.sum();f=np.fft.rfftfreq(8192,1/400);ok=(f>4)&(f<120);noise=np.median(s[ok]);o=[]
        t=s*ok
        for _ in range(5):
            i=t.argmax();o.append('%.1fHz %.0f%%'%(f[i],100*s[i]));t[(abs(f-f[i])<1)]=0
        print('  %5d-%5d %.0f dB  noise %.0f%%  '%(a,b,lev,100*noise),'  '.join(o))
if __name__=='__main__':
    fs,m=load(sys.argv[1])
    for r in sys.argv[2:]:
        a,b=map(float,r.split('-'));print(r);run(m,fs,a,b)
