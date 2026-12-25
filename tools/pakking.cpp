// Largest found lists of k-rows from 1..v with no pair twice.  
// Run: g++ -O3 -march=native -std=c++17 -pthread pakking.cpp -o pakking && ./pakking 10   (seconds per case; ~12 min on 16 threads)
// Input covers.txt: per case a line "N X minimum rows" and then the rows. Optional seed.txt: "N X rows" and then the rows. Output pak.txt.
#include <bits/stdc++.h>
#include <thread>
#include <atomic>
#include <mutex>
using namespace std; typedef vector<int> Row; typedef vector<Row> Rows; typedef mt19937_64 Rng;
int ub[100][11],lowc[100][11]; Rows best[100][11], cov[100][11]; mutex mx[100][11];
double now(){return chrono::duration<double>(chrono::steady_clock::now().time_since_epoch()).count();}
bool valid(int v,int k,const Rows&b){vector<char>s(10000);for(auto&r:b){if((int)r.size()!=k)return false;for(int i=0;i<k;i++){if(r[i]<0||r[i]>=v)return false;for(int j=i+1;j<k;j++){int a=min(r[i],r[j]),c=max(r[i],r[j]);if(a==c||s[a*100+c]++)return false;}}}return true;}
void offer(int v,int k,const Rows&b){lock_guard<mutex>g(mx[v][k]);if(b.size()>best[v][k].size()){if(!valid(v,k,b)){fprintf(stderr,"INVALID %d %d\n",v,k);abort();}best[v][k]=b;}}
struct S{int v,k;vector<vector<int>>cls;int nc=0;vector<int>own;Rows bl;vector<int>freeId;int cnt=0;vector<char>live;Rng&g;
 S(int v,int k,Rng&g):v(v),k(k),cls(v,vector<int>(v,-1)),g(g){}
 void trivial(){for(int a=0;a<v;a++)for(int b=a+1;b<v;b++)cls[a][b]=cls[b][a]=nc++;own.assign(nc,-1);}
 void sym(int m,int c){map<array<int,3>,int>id;int n=m*c;for(int a=0;a<v;a++)for(int b=a+1;b<v;b++){array<int,3>q;if(a>=n)continue;int i=a/m,x=a%m;if(b>=n)q={i,-1,b};else{int j=b/m,y=b%m;int d=((y-x)%m+m)%m;if(i==j){d=min(d,m-d);if(2*d==m)continue;}q={i,j,d};}
   auto it=id.find(q);int z=it==id.end()?(id[q]=nc++):it->second;cls[a][b]=cls[b][a]=z;}own.assign(nc,-1);}
 void add(const Row&r){int id;if(freeId.size()){id=freeId.back();freeId.pop_back();bl[id]=r;live[id]=1;}else{id=bl.size();bl.push_back(r);live.push_back(1);}for(int i=0;i<k;i++)for(int j=i+1;j<k;j++)own[cls[r[i]][r[j]]]=id;cnt++;}
 void del(int id){auto&r=bl[id];for(int i=0;i<k;i++)for(int j=i+1;j<k;j++)own[cls[r[i]][r[j]]]=-1;live[id]=0;freeId.push_back(id);cnt--;}
 Rows rows(){Rows o;for(size_t i=0;i<bl.size();i++)if(live[i])o.push_back(bl[i]);return o;}
 bool step(){Row s;int c=-1;vector<int>conf(v,-1);vector<int>used;
  int x=g()%v,t=0;vector<int>nb;for(;t<v;t++,x=(x+1)%v){nb.clear();for(int y=0;y<v;y++)if(y!=x&&cls[x][y]>=0&&own[cls[x][y]]<0)nb.push_back(y);if(nb.size())break;}if(t==v)return false;
  auto put=[&](int z){for(int w:s)used.push_back(cls[w][z]);s.push_back(z);for(int y=0;y<v;y++){if(conf[y]==-2)continue;if(y==z||cls[z][y]<0){conf[y]=-2;continue;}int o=own[cls[z][y]];if(o>=0){if(conf[y]==-1)conf[y]=o;else if(conf[y]!=o)conf[y]=-2;}if(c>=0&&conf[y]>=0&&conf[y]!=c)conf[y]=-2;}};
  put(x);put(nb[g()%nb.size()]);bool pure=g()%4!=0;
  while((int)s.size()<k){vector<int>f,h;for(int y=0;y<v;y++){if(conf[y]==-2)continue;bool ok=true;int n=used.size();vector<int>&u=used;for(int w:s){int q=cls[w][y];for(int i=0;i<(int)u.size();i++)if(u[i]==q){ok=false;break;}if(!ok)break;u.push_back(q);}u.resize(n);if(!ok)continue;(conf[y]==-1?f:h).push_back(y);}
   int y;if(f.size()&&(h.empty()||pure||g()%2))y=f[g()%f.size()];else if(h.size())y=h[g()%h.size()];else return true;
   if(conf[y]>=0&&c<0)c=conf[y];put(y);}
  if(c>=0)del(c);add(s);return true;}
 Rows run(double T,int target){double e=now()+T;Rows b=rows();int bc=cnt;long it=0;while(bc<target){if((++it&127)==0&&now()>e)break;if(!step())break;if(cnt>bc){bc=cnt;b=rows();}}return b;}
};
Rows polish(int v,int k,const Rows&st,double T,Rng&g){S s(v,k,g);s.trivial();for(auto&r:st)s.add(r);return s.run(T,ub[v][k]);}
template<class F>void par(int n,F f){atomic<int>i{0};vector<thread>t;for(unsigned w=0;w<thread::hardware_concurrency();w++)t.emplace_back([&]{int j;while((j=i++)<n)f(j);});for(auto&x:t)x.join();}
// finite plane of order q
Rows plane(int q){int p=q==4||q==8?2:q==9?3:q,n=p==q?1:q==8?3:2;auto mul=[&](int a,int b){if(n==1)return a*b%q;vector<int>A,B,R(2*n);for(int i=0;i<n;i++){A.push_back(a%p);a/=p;B.push_back(b%p);b/=p;}for(int i=0;i<n;i++)for(int j=0;j<n;j++)R[i+j]=(R[i+j]+A[i]*B[j])%p;
   vector<int>red=q==4?vector<int>{1,1}:q==8?vector<int>{1,1,0}:vector<int>{1,2}; // x^n = red (x^2+x+2 over F3 -> x^2=2x+1)
   for(int i=2*n-1;i>=n;i--){for(int j=0;j<n;j++)R[i-n+j]=(R[i-n+j]+R[i]*red[j])%p;R[i]=0;}int r=0;for(int i=n-1;i>=0;i--)r=r*p+R[i];return r;};
 auto addf=[&](int a,int b){int r=0,m=1;for(int i=0;i<n;i++){r+=(a%p+b%p)%p*m;m*=p;a/=p;b/=p;}return r;};
 Rows L;for(int m=0;m<q;m++)for(int b=0;b<q;b++){Row r;for(int x=0;x<q;x++)r.push_back(x*q+addf(mul(m,x),b));r.push_back(q*q+m);L.push_back(r);}
 for(int x=0;x<q;x++){Row r;for(int y=0;y<q;y++)r.push_back(x*q+y);r.push_back(q*q+q);L.push_back(r);}Row r;for(int i=0;i<=q;i++)r.push_back(q*q+i);L.push_back(r);return L;}
