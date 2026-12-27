#!/bin/bash
# q.sh : runs the lines of /tmp/queue one after another, alone; result of each in /tmp/q/<n>.txt
cd /root/w; mkdir -p /tmp/q; while true; do l=$(head -1 /tmp/queue 2>/dev/null); [ -z "$l" ] && { sleep 2; continue; }; sed -i 1d /tmp/queue; n=${l%% *}; c=${l#* }; bash -c "$c" 2>&1 | grep -av WebGL > /tmp/q/$n.part; mv /tmp/q/$n.part /tmp/q/$n.txt; done
