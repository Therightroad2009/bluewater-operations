// Surface map of the ship: R wide shading of corners, G distance to outer edges, B close contact shading, A rain and drain runs below fittings.
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <string>
#include <algorithm>
#include <thread>
#include <atomic>
#include <map>
#include <tuple>
#include <fstream>
#include <sstream>
#include <cstring>
#include <array>
using namespace std;inline float smooth(float l){return l<.02f?1.f:0.f;}
#include "rays.h"
int T;vector<V>N;vector<float>uv,En;vector<int>src,big,tv;vector<string>names,mats;
struct Eg{V a,b,n1,n2;};vector<Eg>E;map<tuple<int,int,int>,vector<int>>H;const float C=1.;

// run in the folder written by assemble.py: bake size rays. Writes map.raw and own.raw (large plating) and vb.bin (4 bytes for every point of the rest:
// open sky, edge, close things, spare).
int main(int c,char**v){const int S=atoi(v[1]),Q=atoi(v[2]);auto rd=[](const char*f){ifstream i(f,ios::binary);string s((istreambuf_iterator<char>(i)),{});vector<float>r(s.size()/4);memcpy(r.data(),s.data(),s.size());return r;};auto ri=[&](const char*f){auto a=rd(f);vector<int>r(a.size());memcpy(r.data(),a.data(),a.size()*4);return r;};
 auto rl=[](const char*f){ifstream i(f);vector<string>r;string l;while(getline(i,l))if(!l.empty())r.push_back(l);return r;};names=rl("names.txt");mats=rl("mats.txt");
 auto a=rd("P.bin"),b=rd("N.bin"),uu=rd("uv.bin"),ee=rd("E.bin");tv=ri("I.bin");auto tn=ri("tn.bin"),tm=ri("tm.bin"),tk=ri("tk.bin");T=tv.size()/3;const int M=a.size()/3;
 for(int i=0;i<T*3;i++){int j=tv[i];P.push_back({a[j*3],a[j*3+1],a[j*3+2]});N.push_back(nz({b[j*3],b[j*3+1],b[j*3+2]}));uv.push_back(uu[j*2]);uv.push_back(uu[j*2+1]);En.push_back(ee[j]);}
 for(int t=0;t<T;t++){const string&n=names[tn[t]],&m=mats[tm[t]];grp.push_back(m=="window"||m=="window_in"||m=="decal"||m.rfind("flag",0)==0);src.push_back(m=="louvre_dark"||n=="vents"||n=="fairlead_slots"||n=="side_doors"||n=="intake_grilles");big.push_back(tk[t]==0);}
 for(int i=0;i<T;i++)ix.push_back(i);B.reserve(T*2);build(0,T);vector<V>fn(T);for(int t=0;t<T;t++)fn[t]=nz(cr(P[t*3+1]-P[t*3],P[t*3+2]-P[t*3]));
 // edges: sides of triangles whose two ends are marked as edge by the modelling program
 for(int t=0;t<T;t++)if(big[t])for(int k=0;k<3;k++){int i=t*3+k,j=t*3+(k+1)%3;if(En[i]<.5f||En[j]<.5f)continue;V A=P[i],Bb=P[j];if(len(A-Bb)<1e-4)continue;int id=E.size();E.push_back({A,Bb,fn[t],fn[t]});V lo=tmin(A,Bb),hi=tmax(A,Bb);float R=.32;for(int x=floorf(lo.x-R);x<=floorf(hi.x+R);x++)for(int y=floorf(lo.y-R);y<=floorf(hi.y+R);y++)for(int z=floorf(lo.z-R);z<=floorf(hi.z+R);z++)H[{x,y,z}].push_back(id);}
 printf("triangles %d marked edges %zu\n",T,E.size());fflush(stdout);
 // ---- points of the small parts
 {vector<float>ao(M,-1),cl(M,0);vector<int>any(M,-1);for(int t=0;t<T;t++)for(int k=0;k<3;k++){int j=tv[t*3+k];if(any[j]<0||len(cr(P[t*3+1]-P[t*3],P[t*3+2]-P[t*3]))>len(cr(P[any[j]*3+1]-P[any[j]*3],P[any[j]*3+2]-P[any[j]*3])))any[j]=t;}
  const int Qv=96;
  auto bakeV=[&]{atomic<int>nx{0};auto w=[&]{int j0;while((j0=nx.fetch_add(512))<M)for(int j=j0;j<min(M,j0+512);j++){int t=any[j];if(t<0||big[t]||grp[t])continue;V p={a[j*3],a[j*3+1],a[j*3+2]},n=nz({b[j*3],b[j*3+1],b[j*3+2]}),f=fn[t],ce=(P[t*3]+P[t*3+1]+P[t*3+2])*(1/3.f);if(dot(n,f)<.2f)n=f;V dd=ce-p;float dl=len(dd);p=p+dd*(min(.02f,dl*.25f)/max(dl,1e-6f));
     V tx=nz(fabsf(n.y)>.9f?cr(n,{1,0,0}):cr({0,1,0},n)),ty=cr(n,tx),o=p+f*.004f;unsigned h=(j*73856093u)^2654435769u;auto R=[&]{h^=h<<13;h^=h>>17;h^=h<<5;return(h&0xffffff)/16777216.f;};float ph=R(),pr=R(),wide=0,near=0;int hit,back=0,cnt=0;
     for(int i=0;i<Qv;i++){float u=(i+pr)/Qv,r=sqrtf(u),an=6.2831853f*(i*.61803399f+ph);V d=tx*(r*cosf(an))+ty*(r*sinf(an))+n*sqrtf(max(0.f,1-u));if(dot(d,f)<.01f)continue;cnt++;float l=ray(o,d,9,0,&hit);if(hit>=0){if(dot(fn[hit],d)>0)back++;if(l<9){float k=1-l/9;wide+=k*k*.35f+k*.65f;}if(l<.5f)near+=1-l/.5f;}}
     if(cnt&&back>cnt*.4f){ao[j]=-1;continue;}if(!cnt)continue;ao[j]=1-wide/Qv;cl[j]=min(1.f,near/Qv*1.6f);}};
   vector<thread>th;for(int i=0;i<4;i++)th.emplace_back(w);for(auto&t:th)t.join();};
  bakeV();// points sunk in another part take the value of their neighbours
   for(int k=0;k<40;k++){vector<float>s(M,0),n(M,0),q(M,0);bool ch=false;for(int t=0;t<T;t++)for(int e=0;e<3;e++){int i=tv[t*3+e],j=tv[t*3+(e+1)%3];if(ao[i]>=0&&ao[j]<0)s[j]+=ao[i],q[j]+=cl[i],n[j]++;if(ao[j]>=0&&ao[i]<0)s[i]+=ao[j],q[i]+=cl[j],n[i]++;}for(int j=0;j<M;j++)if(ao[j]<0&&n[j]>0)ao[j]=s[j]/n[j],cl[j]=max(.35f,q[j]/n[j]),ch=true;if(!ch)break;}
  vector<unsigned char>o(M*4,0);for(int j=0;j<M;j++){float x=ao[j]<0?1.f:ao[j];o[j*4]=lrintf(255*min(1.f,x));o[j*4+1]=lrintf(255*max(0.f,min(1.f,ee[j])));o[j*4+2]=lrintf(255*cl[j]);}ofstream("vb.bin",ios::binary).write((char*)o.data(),o.size());printf("points done\n");fflush(stdout);if(Q<1)return 0;}
 vector<unsigned char>O((size_t)S*S*4,0);vector<int>own((size_t)S*S,-1);atomic<int>nx{0};
 // which texel belongs to which triangle, with a small margin
 vector<vector<int>>rows(S);for(int t=0;t<T;t++){if(!big[t])continue;float y0=1e9,y1=-1e9;for(int k=0;k<3;k++){float y=uv[(t*3+k)*2+1]*S;y0=min(y0,y);y1=max(y1,y);}for(int y=max(0,(int)floorf(y0-1.5f));y<=min(S-1,(int)ceilf(y1+1.5f));y++)rows[y].push_back(t);}
 auto work=[&]{int y;while((y=nx++)<S){vector<float>bd(S,1e9);vector<int>bt(S,-1);vector<array<float,3>>bc(S);
   for(int t:rows[y]){float*q=&uv[t*6];float ax=q[0]*S,ay=q[1]*S,bx=q[2]*S,by=q[3]*S,cx=q[4]*S,cy=q[5]*S,D=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(fabsf(D)<1e-9)continue;int x0=max(0,(int)floorf(min({ax,bx,cx})-1.5f)),x1=min(S-1,(int)ceilf(max({ax,bx,cx})+1.5f));
    for(int x=x0;x<=x1;x++){float px=x+.5f,py=y+.5f,w1=((px-ax)*(cy-ay)-(cx-ax)*(py-ay))/D,w2=((bx-ax)*(py-ay)-(px-ax)*(by-ay))/D,w0=1-w1-w2;float d=0;if(w0<0||w1<0||w2<0){// nearest point on the triangle
       d=1e9;float X[3]={ax,bx,cx},Y[3]={ay,by,cy},W[3]={0,0,0};for(int k=0;k<3;k++){int j=(k+1)%3;float ex=X[j]-X[k],ey=Y[j]-Y[k],l=ex*ex+ey*ey,s=l>0?max(0.f,min(1.f,((px-X[k])*ex+(py-Y[k])*ey)/l)):0,qx=X[k]+ex*s-px,qy=Y[k]+ey*s-py,dd=sqrtf(qx*qx+qy*qy);if(dd<d){d=dd;W[k]=1-s;W[j]=s;W[(k+2)%3]=0;}}w0=W[0];w1=W[1];w2=W[2];}
      if(d<bd[x]&&d<1.6f){bd[x]=d;bt[x]=t;bc[x]={w0,w1,w2};}}}
   for(int x=0;x<S;x++){int t=bt[x];if(t<0)continue;auto w=bc[x];// keep the start point just inside
    float in=.02f;for(auto&q:w)q=q*(1-in)+in/3;V p=P[t*3]*w[0]+P[t*3+1]*w[1]+P[t*3+2]*w[2],n=nz(N[t*3]*w[0]+N[t*3+1]*w[1]+N[t*3+2]*w[2]),f=fn[t];if(dot(n,f)<.2f)n=f;own[(size_t)y*S+x]=t;
    V tx=nz(fabsf(n.y)>.9f?cr(n,{1,0,0}):cr({0,1,0},n)),ty=cr(n,tx),o=p+f*.006f;unsigned h=(x*73856093u)^(y*19349663u);auto R=[&]{h^=h<<13;h^=h>>17;h^=h<<5;return(h&0xffffff)/16777216.f;};float ph=R(),pr=R(),wide=0,near=0;int g=0,hit;
    for(int i=0;i<Q;i++){float u=(i+pr)/Q,r=sqrtf(u),a=6.2831853f*(i*.61803399f+ph);V d=tx*(r*cosf(a))+ty*(r*sinf(a))+n*sqrtf(max(0.f,1-u));if(dot(d,f)<.01f)continue;float l=ray(o,d,9,g,&hit);if(hit>=0){float k=1-l/9;wide+=k*k*.35f+k*.65f;if(l<.5f)near+=1-l/.5f;}}
    float ed=1e9;auto it=H.find({(int)floorf(p.x),(int)floorf(p.y),(int)floorf(p.z)});if(it!=H.end())for(int e:it->second){const Eg&s=E[e];if(max(dot(s.n1,f),dot(s.n2,f))<.97f)continue;V ab=s.b-s.a,q=p-s.a;float k=max(0.f,min(1.f,dot(q,ab)/dot(ab,ab)));V r=q-ab*k;if(fabsf(dot(r,f))>.03f)continue;ed=min(ed,len(r));}
    // runs: look up along the surface for a louvre, door frame or fitting
    float run=0;if(fabsf(f.y)<.6f){V up=nz(V{0,1,0}-f*f.y);for(int k=0;k<4;k++){V side=cr(f,up);V o2=p+f*(.012f+.03f*k)+side*((R()-.5f)*.03f);float l=ray(o2,up,6,0,&hit);if(hit>=0){float w=src[hit]?1.f:.3f;run+=w*.25f*powf(1-l/6,1.6f)*(1-smooth(l));}}}
    unsigned char*z=&O[((size_t)y*S+x)*4];z[0]=lrintf(255*(1-wide/Q));z[1]=lrintf(255*max(0.f,1-ed/.3f));z[2]=lrintf(255*min(1.f,near/Q*1.6f));z[3]=lrintf(255*min(1.f,run));}
  }};
 vector<thread>th;for(int i=0;i<4;i++)th.emplace_back(work);for(auto&t:th)t.join();
 ofstream("map.raw",ios::binary).write((char*)O.data(),O.size());ofstream("own.raw",ios::binary).write((char*)own.data(),own.size()*4);}