void planes(int k,int q,Rng&g){Rows L=plane(q);int N=q*q+q+1;vector<vector<int>>th(N);for(size_t i=0;i<L.size();i++)for(int x:L[i])th[x].push_back(i);
 auto D=[&](int m){return m<k?0:m==k?1:(int)best[m][k].size();};
 vector<int>sz(L.size(),q+1);vector<char>al(N,1);double mix=(g()%100)/25.0,noise=(g()%3)*0.7;
 for(int v=N;v>=k;v--){if(v<100){int tot=0;for(int s:sz)tot+=D(s);if(tot>(int)best[v][k].size()){vector<int>nm(N,-1);int c=0;for(int i=0;i<N;i++)if(al[i])nm[i]=c++;Rows o;for(auto&l:L){Row z;for(int x:l)if(al[x])z.push_back(nm[x]);if((int)z.size()==k)o.push_back(z);else if((int)z.size()>k)for(auto&b:best[z.size()][k]){Row w;for(int y:b)w.push_back(z[y]);o.push_back(w);}}offer(v,k,o);}}
  double bc=1e18;int bp=-1;for(int p=0;p<N;p++)if(al[p]){double c=0;for(int l:th[p]){c+=(D(sz[l])-D(sz[l]-1))*10;double r=q+1-sz[l];c-=mix*r*r/(q+1);}c+=noise*(g()%1000)/1000.0+(g()%1000)*1e-6;if(c<bc){bc=c;bp=p;}}al[bp]=0;for(int l:th[bp])sz[l]--;}}
