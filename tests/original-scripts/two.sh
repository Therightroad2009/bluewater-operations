#!/bin/bash
# two.sh prefix views... : short run-up, small sea, for looking at the ship itself
cd ~/w; P=$1; shift; rm -f o/A/$P-*; NF=512 PRE=${PRE:-40} CE=12 MS=50 W=960 H=540 timeout 100 t/par.sh ${D:-g} o/A/$P "$@" | grep -v "^ \|^$" | cut -c1-600; python3 t/cs.py o/A/$P /tmp/$P.jpg 2 960 "$@"
