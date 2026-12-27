# Joins all parts of the model per material, gives the large plating a place in the 4096 x 4096 surface map, writes the input of bake.cpp.
# python3 assemble.py ship.json workdir texels_per_metre
import json,sys,time,numpy as np,xatlas
src,out,tpm=sys.argv[1],sys.argv[2],float(sys.argv[3]);L=json.load(open(src))
MATS=sorted({p['mat'] for p in L});NAMES=sorted({p['name'] for p in L})
cls=lambda p:'big' if p['big'] and p['mat'] not in('decal',) and not p['mat'].startswith('flag') else 'fine' if p['fine'] else 'mid'
R=[]
for p in L:
    P=np.array(p['p'],'f4').reshape(-1,3);n=len(P);N=np.array(p['n'],'f4').reshape(-1,3);D=np.array(p['d'],'f4').reshape(-1,2);E=np.array(p['e'],'f4');C=np.array([c or 0 for c in p['c']],'i4');T=np.array(p['r'],'f4');I=np.array(p['i'],'i4').reshape(-1,3)
    a=np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1);I=I[a>1e-9]
    R.append(dict(p=p,k=cls(p),P=P,N=N,D=D,E=E,C=C,T=T,I=I,uv=np.zeros((n,2),'f4')))
# one mapping for all large plating
at=xatlas.Atlas();big=[r for r in R if r['k']=='big']
SC={'hull_black':.45,'marking':.4}
for r in big:
    s=SC.get(r['p']['mat'],1.);r['s']=s;at.add_mesh((r['P']*s).astype('f4'),r['I'].astype('u4'),r['N'].astype('f4'))
co=xatlas.ChartOptions();co.max_iterations=1;co.normal_deviation_weight=1.2;co.normal_seam_weight=2;co.max_cost=6
po=xatlas.PackOptions();po.resolution=4096;po.padding=5;po.bilinear=True;po.create_image=False;po.bruteForce=False;po.texels_per_unit=tpm
t=time.time();at.generate(co,po,False);print('mapping %.0f s, %dx%d, sheets %d, pieces %d, filled %s'%(time.time()-t,at.width,at.height,at.atlas_count,at.chart_count,at.utilization));assert at.atlas_count==1
for i,r in enumerate(big):
    vm,ix,uv=at[i];r['uv']=(uv*[at.width/4096.,at.height/4096.]).astype('f4') if at.width!=4096 or at.height!=4096 else uv.astype('f4')
    for k in'PNDECT':r[k]=r[k][vm]
    r['I']=ix.reshape(-1,3).astype('i4')
R.sort(key=lambda r:(MATS.index(r['p']['mat']),r['p']['name']=='whip_antennas',['big','mid','fine'].index(r['k'])))
V={k:np.concatenate([r[k] for r in R]) for k in('P','N','D','E','C','T','uv')};b=0;I=[];tn=[];tm=[];tk=[];vn=[];vm=[];vk=[]
for r in R:
    I.append(r['I']+b);b+=len(r['P']);n=len(r['I']);m=len(r['P']);nm,mt,kk=NAMES.index(r['p']['name']),MATS.index(r['p']['mat']),['big','mid','fine'].index(r['k'])
    tn+=[nm]*n;tm+=[mt]*n;tk+=[kk]*n;vn+=[nm]*m;vm+=[mt]*m;vk+=[kk]*m
I=np.concatenate(I)
for k,a in dict(P=V['P'].astype('f4'),N=V['N'].astype('f4'),D=V['D'].astype('f4'),E=V['E'].astype('f4'),C=V['C'].astype('i4'),thin=V['T'].astype('f4'),uv=V['uv'].astype('f4'),I=I.astype('i4'),tn=np.array(tn,'i4'),tm=np.array(tm,'i4'),tk=np.array(tk,'i4'),vn=np.array(vn,'i4'),vm=np.array(vm,'i4'),vk=np.array(vk,'i4')).items():a.tofile(f'{out}/{k}.bin')
open(out+'/names.txt','w').write('\n'.join(NAMES)+'\n');open(out+'/mats.txt','w').write('\n'.join(MATS)+'\n');print('triangles',len(I),'points',len(V['P']),'materials',len(MATS))
