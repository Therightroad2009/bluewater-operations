#!/bin/bash
# strip.sh out n view... : n pictures 0.3 s apart for each view (own browser each), one row per view in /tmp/out.png
cd ~/w; O=$1;N=$2;shift 2;rm -f o/U/$O-*;for v in "$@";do (STRIP=$N NF=512 PRE=1 CE=10 MS=50 W=${W:-640} H=${H:-400} timeout 112 node t/h.js ${D:-g} o/U/$O $v 2>&1 | grep -v '"err":0'|cut -c1-300) & done;wait
python3 - $O $N ${W:-640} ${H:-400} "$@" <<'P'
import sys,os;from PIL import Image
o,n,w,h,*v=sys.argv[1:];n,w,h=int(n),int(w),int(h);c=int(os.environ.get('COLS',3));r=(n+c-1)//c;S=Image.new('RGB',(w*c,h*r*len(v)))
for a,x in enumerate(v):
  for i in range(n):
    f=f'/root/w/o/U/{o}-{x}{i or ""}.png'
    if os.path.exists(f):S.paste(Image.open(f).convert('RGB'),(i%c*w,(a*r+i//c)*h))
S.save(f'/tmp/{o}.png')
P
