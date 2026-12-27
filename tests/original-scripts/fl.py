# fl.py prefix view n x y w h : how much single points flicker between frames 1/75 s apart
import sys,numpy as np;from PIL import Image
o,v,n,x,y,w,h=sys.argv[1:3]+[int(a) for a in sys.argv[3:]]
F=[np.asarray(Image.open(f'{o}-{v}-q{k}.png').convert('L').crop((x,y,x+w,y+h))).astype(float) for k in range(1,n)]
F=np.array(F);d=np.abs(np.diff(F,axis=0));m=F.mean();t=np.percentile(F,95);b=F>=t
sp=np.abs(F-np.array([np.asarray(Image.fromarray(f.astype('uint8')).resize((w//4,h//4),Image.BOX).resize((w,h),Image.BILINEAR)) for f in F])).mean()
print(v,o,'mean %.1f p95 %.0f p99.5 %.0f | change per frame %.2f | brightest 5%% still there next frame %.2f | fine grain %.1f'%(m,t,np.percentile(F,99.5),d.mean(),(b[1:]&b[:-1]).sum()/b[:-1].sum(),sp))
