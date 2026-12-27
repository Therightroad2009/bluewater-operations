# Smooths the calculated map, fills the gaps between the pieces and writes shipmap.js: python3 map.py workdir shipmap.js
import numpy as np,base64,io,sys
W,OUT=sys.argv[1:3]
from PIL import Image
S=4096;m=np.fromfile(W+'/map.raw','u1').reshape(S,S,4);own=np.fromfile(W+'/own.raw','i4').reshape(S,S)>=0
v=own.astype('u2')
def sm(a):
    # 3x3 mean over filled texels only
    s=np.zeros((S,S),'u2');w=np.zeros((S,S),'u2');A=a*v
    for y in(-1,0,1):
        for x in(-1,0,1):
            k=2 if x==0 and y==0 else 1
            s+=k*np.roll(A,(y,x),(0,1));w+=k*np.roll(v,(y,x),(0,1))
    return np.where(own,s//np.maximum(w,1),0).astype('u2')
def dil(a):
    a=a.copy();h=own.copy()
    for _ in range(4):
        for ax,d in((0,1),(0,-1),(1,1),(1,-1)):
            r=np.roll(a,d,ax);rh=np.roll(h,d,ax);f=~h&rh;a[f]=r[f];h|=rh
    return a,h
out={}
for i,k in enumerate('rgba'):
    a=m[...,i].astype('u2')
    if k!='g':
        a=sm(sm(a)) if k!='a' else sm(sm(sm(a)))
    a,h=dil(a);a=np.where(h,a,255 if k=='r' else 0).astype('u1')
    im=Image.fromarray(a)
    if k=='a':im=im.resize((2048,2048),Image.BOX)
    b=io.BytesIO();im.convert('RGB').save(b,'WEBP',quality=82 if k!='g' else 88,method=4);out[k]=b.getvalue();print(k,len(out[k]));im.resize((1024,1024),Image.BOX).save(f'/tmp/m_{k}.png')
f=lambda b:base64.b64encode(b).decode()
open(OUT,'w').write('// Calculated surface map of the large plating of the ship (see shipmat.js)\nwindow.SHIPMAP={'+','.join(f'{k}:"{f(out[k])}"' for k in out)+'};\n')
s=Image.new('L',(2048,2048))
for i,k in enumerate('rgba'):s.paste(Image.open(f'/tmp/m_{k}.png'),((i%2)*1024,(i//2)*1024))
s.save('/tmp/m.png')
