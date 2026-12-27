import re,sys,glob,collections
d=sys.argv[1];fs=[f for f in glob.glob(d+'/*.js')+[d+'/index.html'] if not re.search(r'three|isl_|town_|model|bathy|shipmap|moon\.js|coasts',f)]
src={f:open(f).read() for f in fs}
strip=lambda s:re.sub(r'(?<![:"\'`])//[^\n`]*','',s)
allw=collections.Counter(w for s in src.values() for w in re.findall(r'[A-Za-z_$][\w$]*',strip(s)))
for f,s in sorted(src.items()):
    s=strip(s);c=collections.Counter(re.findall(r'[A-Za-z_$][\w$]*',s));out=[]
    names=set(re.findall(r'(?:const|let|function|,|\{|uniform \w+|varying \w+|float|vec[234]|attribute vec[234])\s*([A-Za-z_$][\w$]*)\s*(?=[=(,;:}\[])',s))
    for n in sorted(names):
        if c[n]==1:out.append(n+('' if allw[n]==1 else '*%d'%allw[n]))
    if out:print(f.split('/')[-1],':',' '.join(out))
