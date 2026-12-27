#!/bin/bash
cd ~/w; P=$1; shift; NF=512 PRE=${PRE:-300} MS=50 W=960 H=480 timeout 110 t/par.sh g o/A/$P "$@"; python3 t/cs.py o/A/$P o/A/$P.jpg 2 960 "$@"
