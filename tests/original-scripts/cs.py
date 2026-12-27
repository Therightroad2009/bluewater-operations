import sys,os
from PIL import Image,ImageDraw
# cs.py prefix out cols w names...
p,out,c,w,*n=sys.argv[1:];c=int(c);w=int(w);n=[k for k in n if os.path.exists(f'{p}-{k}.png')]
ims=[Image.open(f'{p}-{k}.png').convert('RGB') for k in n];h=w*ims[0].size[1]//ims[0].size[0]
S=Image.new('RGB',(w*c,h*((len(n)+c-1)//c)))
for i,(k,m) in enumerate(zip(n,ims)):
  m=m.resize((w,h),Image.LANCZOS) if m.size[0]!=w else m;ImageDraw.Draw(m).text((8,8),k,fill='white');S.paste(m,(i%c*w,i//c*h))
S.save(out,quality=90)
