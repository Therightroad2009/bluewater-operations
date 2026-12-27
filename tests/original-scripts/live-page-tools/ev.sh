curl -s --noproxy '*' -m ${T:-100} --data-binary "$2" localhost:$1/x
