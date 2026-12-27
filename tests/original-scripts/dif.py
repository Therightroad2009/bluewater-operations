import sys,numpy as np;from PIL import Image
for v in sys.argv[1:]:
    try:a,b=(np.asarray(Image.open(f'/tmp/o/{k}-{v}.png').convert('RGB')).astype(np.int16) for k in 'AB')
    except Exception as e:print(v,e);continue
    d=np.abs(a-b).max(2);m=np.array(Image.fromarray(np.abs(np.asarray(Image.fromarray(a.astype('u1')).resize((a.shape[1]//8,a.shape[0]//8),Image.BOX)).astype(int)-np.asarray(Image.fromarray(b.astype('u1')).resize((a.shape[1]//8,a.shape[0]//8),Image.BOX)).astype(int)).max(2).astype('u1')))
    print(f'{v:8} mean {d.mean():.3f}  over 8: {(d>8).mean()*100:.2f} %  over 30: {(d>30).mean()*100:.3f} %  | 8x8 blocks: mean {m.mean():.2f} max {m.max()}')
    Image.fromarray(np.clip(d*4,0,255).astype('u1')).save(f'/tmp/o/D-{v}.png')
