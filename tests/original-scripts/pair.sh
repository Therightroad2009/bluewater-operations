#!/bin/bash
# pair.sh old new views... : the same seeded scenes of two versions, 4 browsers at a time, then the difference of the pictures
cd /root/w; a=$1;b=$2;shift 2; for v in "$@"; do echo "$a /tmp/o/A $v"; echo "$b /tmp/o/B $v"; done | W=${W:-960} H=${H:-475} timeout ${TO:-112} xargs -P4 -L1 node t/h.js 2>&1 | grep -v WebGL | grep -v '"err":0' | cut -c1-900
python3 t/dif.py "$@"
