import pieces1,pieces2,pieces3
from collections import Counter
for M in(pieces1,pieces2,pieces3):
    for n,f in list(vars(M).items()):
        if callable(f) and getattr(f,'__module__','')==M.__name__:
            p=f();E=[e for e in p.ev if e[4]>=1];C=Counter();mud=Counter();W=Counter()
            for i,a in enumerate(E):
                for b in E[i+1:]:
                    ov=min(a[3]+a[4],b[3]+b[4])-max(a[3],b[3])
                    if ov<.75:continue
                    d=abs(a[2]-b[2]);k='/'.join(sorted((a[0],b[0])))
                    if d==1:C[k]+=ov;W[(int(max(a[3],b[3])//p.bb),k)]+=ov
                    if 0<d<5 and max(a[2],b[2])<48:mud[k]+=ov
            tot=p.bars*p.bb;print(p.name,'semitone % of time:',{k:round(100*v/tot) for k,v in C.most_common(7)},'| low close:',{k:round(100*v/tot) for k,v in mud.most_common(4)})
