#!/bin/bash
# seq.sh out old new views... : time of one frame of two versions, one browser at a time, alternating
cd /root/w; o=$1;a=$2;b=$3;shift 3;:>$o; for v in "$@"; do for d in $a $b; do m=$(PRE=${PRE:-24} W=${W:-800} H=${H:-396} timeout 150 node t/h.js $d /tmp/seqpic $v 2>/dev/null | grep -o '"ms":"[0-9]*"' | grep -o '[0-9]*'); echo "$v $d $m" >> $o; done; done; echo done >> $o
