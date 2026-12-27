# fk.sh port prefix : 10 pictures in a row, camera fixed above the water beside and behind the ship
e(){ bash /tmp/ev.sh $1 "$2" >/dev/null; }
e $1 "{const a=phys.s.psi,fx=Math.sin(a),fz=-Math.cos(a),X=-58,Z=18;window.FX=[x+fx*X-fz*Z,5,z+fz*X+fx*Z,a+.05,-.3];FREE.update=()=>FREE.goto(...FX);__step(1);1}"
for k in 0 1 2 3 4 5 6 7 8 9; do e $1 "__step(1);R.getContext().finish();1"; bash /tmp/sh.sh $1 /tmp/o/$2-$k.png >/dev/null; done
