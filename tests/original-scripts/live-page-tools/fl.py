import sys
from PIL import Image
import numpy as np
p=sys.argv[1]
a=np.stack([np.asarray(Image.open(f'/tmp/o/{p}-{k}.png').convert('L')).astype(np.int16) for k in range(10)])[:,200:,300:]
d=np.abs(np.diff(a,axis=0)).mean((1,2));s=np.abs(a[2:]+a[:-2]-2*a[1:-1])
print(p,d.round(1),'flicker %.2f p99 %.0f'%(s.mean(),np.percentile(s,99)))
S=Image.new('RGB',(1800,500));I=Image.open(f'/tmp/o/{p}-4.png').convert('RGB');S.paste(I,(0,0));S.paste(I.crop((0,300,360,500)).resize((900,500),0),(900,0));S.save('/tmp/s.png')
