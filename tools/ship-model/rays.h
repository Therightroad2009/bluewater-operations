// Vectors and the nearest hit of a ray on a triangle mesh; shared by the bakers of the ship and of the bridge interior.
// Fill P (three points a triangle), grp (1: the ray passes) and ix (0, 1, 2 ...), then call build(0, triangles).
#pragma once
#include <cmath>
#include <vector>
#include <algorithm>
using namespace std;
struct V{float x,y,z;};
V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};}
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}V cr(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}float len(V a){return sqrtf(dot(a,a));}V nz(V a){float l=len(a);return l>1e-12?a*(1/l):V{0,1,0};}
vector<V>P;vector<int>grp;
struct Nd{V lo,hi;int l,r,s,n;};vector<Nd>B;vector<int>ix;
V tmin(V a,V b){return{min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}V tmax(V a,V b){return{max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
int build(int s,int e){Nd n;n.lo={1e9,1e9,1e9};n.hi={-1e9,-1e9,-1e9};V cl=n.lo,ch=n.hi;for(int i=s;i<e;i++){int t=ix[i]*3;for(int k=0;k<3;k++){n.lo=tmin(n.lo,P[t+k]);n.hi=tmax(n.hi,P[t+k]);}V c=(P[t]+P[t+1]+P[t+2])*(1/3.f);cl=tmin(cl,c);ch=tmax(ch,c);}
 n.s=s;n.n=e-s;n.l=n.r=-1;int id=B.size();B.push_back(n);if(e-s<=4)return id;V d=ch-cl;int a=d.x>d.y?(d.x>d.z?0:2):(d.y>d.z?1:2);auto c=[&](int t){V q=P[t*3]+P[t*3+1]+P[t*3+2];return a==0?q.x:a==1?q.y:q.z;};
 // cheapest of 12 cuts
 float lo=(a==0?cl.x:a==1?cl.y:cl.z)*3,hi=(a==0?ch.x:a==1?ch.y:ch.z)*3,best=1e30,bc=0;for(int k=1;k<12;k++){float m=lo+(hi-lo)*k/12;V l1={1e9,1e9,1e9},h1={-1e9,-1e9,-1e9},l2=l1,h2=h1;int n1=0,n2=0;for(int i=s;i<e;i++){int t=ix[i];bool L=c(t)<m;for(int j=0;j<3;j++){V p=P[t*3+j];if(L)l1=tmin(l1,p),h1=tmax(h1,p);else l2=tmin(l2,p),h2=tmax(h2,p);}L?n1++:n2++;}if(!n1||!n2)continue;auto ar=[](V l,V h){V d=h-l;return d.x*d.y+d.y*d.z+d.z*d.x;};float co=ar(l1,h1)*n1+ar(l2,h2)*n2;if(co<best)best=co,bc=m;}
 int m;if(best<1e30)m=partition(ix.begin()+s,ix.begin()+e,[&](int t){return c(t)<bc;})-ix.begin();else{m=(s+e)/2;}
 int l=build(s,m),r=build(m,e);B[id].l=l;B[id].r=r;B[id].n=0;return id;}
// nearest hit; g: rotating group of the caller
float ray(V o,V d,float mx,int g,int*hit){V iv={1/(fabsf(d.x)<1e-9?1e-9f:d.x),1/(fabsf(d.y)<1e-9?1e-9f:d.y),1/(fabsf(d.z)<1e-9?1e-9f:d.z)};int st[64],sp=0;st[sp++]=0;float best=mx;*hit=-1;
 auto bx=[&](const Nd&n){float a=(n.lo.x-o.x)*iv.x,b=(n.hi.x-o.x)*iv.x,t0=min(a,b),t1=max(a,b);a=(n.lo.y-o.y)*iv.y;b=(n.hi.y-o.y)*iv.y;t0=max(t0,min(a,b));t1=min(t1,max(a,b));a=(n.lo.z-o.z)*iv.z;b=(n.hi.z-o.z)*iv.z;t0=max(t0,min(a,b));t1=min(t1,max(a,b));return t1>=max(t0,0.f)?max(t0,0.f):1e30f;};
 while(sp){const Nd&n=B[st[--sp]];if(bx(n)>=best)continue;if(n.l<0){for(int i=n.s;i<n.s+n.n;i++){int t=ix[i];if(grp[t])continue;V a=P[t*3],e1=P[t*3+1]-a,e2=P[t*3+2]-a,p=cr(d,e2);float D=dot(e1,p);if(fabsf(D)<1e-10)continue;float q=1/D;V s=o-a;float u=dot(s,p)*q;if(u<0||u>1)continue;V c=cr(s,e1);float v=dot(d,c)*q;if(v<0||u+v>1)continue;float t0=dot(e2,c)*q;if(t0>1e-4&&t0<best)best=t0,*hit=t;}}
  else{float a=bx(B[n.l]),b=bx(B[n.r]);if(a<b){if(b<best)st[sp++]=n.r;if(a<best)st[sp++]=n.l;}else{if(a<best)st[sp++]=n.l;if(b<best)st[sp++]=n.r;}}}
 return best;}
