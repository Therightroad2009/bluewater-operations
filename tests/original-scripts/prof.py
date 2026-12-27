import numpy as np,sys
for n in sys.argv[2:]:
    d=np.fromfile(f'{sys.argv[1]}-{n}.pcm','<i2').reshape(-1,14)[:,:2]/32768;k=44100
    print(n.ljust(9),' '.join(f'{20*np.log10(np.sqrt(np.mean(d[i:i+k]**2))+1e-6):4.0f}' for i in range(0,len(d)-k+1,k)))
