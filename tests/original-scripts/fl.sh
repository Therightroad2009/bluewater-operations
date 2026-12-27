#!/bin/bash
# fl.sh view... : new version only at 1920x949, 4 frames; prints flicker, sheet in /tmp/x.png  (X Y = corner of the 1500x650 cut)
cd ~/w;export CW CH;export NF=512 PRE=60 CE=10 MS=50 W=${W:-1920} H=${H:-949} PF=1 SEQ=${SEQ:-4};D=${D:-g} O=${O:-nf}
for v in "$@";do timeout 115 node t/h.js $D o/T/$O $v 2>&1 | grep -v '"err":0' & done;wait
for v in "$@";do python3 t/fl.py o/T/$O $v $SEQ ${R:-500 600 900 340};done
python3 - ${X:-300} ${Y:-150} $O "$@" <<'P'
import sys;from PIL import Image
import os;CW=int(os.environ.get("CW",1500));CH=int(os.environ.get("CH",650));x,y=int(sys.argv[1]),int(sys.argv[2]);v=sys.argv[4:];S=Image.new('RGB',(CW,CH*len(v)))
for i,a in enumerate(v):S.paste(Image.open(f'/root/w/o/T/{sys.argv[3]}-{a}-q3.png').convert('RGB').crop((x,y,x+CW,y+CH)),(0,i*CH))
S.save('/tmp/x.png')
P
