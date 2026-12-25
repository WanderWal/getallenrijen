// Run: g++ -O3 -std=c++17 -pthread meer-cirkels.cpp -o meer-cirkels && ./meer-cirkels seconds X N circles middle [X N circles middle ...]   "open" = not found, no proof.
// c circles of m places turning together, f balls in the middle: search start rows so every pair occurs exactly once.
#include <algorithm>
#include <atomic>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <functional>
#include <map>
#include <mutex>
#include <random>
#include <set>
#include <thread>
#include <vector>
using namespace std;typedef vector<int> R;
struct P{int N,X,m,c,f;vector<R>o;vector<int>sz;int tot=0;
 P(int N,int X,int m,int c,int f):N(N),X(X),m(m),c(c),f(f),o(N,R(N,-1)){map<array<int,3>,int>id;for(int a=0;a<N;a++)for(int b=a+1;b<N;b++){array<int,3>q;int n=m*c;if(b>=n)q={a/m,-1,0};else{int i=a/m,j=b/m,d=((b-a)%m+m)%m;d=((b%m-a%m)+m)%m;if(i==j)d=min(d,m-d);q={i,j,d};}auto it=id.find(q);int z;if(it==id.end()){z=id[q]=sz.size();sz.push_back(0);}else z=it->second;sz[z]++;tot++;o[a][b]=o[b][a]=z;}}
 int sh(int x,int d){return x>=m*c?x:x/m*m+(x%m+d)%m;}};
struct B{R r;R q;int w;};
int main(int ac,char**av){double T=atof(av[1]);struct J{int X,N,c,f;};vector<J>j;for(int i=2;i+3<ac;i+=4)j.push_back({atoi(av[i]),atoi(av[i+1]),atoi(av[i+2]),atoi(av[i+3])});
 atomic<int>nx{0};mutex mu;vector<thread>t;for(int w=0;w<7;w++)t.emplace_back([&]{int k;while((k=nx++)<(int)j.size()){auto a=j[k];int m=(a.N-a.f)/a.c;P p(a.N,a.X,m,a.c,a.f);mt19937 g(k*77+5);auto end=chrono::steady_clock::now()+chrono::milliseconds(long(T*1000));
  auto maak=[&](R r,B&b){sort(r.begin(),r.end());int st=0;for(int d=0;d<m;d++){R s;for(int x:r)s.push_back(p.sh(x,d));sort(s.begin(),s.end());if(s==r)st++;}set<int>q;for(int i=0;i<a.X;i++)for(int l=i+1;l<a.X;l++)q.insert(p.o[r[i]][r[l]]);int w=0;for(int z:q)w+=p.sz[z];b.r=r;b.q=R(q.begin(),q.end());b.w=w;return w==m/st*a.X*(a.X-1)/2;};
  vector<B>kort;for(int d=2;d<=a.X;d++)if(m%d==0)for(int mid=0;mid<=a.f;mid++)if((a.X-mid)%d==0){int tt=(a.X-mid)/d;if(tt>a.c)continue;R rings;function<void(int)>rec=[&](int s){if((int)rings.size()==tt){int h=m/d;long opt=1;for(int i=1;i<tt;i++)opt*=h;if(opt>200000)return;for(long z=0;z<opt;z++){long y=z;R r;for(int i=0;i<tt;i++){int of=i?y%h:0;if(i)y/=h;for(int e=0;e<d;e++)r.push_back(rings[i]*m+(of+e*h)%m);}if(mid)r.push_back(a.N-1);B b;if(maak(r,b))kort.push_back(b);}return;}for(int s2=s;s2<a.c;s2++){rings.push_back(s2);rec(s2+1);rings.pop_back();}};rec(0);}
  vector<B>uit;bool ja=false;long it=0;R own;vector<B>bl;vector<char>lv;int cov=0,best=0;
  auto start=[&]{own.assign(p.sz.size(),-1);bl.clear();lv.clear();cov=0;};start();
  auto del=[&](int id){for(int z:bl[id].q)own[z]=-1;lv[id]=0;cov-=bl[id].w;};auto add=[&](const B&b){int id=bl.size();for(int i=0;i<(int)bl.size();i++)if(!lv[i]){id=i;break;}if(id==(int)bl.size()){bl.push_back(b);lv.push_back(1);}else{bl[id]=b;lv[id]=1;}for(int z:b.q)own[z]=id;cov+=b.w;};
  long since=0;
  while(1){if((++it&255)==0&&chrono::steady_clock::now()>end)break;if(++since>400000){start();best=0;since=0;}
   B b;if(kort.size()&&g()%8==0){b=kort[g()%kort.size()];}
   else{int x=g()%a.N;R nb;for(int y=0;y<a.N;y++)if(y!=x&&own[p.o[x][y]]<0)nb.push_back(y);if(nb.empty())continue;R s={x,nb[g()%nb.size()]};R used={p.o[s[0]][s[1]]};int c=-1;bool pure=g()%4;while((int)s.size()<a.X){R F,H;for(int y=0;y<a.N;y++){int cc=c;bool ok=true;size_t u0=used.size();for(int z:s){if(z==y){ok=false;break;}int q=p.o[z][y];if(p.sz[q]!=m||find(used.begin(),used.end(),q)!=used.end()){ok=false;break;}int o=own[q];if(o>=0){if(cc<0)cc=o;else if(cc!=o){ok=false;break;}}used.push_back(q);}used.resize(u0);if(ok)(cc==c&&all_of(s.begin(),s.end(),[&](int z){return own[p.o[z][y]]<0;})?F:H).push_back(y);}
     int y;if(F.size()&&(H.empty()||pure||g()%2))y=F[g()%F.size()];else if(H.size())y=H[g()%H.size()];else break;for(int z:s){int q=p.o[z][y];used.push_back(q);if(own[q]>=0)c=own[q];}s.push_back(y);}
    if((int)s.size()<a.X||!maak(s,b))continue;}
   set<int>cf;for(int z:b.q)if(own[z]>=0)cf.insert(own[z]);int los=0;for(int i:cf)los+=bl[i].w;if(los>b.w&&g()%300)continue;for(int i:cf)del(i);add(b);if(cov>best){best=cov;since=0;}if(cov==p.tot){ja=true;break;}}
  lock_guard<mutex>l(mu);printf("%d %d %d %d %s %d/%d",a.X,a.N,a.c,a.f,ja?"ja":"open",best,p.tot);if(ja)for(size_t i=0;i<bl.size();i++)if(lv[i]){printf(" |");for(int x:bl[i].r)printf(" %d",x+1);}printf("\n");fflush(stdout);}});for(auto&x:t)x.join();}
