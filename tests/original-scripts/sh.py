import sys
from PIL import Image
# sh.py prefix out cols names...
p,out,c,*n=sys.argv[1:];c=int(c);ims=[Image.open(f'{p}-{k}.png').convert('RGB') for k in n];W,H=ims[0].size
S=Image.new('RGB',(W*c,H*((len(n)+c-1)//c)))
for i,m in enumerate(ims): S.paste(m.resize((W,H)),(i%c*W,i//c*H))
S.save(out,quality=88)