int main(int ac,char**av){double T=atof(av[1]);int V,K,lo,n;ifstream in("covers.txt");while(in>>V>>K>>lo>>n){lowc[V][K]=lo;Rows b(n,Row(K));for(auto&r:b)for(int&x:r){in>>x;x--;}cov[V][K]=b;}
 for(int k=3;k<=10;k++){ub[k][k]=1;best[k][k]={Row(k)};iota(best[k][k][0].begin(),best[k][k][0].end(),0);
  for(int v=k+1;v<100;v++){int r=(v-1)/(k-1),J=v*r/k;if((v-1)%(k-1)==0&&v*r%k)J--;if(J*k*(k-1)==v*(v-1)&&lowc[v][k]>J)J--;J=min(J,v*ub[v-1][k]/(v-k));
   while(J>0){int q=J*k/v,t=J*k%v;if(v*q*(q-1)/2+q*t<=J*(J-1)/2)break;J--;}ub[v][k]=J;}}
 {ifstream f("seed.txt");int v,k,n;while(f>>v>>k>>n){Rows b(n,Row(k));for(auto&r:b)for(int&x:r){f>>x;x--;}offer(v,k,b);}}
 vector<array<int,2>>J;for(int v=99;v>3;v--)for(int k=3;k<=10;k++)if(v>k)J.push_back({v,k});
 par(J.size(),[&](int i){int v=J[i][0],k=J[i][1];Rng g(i*7919+1);
  if((int)cov[v][k].size()*k*(k-1)==v*(v-1)){offer(v,k,cov[v][k]);return;}
  {Rows c=cov[v][k];shuffle(c.begin(),c.end(),g);S s(v,k,g);s.trivial();for(auto&r:c){bool ok=true;for(int a:r)for(int b:r)if(a<b&&s.own[s.cls[a][b]]>=0)ok=false;if(ok)s.add(r);}offer(v,k,s.run(T/4,ub[v][k]));}
  offer(v,k,polish(v,k,{},T/2,g));
  vector<array<int,2>>sy;for(int f=0;f<=k&&f<v;f++)for(int m=3;m<=v-f;m++)if((v-f)%m==0&&(m>=v/8||m<=7))sy.push_back({m,(v-f)/m});
  for(auto&q:sy){if((int)best[v][k].size()>=ub[v][k])break;S s(v,k,g);s.sym(q[0],q[1]);int m=q[0],n=m*q[1];Rows b=s.run(T/sy.size(),1<<30),o;for(auto&r:b)for(int d=0;d<m;d++){Row z;for(int x:r)z.push_back(x>=n?x:x/m*m+(x%m+d)%m);o.push_back(z);}offer(v,k,polish(v,k,o,T/sy.size()/2,g));}
 });
 auto sum=[&](const char*w){long s=0,u=0,e=0;for(auto&j:J){s+=best[j[0]][j[1]].size();u+=ub[j[0]][j[1]];e+=(int)best[j[0]][j[1]].size()==ub[j[0]][j[1]];}fprintf(stderr,"%s rows %ld bound %ld optimal %ld/%zu 48,6=%zu\n",w,s,u,e,J.size(),best[48][6].size());};sum("search");
 for(int round=0;round<3;round++){int qs[]={4,5,7,8,9,11,13};
  vector<array<int,3>>P;for(int k=3;k<=10;k++)for(int q:qs)if(k<=q+1)for(int z=0;z<60;z++)P.push_back({k,q,z});
  // k-chains share best[m][k] for small m only read here; offer() locks writes, so run each k on one thread
  par(8,[&](int i){Rng g(i+round*100);for(auto&p:P)if(p[0]==i+3)planes(p[0],p[1],g);});sum("planes");
  for(int k=3;k<=10;k++){for(int v=98;v>k;v--){auto&B=best[v+1][k];vector<int>d(v+1);for(auto&r:B)for(int x:r)d[x]++;int p=min_element(d.begin(),d.end())-d.begin();Rows o;for(auto r:B){if(find(r.begin(),r.end(),p)!=r.end())continue;for(int&x:r)if(x>p)x--;o.push_back(r);}offer(v,k,o);}for(int v=k+1;v<99;v++)offer(v+1,k,best[v][k]);}
  sum("shift");par(J.size(),[&](int i){int v=J[i][0],k=J[i][1];if((int)best[v][k].size()>=ub[v][k])return;Rng g(i+round*1000);offer(v,k,polish(v,k,best[v][k],T/3,g));});sum("polish");}
 ofstream o("pak.txt");for(auto&j:J){auto&b=best[j[0]][j[1]];o<<j[0]<<" "<<j[1]<<" "<<ub[j[0]][j[1]]<<" "<<b.size()<<"\n";for(auto r:b){sort(r.begin(),r.end());for(int x:r)o<<x+1<<" ";o<<"\n";}}
}
