# Light map as three grey pictures: python3 pack.py workdir size
import sys,numpy as np
from PIL import Image
d,S=sys.argv[1],int(sys.argv[2]);a=np.fromfile(d+'/light.raw','u1').reshape(S,S,3)
for k in range(3):Image.fromarray(a[:,:,k]).save(f'{d}/l{k}.webp',quality=90,method=6)
