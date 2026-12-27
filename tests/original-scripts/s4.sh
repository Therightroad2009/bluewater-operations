#!/bin/bash
# s4.sh out a b c d: four single views at once, W x H each, sheet in /tmp/out.png
cd ~/w; O=$1; shift; i=0; for v in "$@"; do i=$((i+1)); t/uv.sh $O$i $v & done; wait
python3 - $O "$#" <<'P'
import sys;from PIL import Image
o,n=sys.argv[1],int(sys.argv[2]);I=[Image.open(f'/tmp/{o}{i+1}.png').convert('RGB') for i in range(n)];import os
w,h=int(os.environ.get('W',800)),int(os.environ.get('H',450));S=Image.new('RGB',(w*2,h*((n+1)//2)))
for i,m in enumerate(I): S.paste(m.crop((0,0,w,h)),(i%2*w,i//2*h))
S.save(f'/tmp/{o}.png')
P
