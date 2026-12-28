// Light inside the wheelhouse, passed on by walls, floor and furniture. Three kinds, kept apart so the game can mix them by the hour:
//   0 daylight that comes in through the windows (the open sky has brightness 1, the sea below the horizon a quarter),  1 ceiling lamps,  2 the glow of the displays
// Run in the work folder: bake size rays passes. Writes light.raw (size x size x 3) for the coarse parts and points.raw (3 bytes a point) for the rest, both as square roots.
#include "../ship-model/rays.h"
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <string>
#include <iterator>
#include <thread>
#include <atomic>
#include <functional>
template<class A>vector<A>rd(const char*f){ifstream i(f,ios::binary);string s((istreambuf_iterator<char>(i)),{});vector<A>r(s.size()/4);memcpy(r.data(),s.data(),r.size()*4);return r;}
struct Lt{V o,x,y,n;int c;float a;};struct Q3{float v[3];};
int main(int c,char**v){const int S=atoi(v[1]),R=atoi(v[2]),Z=atoi(v[3]);auto a=rd<float>("P2.bin"),b=rd<float>("N2.bin"),uv=rd<float>("uv2.bin"),tone=rd<float>("tone.bin"),li=rd<float>("light.bin");auto I=rd<int>("I2.bin"),kd=rd<int>("kind.bin"),tn=rd<int>("C2.bin");const int T=kd.size(),M=a.size()/3;
 auto pt=[&](const vector<float>&q,int j){return V{q[j*3],q[j*3+1],q[j*3+2]};};for(int i=0;i<T*3;i++)P.push_back(pt(a,I[i]));grp.assign(T,0);for(int t=0;t<T;t++)ix.push_back(t);build(0,T);
 vector<V>fn(T);vector<float>al(T);for(int t=0;t<T;t++){fn[t]=nz(cr(P[t*3+1]-P[t*3],P[t*3+2]-P[t*3]));float*q=&tone[tn[I[t*3]]*3];al[t]=kd[t]==3?.4f:min(.85f,(q[0]+q[1]+q[2])/3);if(tn[I[t*3]]==20)al[t]=.5f;}
 vector<Lt>L;for(size_t i=0;i+9<li.size();i+=10){V o{li[i],li[i+1],li[i+2]},x{li[i+3],li[i+4],li[i+5]},y{li[i+6],li[i+7],li[i+8]};int k=li[i+9];V n=k==1?V{0,-1,0}:nz(cr(x,y));L.push_back({o,x,y,n,k,4*len(x)*len(y)*(k==1?.785f:1)});}
 // ---- points to work out: texels of the map, then points of the small parts
 struct Pt{V p,n,f;int id;};vector<Pt>W;vector<int>own((size_t)S*S,-1);
 {vector<float>bd((size_t)S*S,1e9);vector<Pt>tx((size_t)S*S);for(int t=0;t<T;t++)if(kd[t]==0){float X[3],Y[3];for(int k=0;k<3;k++)X[k]=uv[I[t*3+k]*2]*S,Y[k]=uv[I[t*3+k]*2+1]*S;float D=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0]);if(fabsf(D)<1e-9)continue;
   for(int y=max(0,(int)floorf(min({Y[0],Y[1],Y[2]})-1.6f));y<=min(S-1,(int)ceilf(max({Y[0],Y[1],Y[2]})+1.6f));y++)for(int x=max(0,(int)floorf(min({X[0],X[1],X[2]})-1.6f));x<=min(S-1,(int)ceilf(max({X[0],X[1],X[2]})+1.6f));x++){float px=x+.5f,py=y+.5f,w1=((px-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(py-Y[0]))/D,w2=((X[1]-X[0])*(py-Y[0])-(px-X[0])*(Y[1]-Y[0]))/D,w0=1-w1-w2,d=0;
     if(w0<0||w1<0||w2<0){d=1e9;float w[3];for(int k=0;k<3;k++){int j=(k+1)%3;float ex=X[j]-X[k],ey=Y[j]-Y[k],l=ex*ex+ey*ey,s=l>0?max(0.f,min(1.f,((px-X[k])*ex+(py-Y[k])*ey)/l)):0,qx=X[k]+ex*s-px,qy=Y[k]+ey*s-py,dd=sqrtf(qx*qx+qy*qy);if(dd<d){d=dd;w[k]=1-s;w[j]=s;w[(k+2)%3]=0;w0=w[0];w1=w[1];w2=w[2];}}}
     size_t i=(size_t)y*S+x;if(d<1.6f&&d<bd[i]){bd[i]=d;float in=.03f;w0=w0*(1-in)+in/3;w1=w1*(1-in)+in/3;w2=w2*(1-in)+in/3;V n=nz(pt(b,I[t*3])*w0+pt(b,I[t*3+1])*w1+pt(b,I[t*3+2])*w2);if(dot(n,fn[t])<.2f)n=fn[t];tx[i]={P[t*3]*w0+P[t*3+1]*w1+P[t*3+2]*w2,n,fn[t],(int)i};own[i]=t;}}}
  for(size_t i=0;i<own.size();i++)if(own[i]>=0)W.push_back(tx[i]);}
 const int nT=W.size();vector<int>any(M,-1);auto ar=[&](int t){return len(cr(P[t*3+1]-P[t*3],P[t*3+2]-P[t*3]));};for(int t=0;t<T;t++)if(kd[t]==1||kd[t]==2)for(int k=0;k<3;k++){int j=I[t*3+k];if(any[j]<0||ar(t)>ar(any[j]))any[j]=t;}
 for(int j=0;j<M;j++)if(any[j]>=0){int t=any[j];V p=pt(a,j),n=nz(pt(b,j)),d=(P[t*3]+P[t*3+1]+P[t*3+2])*(1/3.f)-p;if(dot(n,fn[t])<.2f)n=fn[t];float l=len(d);W.push_back({p+d*(min(.01f,l*.25f)/max(l,1e-6f)),n,fn[t],j});}
 const int n=W.size();printf("texels %d (%.0f %% of the map), points %d, windows, lamps and displays %zu\n",nT,100.*nT/S/S,n-nT,L.size());fflush(stdout);
 vector<Q3>first(n,{{0,0,0}}),now(n,{{0,0,0}}),map((size_t)S*S,{{0,0,0}}),ver(M,{{0,0,0}});vector<char>buried(n,0);
 auto each=[&](function<void(int)>f){atomic<int>nx{0};vector<thread>th;for(int i=0;i<4;i++)th.emplace_back([&]{int j;while((j=nx.fetch_add(256))<n)for(int k=j;k<min(n,j+256);k++)f(k);});for(auto&t:th)t.join();};
 // light at a hit: from the map or from the corners of the triangle
 auto at=[&](int t,V p,float*o){if(kd[t]==0){V e1=P[t*3+1]-P[t*3],e2=P[t*3+2]-P[t*3],q=p-P[t*3];float d11=dot(e1,e1),d12=dot(e1,e2),d22=dot(e2,e2),a1=dot(q,e1),a2=dot(q,e2),D=d11*d22-d12*d12,w1=D>1e-14f?(a1*d22-a2*d12)/D:0,w2=D>1e-14f?(a2*d11-a1*d12)/D:0,w0=1-w1-w2;float u=0,w=0;const float ww[3]={w0,w1,w2};for(int k=0;k<3;k++)u+=uv[I[t*3+k]*2]*ww[k],w+=uv[I[t*3+k]*2+1]*ww[k];int x=max(0,min(S-1,(int)(u*S))),y=max(0,min(S-1,(int)(w*S)));for(int k=0;k<3;k++)o[k]=map[(size_t)y*S+x].v[k];}
  else for(int k=0;k<3;k++)o[k]=(ver[I[t*3]].v[k]+ver[I[t*3+1]].v[k]+ver[I[t*3+2]].v[k])/3;};
 for(int z=0;z<=Z;z++){each([&](int i){const Pt&w=W[i];V nn=w.n,f=w.f,o=w.p+f*.002f,tx=nz(fabsf(nn.y)>.9f?cr(nn,{1,0,0}):cr({0,1,0},nn)),ty=cr(nn,tx);unsigned h=(i*73856093u)^((z+1)*2654435769u);auto r=[&]{h^=h<<13;h^=h>>17;h^=h<<5;return(h&0xffffff)/16777216.f;};r();r();int hit;
   if(z==0)for(const Lt&l:L){float s=0;const int K=l.c==0?6:2;for(int k=0;k<K;k++){float jx=l.c==0?(k%3+r())/3*2-1:r()*2-1,jy=l.c==0?(k/3+r())/2*2-1:r()*2-1;V q=l.o+l.x*jx+l.y*jy,d=q-o;float m=len(d);d=d*(1/max(m,1e-5f));float cs=dot(d,nn)*(dot(d,f)>0),cl=l.c==0?fabsf(dot(d,l.n)):-dot(d,l.n);if(cs<=0||cl<=0)continue;
     // a window: what lies behind it counts, the sky, the sea or a piece of the ship
     if(l.c==0){if(dot(d,l.n)<=0)continue;float t=ray(o,d,80,0,&hit);if(t<m-.09f)continue;s+=(hit>=0?.12f:d.y>0?1.f:.25f+.3f*max(0.f,1+d.y*5))*cs*cl*l.a/(m*m+.08f*l.a)*.3183f;}
     else if(ray(o,d,m-.006f,0,&hit)>=m-.0061f)s+=cs*cl*l.a/max(m*m,.02f);}first[i].v[l.c]+=s/K;}
   float ph=r(),pr=r(),B[3]={0,0,0},q[3];int back=0,cnt=0;const int R_=z==Z?R*2:R;for(int k=0;k<R_;k++){float u=(k+pr)/R_,rr=sqrtf(u),an=6.2831853f*(k*.61803399f+ph);V d=tx*(rr*cosf(an))+ty*(rr*sinf(an))+nn*sqrtf(max(0.f,1-u));if(dot(d,f)<.005f)continue;cnt++;float l=ray(o,d,80,0,&hit);
    if(hit<0||kd[hit]==3)continue;if(dot(fn[hit],d)>0){if(l<.3f)back++;continue;}if(!z)continue;at(hit,o+d*l,q);for(int e=0;e<3;e++)B[e]+=q[e]*al[hit];}
   if(!cnt)cnt=1;if(back>cnt*.35f)buried[i]=1;for(int k=0;k<3;k++)now[i].v[k]=B[k]/cnt+first[i].v[k];});
  // back into the map; hidden places take the light of their neighbours
  for(int i=0;i<n;i++)(i<nT?map[W[i].id]:ver[W[i].id])=now[i];
  for(int k=0;k<14;k++){bool ch=false;vector<pair<int,Q3>>up;for(int i=0;i<nT;i++)if(buried[i]){int p=W[i].id,x=p%S,y=p/S;Q3 s{{0,0,0}};float m=0;for(int e=0;e<4;e++){int X=x+(e==0)-(e==1),Y=y+(e==2)-(e==3);if(X<0||Y<0||X>=S||Y>=S)continue;int j=Y*S+X;if(own[j]<0||map[j].v[0]<0)continue;bool bu=false;/* neighbour still hidden: */int lo=0,hi=nT-1;while(lo<hi){int md=(lo+hi)/2;W[md].id<j?lo=md+1:hi=md;}bu=buried[lo];if(bu)continue;for(int q=0;q<3;q++)s.v[q]+=map[j].v[q];m++;}if(m){for(float&q:s.v)q/=m;up.push_back({i,s});}}for(auto&u:up){map[W[u.first].id]=u.second;buried[u.first]=0;ch=true;}if(!ch)break;}
  double av[3]={0,0,0};for(int i=0;i<nT;i++)for(int k=0;k<3;k++)av[k]+=map[W[i].id].v[k];printf("pass %d: %.4f %.5f %.5f\n",z,av[0]/nT,av[1]/nT,av[2]/nT);fflush(stdout);fill(buried.begin(),buried.end(),0);}
 // smooth the grain: neighbours on the same surface, the closer in light the more they count
 {vector<int>at_((size_t)S*S,-1);for(int i=0;i<nT;i++)at_[W[i].id]=i;for(int st:{1,2,4,1}){vector<Q3>out(nT);each([&](int i){if(i>=nT)return;int p=W[i].id,x=p%S,y=p/S;Q3 s{{0,0,0}},c=map[p];float w=0;for(int dy=-2;dy<=2;dy++)for(int dx=-2;dx<=2;dx++){int X=x+dx*st,Y=y+dy*st;if(X<0||Y<0||X>=S||Y>=S)continue;int j=at_[Y*S+X];if(j<0||len(W[j].p-W[i].p)>.014f*st*4||fabsf(dot(W[j].p-W[i].p,W[i].n))>.006f*st||dot(W[j].n,W[i].n)<.95f)continue;const Q3&q=map[W[j].id];float e=0;for(int k=0;k<3;k++)e+=fabsf(sqrtf(q.v[k])-sqrtf(c.v[k]))/(.02f+.16f*sqrtf(c.v[k]));float g=exp(-(dx*dx+dy*dy)*.3f-e*e*.5f);for(int k=0;k<3;k++)s.v[k]+=q.v[k]*g;w+=g;}for(int k=0;k<3;k++)out[i].v[k]=s.v[k]/w;});for(int i=0;i<nT;i++)map[W[i].id]=out[i];}}
 // empty places next to a piece take its light, so the smaller copies of the map do not turn dark at the seams
 vector<char>full((size_t)S*S);for(int i=0;i<nT;i++)full[W[i].id]=1;for(int k=0;k<6;k++){vector<pair<int,Q3>>up;for(int y=0;y<S;y++)for(int x=0;x<S;x++){int p=y*S+x;if(full[p])continue;Q3 s{{0,0,0}};float m=0;for(int e=0;e<8;e++){static const int D[8][2]={{1,0},{-1,0},{0,1},{0,-1},{1,1},{-1,1},{1,-1},{-1,-1}};int X=x+D[e][0],Y=y+D[e][1];if(X<0||Y<0||X>=S||Y>=S||!full[Y*S+X])continue;for(int q=0;q<3;q++)s.v[q]+=map[Y*S+X].v[q];m++;}if(m){for(float&q:s.v)q/=m;up.push_back({p,s});}}for(auto&u:up)map[u.first]=u.second,full[u.first]=1;}
 // brightest usual value of each kind stands for 1
 float top[3];for(int k=0;k<3;k++){vector<float>q;for(int i=0;i<nT;i++)q.push_back(map[W[i].id].v[k]);nth_element(q.begin(),q.begin()+q.size()*.998,q.end());top[k]=q[q.size()*.998];}printf("scale %.4f %.5f %.5f\n",top[0],top[1],top[2]);{ofstream o("scale.txt");o<<top[0]<<" "<<top[1]<<" "<<top[2];}
 auto by=[&](float x,int k){return(unsigned char)lrintf(255*sqrtf(max(0.f,min(1.f,x/top[k]))));};vector<unsigned char>o((size_t)S*S*3),q(M*3);for(size_t i=0;i<map.size();i++)for(int k=0;k<3;k++)o[i*3+k]=by(map[i].v[k],k);for(int i=0;i<M;i++)for(int k=0;k<3;k++)q[i*3+k]=by(ver[i].v[k],k);
 ofstream("light.raw",ios::binary).write((char*)o.data(),o.size());ofstream("points.raw",ios::binary).write((char*)q.data(),q.size());}
