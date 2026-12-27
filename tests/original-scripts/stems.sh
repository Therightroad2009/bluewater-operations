export SEC=7 W=160 H=90; for c in "engine ocean" "wind weather" "hull other";do (for k in $c;do SOLO=$k node rec.js ../g /tmp/st "$@" >/tmp/st.$k.log 2>&1;done)& done;wait;grep -h "ERR\|rror" /tmp/st.*.log|head -3
for s in "$@";do echo "== $s";for k in engine ocean wind weather hull other;do python3 ana.py /tmp/st ${s}_$k@1-7|tail -1;done;done
