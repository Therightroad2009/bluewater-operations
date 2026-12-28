# Gives the coarse parts of the bridge interior a place in the light map: python3 assemble.py workdir size texels_per_metre
import sys,time,numpy as np,xatlas
d,S,tpm=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]);rd=lambda f,t:np.fromfile(f'{d}/{f}.bin',t)
P,N=rd('P','f4').reshape(-1,3),rd('N','f4').reshape(-1,3);I,k=rd('I','i4').reshape(-1,3),rd('kind','i4');t=np.nonzero(k==0)[0];use=np.unique(I[t]);to=np.zeros(len(P),'u4');to[use]=np.arange(len(use))
at=xatlas.Atlas();at.add_mesh(P[use],to[I[t]],N[use]);co=xatlas.ChartOptions();co.max_iterations=1;co.normal_deviation_weight=1.5;co.normal_seam_weight=2;co.max_cost=8
po=xatlas.PackOptions();po.resolution=S;po.padding=3;po.bilinear=True;po.create_image=False;po.bruteForce=False;po.texels_per_unit=tpm;a=time.time();at.generate(co,po,False)
print('light map %.0f s, %dx%d, sheets %d, pieces %d, filled %s'%(time.time()-a,at.width,at.height,at.atlas_count,at.chart_count,at.utilization));assert at.atlas_count==1 and max(at.width,at.height)<=S
vm,ix,uv=at[0];src=use[vm];n0=len(P);uv=uv*[at.width/S,at.height/S] if uv.max()<=1.0001 else uv/S
# mapped points replace the old ones at the end of the list; the others stay
for f,T,c in(('P','f4',3),('N','f4',3),('D','f4',2),('C','i4',1)):
    A=rd(f,T).reshape(-1,c);np.concatenate([A,A[src]]).astype(T).tofile(f'{d}/{f}2.bin')
U=np.zeros((n0+len(src),2),'f4');U[n0:]=uv;U.tofile(d+'/uv2.bin');I=I.copy();I[t]=ix.reshape(-1,3).astype('i4')+n0;I.tofile(d+'/I2.bin')
