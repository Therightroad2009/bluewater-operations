#!/bin/bash
# ab.sh v1 v2 : old version above, new below
cd ~/w; rm -f o/A/ao-* o/A/an-*
for v in "$@"; do for d in ${O:-old}:ao g:an; do NF=512 CE=${CE:-10} PRE=${PRE:-140} MS=50 W=800 H=450 timeout 105 node t/h.js ${d%:*} o/A/${d#*:} $v 2>&1 | grep -v '"err":0\|^ \|^$' | cut -c1-250 | head -5 & done; done; wait
python3 t/cs.py o/A/ao /tmp/a.png 2 950 "$@" && python3 t/cs.py o/A/an /tmp/b.png 2 950 "$@" && python3 -c "
from PIL import Image
a=Image.open('/tmp/a.png');b=Image.open('/tmp/b.png');c=Image.new('RGB',(a.width,a.height+b.height));c.paste(a,(0,0));c.paste(b,(0,a.height));c.save('/tmp/ab.jpg')"
