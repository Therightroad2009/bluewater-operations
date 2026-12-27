#!/bin/bash
# four.sh prefix v1 v2 v3 v4 : 10 s of run-up at 20 steps a second, then a sheet
cd ~/w; P=$1; shift; NF=${NF:-512} PRE=${PRE:-200} MS=50 W=${W:-960} H=${H:-540} timeout 112 t/par.sh ${D:-g} o/A/$P "$@"; python3 t/cs.py o/A/$P o/A/$P.jpg 2 960 "$@"
