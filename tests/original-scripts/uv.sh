#!/bin/bash
# uv.sh prefix v1 v2 [v3 v4]: underwater views of g/, small and quick, sheet in /tmp/prefix.png
cd ~/w; P=$1; shift; rm -f o/U/$P-*; NF=512 PRE=${PRE:-60} CE=10 MS=50 W=${W:-800} H=${H:-450} timeout 110 t/par.sh ${D:-g} o/U/$P "$@" | grep -v '^ \|^$' | cut -c1-500; python3 t/cs.py o/U/$P /tmp/$P.png 2 ${W:-800} "$@"
