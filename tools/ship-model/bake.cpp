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
struct V{float x,y,z;};
V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};}
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}V cr(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}float len(V a){return sqrtf(dot(a,a));}V nz(V a){float l=len(a);return l>1e-12?a*(1/l):V{0,1,0};}
int T;vector<V>P,N;vector<float>uv,En;vector<int>grp,src,big,inn,tv;vector<string>names,mats;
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
struct Eg{V a,b,n1,n2;};vector<Eg>E;map<tuple<int,int,int>,vector<int>>H;const float C=1.;

// run in the folder written by assemble.py: bake size rays. Writes map.raw and own.raw (large plating) and vb.bin (4 bytes for every point of the rest:
// open sky, edge, close things, spare). Inside the bridge "open sky" is daylight that comes in through the windows and is passed on by walls and ceiling.
int main(int c,char**v){const int S=atoi(v[1]),Q=atoi(v[2]);auto rd=[](const char*f){ifstream i(f,ios::binary);string s((istreambuf_iterator<char>(i)),{});vector<float>r(s.size()/4);memcpy(r.data(),s.data(),s.size());return r;};auto ri=[&](const char*f){auto a=rd(f);vector<int>r(a.size());memcpy(r.data(),a.data(),a.size()*4);return r;};
 auto rl=[](const char*f){ifstream i(f);vector<string>r;string l;while(getline(i,l))if(!l.empty())r.push_back(l);return r;};names=rl("names.txt");mats=rl("mats.txt");
 auto a=rd("P.bin"),b=rd("N.bin"),uu=rd("uv.bin"),ee=rd("E.bin");tv=ri("I.bin");auto tn=ri("tn.bin"),tm=ri("tm.bin"),tk=ri("tk.bin");T=tv.size()/3;const int M=a.size()/3;
 for(int i=0;i<T*3;i++){int j=tv[i];P.push_back({a[j*3],a[j*3+1],a[j*3+2]});N.push_back(nz({b[j*3],b[j*3+1],b[j*3+2]}));uv.push_back(uu[j*2]);uv.push_back(uu[j*2+1]);En.push_back(ee[j]);}
 for(int t=0;t<T;t++){const string&n=names[tn[t]],&m=mats[tm[t]];grp.push_back(m=="window"||m=="window_in"||m=="decal"||m.rfind("flag",0)==0);src.push_back(m=="louvre_dark"||n=="vents"||n=="fairlead_slots"||n=="side_doors"||n=="intake_grilles");big.push_back(tk[t]==0);inn.push_back(m=="interior");}
 for(int i=0;i<T;i++)ix.push_back(i);B.reserve(T*2);build(0,T);vector<V>fn(T);for(int t=0;t<T;t++)fn[t]=nz(cr(P[t*3+1]-P[t*3],P[t*3+2]-P[t*3]));
 // edges: sides of triangles whose two ends are marked as edge by the modelling program
 for(int t=0;t<T;t++)if(big[t])for(int k=0;k<3;k++){int i=t*3+k,j=t*3+(k+1)%3;if(En[i]<.5f||En[j]<.5f)continue;V A=P[i],Bb=P[j];if(len(A-Bb)<1e-4)continue;int id=E.size();E.push_back({A,Bb,fn[t],fn[t]});V lo=tmin(A,Bb),hi=tmax(A,Bb);float R=.32;for(int x=floorf(lo.x-R);x<=floorf(hi.x+R);x++)for(int y=floorf(lo.y-R);y<=floorf(hi.y+R);y++)for(int z=floorf(lo.z-R);z<=floorf(hi.z+R);z++)H[{x,y,z}].push_back(id);}
 printf("triangles %d marked edges %zu\n",T,E.size());fflush(stdout);
 // ---- points of the small parts
 {vector<float>ao(M,-1),cl(M,0);vector<int>any(M,-1);for(int t=0;t<T;t++)for(int k=0;k<3;k++){int j=tv[t*3+k];if(any[j]<0||len(cr(P[t*3+1]-P[t*3],P[t*3+2]-P[t*3]))>len(cr(P[any[j]*3+1]-P[any[j]*3],P[any[j]*3+2]-P[any[j]*3])))any[j]=t;}
  vector<float>Lt(T,0),Ln(T,0);const int Qv=96;
  auto bakeV=[&](int pass){atomic<int>nx{0};auto w=[&]{int j0;while((j0=nx.fetch_add(512))<M)for(int j=j0;j<min(M,j0+512);j++){int t=any[j];if(t<0||big[t]||grp[t]||(pass>0&&!inn[t]))continue;V p={a[j*3],a[j*3+1],a[j*3+2]},n=nz({b[j*3],b[j*3+1],b[j*3+2]}),f=fn[t],ce=(P[t*3]+P[t*3+1]+P[t*3+2])*(1/3.f);if(dot(n,f)<.2f)n=f;V dd=ce-p;float dl=len(dd);p=p+dd*(min(.02f,dl*.25f)/max(dl,1e-6f));
     V tx=nz(fabsf(n.y)>.9f?cr(n,{1,0,0}):cr({0,1,0},n)),ty=cr(n,tx),o=p+f*.004f;unsigned h=(j*73856093u)^2654435769u;auto R=[&]{h^=h<<13;h^=h>>17;h^=h<<5;return(h&0xffffff)/16777216.f;};float ph=R(),pr=R(),wide=0,near=0,lit=0;int hit,back=0,cnt=0;
     for(int i=0;i<Qv;i++){float u=(i+pr)/Qv,r=sqrtf(u),an=6.2831853f*(i*.61803399f+ph);V d=tx*(r*cosf(an))+ty*(r*sinf(an))+n*sqrtf(max(0.f,1-u));if(dot(d,f)<.01f)continue;cnt++;float l=ray(o,d,inn[t]?60:9,0,&hit);if(hit>=0){if(dot(fn[hit],d)>0)back++;if(l<9){float k=1-l/9;wide+=k*k*.35f+k*.65f;}if(l<.5f)near+=1-l/.5f;if(inn[t])lit+=Lt[hit]*.52f;}else lit+=1;}
     if(cnt&&back>cnt*.4f){ao[j]=-1;continue;}if(!cnt)continue;ao[j]=inn[t]?lit/cnt:1-wide/Qv;cl[j]=min(1.f,near/Qv*1.6f);}};
   vector<thread>th;for(int i=0;i<4;i++)th.emplace_back(w);for(auto&t:th)t.join();};
  for(int pass=0;pass<5;pass++){bakeV(pass);// points sunk in another part take the value of their neighbours
   for(int k=0;k<40;k++){vector<float>s(M,0),n(M,0),q(M,0);bool ch=false;for(int t=0;t<T;t++)for(int e=0;e<3;e++){int i=tv[t*3+e],j=tv[t*3+(e+1)%3];if(ao[i]>=0&&ao[j]<0)s[j]+=ao[i],q[j]+=cl[i],n[j]++;if(ao[j]>=0&&ao[i]<0)s[i]+=ao[j],q[i]+=cl[j],n[i]++;}for(int j=0;j<M;j++)if(ao[j]<0&&n[j]>0)ao[j]=s[j]/n[j],cl[j]=max(.35f,q[j]/n[j]),ch=true;if(!ch)break;}
   for(int t=0;t<T;t++)if(inn[t]){Lt[t]=0;for(int k=0;k<3;k++)Lt[t]+=max(0.f,ao[tv[t*3+k]])/3;}}
  float mx=0,av=0;int nn=0;for(int t=0;t<T;t++)if(inn[t])mx=max(mx,Lt[t]),av+=Lt[t],nn++;printf("inside: mean light %.3f most %.3f\n",av/max(nn,1),mx);
  vector<unsigned char>o(M*4,0);for(int j=0;j<M;j++){int t=any[j];bool in=t>=0&&inn[t];float x=ao[j]<0?(in?.02f:1.f):ao[j];o[j*4]=lrintf(255*min(1.f,in?sqrtf(x):x));o[j*4+1]=lrintf(255*max(0.f,min(1.f,ee[j])));o[j*4+2]=lrintf(255*cl[j]);}ofstream("vb.bin",ios::binary).write((char*)o.data(),o.size());printf("points done\n");fflush(stdout);if(Q<1)return 0;}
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
