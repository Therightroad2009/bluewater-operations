# cmp.py out v1 v2 ... : before (left, o/B) and after (right, o/N) of each view
import sys;from PIL import Image,ImageDraw
import os
o=sys.argv[1];v=sys.argv[2:];A,B=os.environ.get('A','o/B/b'),os.environ.get('B','o/N/n');I=[(Image.open(f'/root/w/{A}-{k}.png').convert('RGB'),Image.open(f'/root/w/{B}-{k}.png').convert('RGB')) for k in v]
w,h=I[0][0].size;S=Image.new('RGB',(2*w+4,(h+4)*len(v)))
for i,(a,b) in enumerate(I):
  S.paste(a,(0,i*(h+4)));S.paste(b.resize((w,h)),(w+4,i*(h+4)));ImageDraw.Draw(S).text((6,i*(h+4)+4),v[i]+' before',fill='white');ImageDraw.Draw(S).text((w+10,i*(h+4)+4),v[i]+' after',fill='white')
S.save(o)
