#!/bin/bash
# recall.sh dir out "scenes a b" "scenes c d" ... : groups run side by side
d=$1;o=$2;shift 2;export W=320 H=180;for g in "$@";do node rec.js $d $o $g > $o.$RANDOM.log 2>&1 & done;wait;cat $o.*.log|grep "warning\|ERR\|rror"|cut -c1-160;rm $o.*.log
