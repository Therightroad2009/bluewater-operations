import sys
from PIL import Image
# crop.py out.png scale file:x,y,w,h ...
o,s=sys.argv[1],int(sys.argv[2]);I=[]
for a in sys.argv[3:]:
    f,r=a.split(':');x,y,w,h=map(int,r.split(','));I.append(Image.open(f).convert('RGB').crop((x,y,x+w,y+h)).resize((w*s,h*s),0))
W=max(i.width for i in I);S=Image.new('RGB',(W,sum(i.height for i in I)));y=0
for i in I:S.paste(i,(0,y));y+=i.height
S.save(o)
