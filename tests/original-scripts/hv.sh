# hv.sh dir prefix views... : one browser per view, sheet
cd ~/w; d=$1;o=$2;shift 2;for v in $@;do (PRE=${PRE:-330} MS=${MS:-50} PF=${PF:-4} W=${W:-900} H=${H:-500} timeout ${TO:-112} node t/h.js $d /tmp/o/$o $v 2>&1|cut -c1-300)& done;wait;cd /tmp/o;python3 /tmp/sheet.py /tmp/s.png $(for v in $@;do echo $o-$v.png;done)
