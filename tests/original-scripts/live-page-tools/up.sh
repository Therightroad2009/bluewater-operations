# up.sh dir port : live page with 14 s run-up at 27 kn
cd ~/w; (PORT=$2 setsid nohup node t/rp.js $1 x 1 > /tmp/rp$2.log 2>&1 &); for i in $(seq 40); do grep -q ready /tmp/rp$2.log 2>/dev/null && break; sleep .7; done; grep -v "^run\|ready" /tmp/rp$2.log
e(){ bash /tmp/ev.sh $2 "$1"; }; e "$(cat /tmp/helpers.js)" $2; e "$(cat /tmp/prof.js)" $2; e "phys.s.u=13.9;order=6;runup(240,50);phys.s.u=13.9;runup(40,1000/75)" $2
