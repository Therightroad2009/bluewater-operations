# picture of one or more pieces: loudness over time, spectrogram on a note scale; numbers: bands, clicks, tuning
from scipy.ndimage import uniform_filter1d as U
import sys,json,numpy as np,subprocess
from scipy.signal import stft,sosfilt,butter
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
A=sys.argv[1:];fig,ax=plt.subplots(len(A),1,figsize=(16,3.6*len(A)),squeeze=False)
for i,n in enumerate(A):
    r=subprocess.run(['ffmpeg','-v','error','-i',f'out/{n}.flac','-ar','48000','-ac','2','-f','f32le','-'],capture_output=True).stdout;x=np.frombuffer(r,np.float32).reshape(-1,2);m=x.mean(1);J=json.load(open(f'out/{n}.json'))
    f,t,Z=stft(m,48000,nperseg=16384,noverlap=8192);S=20*np.log10(np.abs(Z)+1e-7);nt=np.arange(26,100,.25);fi=440*2**((nt-69)/12);k=np.clip((fi/f[1]).round().astype(int),0,len(f)-1);G=S[k]
    a=ax[i][0];a.imshow(G,aspect='auto',origin='lower',extent=[0,t[-1],26,100],vmin=-95,vmax=-35,cmap='magma');w=48000;l=20*np.log10(np.sqrt(U(m**2,w)[::4800])+1e-6);b=a.twinx();b.plot(np.arange(len(l))/10,l,'c',lw=1.2);b.set_ylim(-60,-8)
    for q,s in J['sections']:a.axvline(s,color='w',lw=.6);a.text(s+.5,96,q,color='w',fontsize=8)
    a.set_title(n,fontsize=9,loc='left')
    P=(np.abs(Z)**2).mean(1);T=P.sum();bd=[(20,60),(60,120),(120,250),(250,500),(500,1000),(1000,2000),(2000,4000),(4000,8000),(8000,16000)];db=[round(10*np.log10(P[(f>=u)&(f<v)].sum()/T+1e-9)) for u,v in bd]
    h=sosfilt(butter(4,9000,'high',fs=48000,output='sos'),m);e=np.abs(h);env=U(e,960)+3e-6;c=np.where(e/env>14)[0];c=c[np.diff(np.concatenate([[-9e9],c]))>2400]
    print(n,'bands',db,'clicks',[(round(q/48000,2),round(20*np.log10(e[q]))) for q in c][:8],'width %.2f'%np.sqrt((((x[:,0]-x[:,1])/2)**2).mean()/(m**2).mean()))
plt.tight_layout();plt.savefig('ana.png',dpi=70)
