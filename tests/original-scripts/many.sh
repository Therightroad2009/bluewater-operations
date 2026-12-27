#!/bin/bash
# many.sh dir outprefix views... : pictures of many views, four browsers side by side, no sheet
cd ~/w; D=$1;O=$2;shift 2;i=0;declare -a L;for v in "$@";do L[$((i%4))]+=" $v";i=$((i+1));done
export NF=512 PRE=${PRE:-60} CE=10 MS=50 W=${W:-800} H=${H:-450}
for l in "${L[@]}";do timeout 900 node t/h.js $D $O $l 2>&1 | grep -v '"err":0' | cut -c1-300 | head -14 & done;wait;echo finished
