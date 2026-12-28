# how strongly the sound rises and falls with the engine and the blades, in % of its level: root of the sum of all lines standing out from the noise, 6 to 45 Hz
import numpy as np,sys
from flutter import load
from scipy.signal import butter,sosfiltfilt
for p in sys.argv[1:]:
    fs,m=load(p);m=m[fs:int(len(m)-.3*fs)];o=[]
    for a,b in [(30,120),(120,400),(400,1200),(1200,3000)]:
        y=sosfiltfilt(butter(3,[a,b],'band',fs=fs,output='sos'),m);L=fs//400;e=np.sqrt((y[:len(y)//L*L].reshape(-1,L)**2).mean(1));lev=20*np.log10(np.sqrt((y**2).mean()));e=e/e.mean()-1;w=np.hanning(len(e));s=2*np.abs(np.fft.rfft(e*w))/w.sum();f=np.fft.rfftfreq(len(e),1/400);r=np.where((f>6)&(f<45))[0];n=np.median(s[r]);t=[i for i in r if s[i]>4*n and s[i]==s[i-3:i+4].max()];o.append('%d dB %2.0f%%'%(lev,100*np.sqrt(sum(s[i]**2 for i in t))))
    print('%-34s'%p,'   '.join(o))
