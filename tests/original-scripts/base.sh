#!/bin/bash
# base.sh dir outdir views... : profile views one after another, alone
cd ~/w; d=$1;o=$2;shift 2; mkdir -p $o
for v in "$@"; do PRE=${PRE:-12} timeout 300 node t/prof.js $d $v 2>&1 | grep -v WebGL > $o/$v.txt; done; echo done > $o/DONE
