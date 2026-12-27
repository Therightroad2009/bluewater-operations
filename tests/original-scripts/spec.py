import numpy as np,sys
from PIL import Image,ImageDraw
# spec.py out.png prefix scene[#group] ... : sound pictures, low notes at the bottom (log scale 25 Hz to 14 kHz)
C=['engine','ocean','wind','weather','hull','other'];ims=[]
for a in sys.argv[3:]:
    n,*g=a.split('#');d=np.fromfile(f'{sys.argv[2]}-{n}.pcm','<i2').reshape(-1,14)/32768;i=2+2*C.index(g[0]) if g else 0
    x=d[:,i]*.5+d[:,i+1]*.5;N=8192;W=1100;h=np.hanning(N);st=np.linspace(0,len(x)-N-1,W).astype(int)
    S=20*np.log10(np.abs(np.array([np.fft.rfft(x[s:s+N]*h) for s in st]))/N*4+1e-7).T
    f=np.geomspace(14000,25,260);k=f*N/44100;P=np.array([S[max(0,int(q/1.012)):int(q*1.012)+1].max(0) for q in k])
    v=np.clip((P+100)/70,0,1);im=Image.fromarray((np.stack([v**.7,v**1.6,np.clip(.35*np.sin(v*3.14),0,1)],-1)*255).astype('uint8'));dr=ImageDraw.Draw(im)
    for q in(50,100,500,1000,5000):y=np.argmin(abs(f-q));dr.line((0,y,8,y),fill='white');dr.text((10,y-6),str(q),fill='white')
    dr.text((50,3),f'{a}  {len(x)/44100:.0f} s',fill='white');ims.append(im)
o=Image.new('RGB',(1100,264*len(ims)))
for i,m in enumerate(ims):o.paste(m,(0,264*i))
o.save(sys.argv[1])
