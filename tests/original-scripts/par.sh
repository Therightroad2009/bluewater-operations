#!/bin/bash
# par.sh dir outprefix views... : four browsers side by side
D=$1;O=$2;shift 2;i=0;declare -a L;for v in "$@";do L[$((i%4))]+=" $v";i=$((i+1));done
for l in "${L[@]}";do timeout 100 node ~/w/t/h.js $D $O $l 2>&1 | grep -v '"err":0' | cut -c1-300 | head -14 & done;wait
