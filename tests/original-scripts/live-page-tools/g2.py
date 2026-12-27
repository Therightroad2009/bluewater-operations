import sys
from PIL import Image
f=sys.argv[1:];S=Image.new('RGB',(1800,500*((len(f)+1)//2)))
for i,n in enumerate(f):S.paste(Image.open('/tmp/o/'+n+'.png').convert('RGB'),(900*(i%2),500*(i//2)))
S.save('/tmp/s2.png')
