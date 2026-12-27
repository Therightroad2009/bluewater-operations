#!/bin/bash
# fxall.sh dir ids... : link time with the real Windows compiler; 3 at a time
d=$1;shift;cd /tmp/el/app;export DT=12810
printf '%s\n' "$@" | xargs -P3 -I{} sh -c "/tmp/wn.sh ${T:-95} fx.exe 'Z:$d/{}.vert' 'Z:$d/{}.frag' 'Z:$d/{}.hlsl' 2>/dev/null | grep -v ERR || echo '{} timeout'"
