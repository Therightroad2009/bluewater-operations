import sys
from PIL import Image
p,out,*n=sys.argv[1:];W,H=Image.open(f'/tmp/{p}-{n[0]}.png').size
S=Image.new('RGB',(W*2,H*((len(n)+1)//2)))
for i,k in enumerate(n): S.paste(Image.open(f'/tmp/{p}-{k}.png').convert('RGB'),(i%2*W,i//2*H))
S.save(out)
