// One circle (f=0) or one circle with a ball in the middle (f=1): searches every possibility for N numbers, X per row.
// Run: g++ -O3 -std=c++17 -pthread een-cirkel.cpp -o een-cirkel && ./een-cirkel N X f s seconds   (s=1 when a short row of X equal steps is needed: N-f divisible by X and N mod X(X-1) = X)
// "nee" = everything tried, impossible. Counts for 13,3 15,3 19,3 37,4 41,5 match the published numbers of cyclic designs.
#include <algorithm>
#include <atomic>
#include <chrono>
#include <cstdio>
#include <mutex>
#include <random>
#include <string>
#include <thread>
#include <vector>
using namespace std; typedef unsigned __int128 u128;
struct Z{int n,X;vector<char>vrij;vector<vector<int>>uit;chrono::steady_clock::time_point eind;long st=0,lim=0;bool op=false;mt19937 g;bool rnd=false;atomic<int>*deel=nullptr;atomic<bool>*klaar=nullptr;
 bool blok(vector<int>&b,vector<int> kand){ if((++st&1023)==0&&((klaar&&*klaar)||chrono::steady_clock::now()>eind||(lim&&st>lim))){op=true;return false;}
  if((int)b.size()==X){uit.push_back(b);if(nieuw())return true;uit.pop_back();return false;}
  if(rnd)shuffle(kand.begin(),kand.end(),g);
  bool top=deel&&uit.empty()&&b.size()==2;for(size_t i=top?(size_t)(*deel)++:0;i<kand.size();i=top?(size_t)(*deel)++:i+1){int y=kand[i];int k=0;int d[16];bool ok=true;for(int z:b){int e=(y-z+n)%n;if(!vrij[e]||2*e==n){ok=false;break;}vrij[e]=vrij[n-e]=0;d[k++]=e;}
   if(ok){b.push_back(y);vector<int>r;for(size_t j=i+1;j<kand.size();j++){int w=kand[j];bool o=true;for(int z:b)if(!vrij[(w-z+n)%n]){o=false;break;}if(o)r.push_back(w);}
    if((int)(b.size()+r.size())>=X&&blok(b,r))return true;b.pop_back();}
   while(k)k--,vrij[d[k]]=vrij[n-d[k]]=1;if(op)return false;}
  return false;}
 bool nieuw(){int d=n/2;while(d&&!vrij[d])d--;if(!d)return true;if(2*d==n)return false;vrij[d]=vrij[n-d]=0;vector<int>b={0,d},k;for(int y=1;y<n;y++)if(y!=d&&vrij[y]&&vrij[(y-d+n)%n])k.push_back(y);bool r=blok(b,k);if(!r)vrij[d]=vrij[n-d]=1;return r;}
};
int main(int c,char**v){int N=atoi(v[1]),X=atoi(v[2]),f=atoi(v[3]),s=atoi(v[4]);double T=atof(v[5]);atomic<int>d{0};atomic<bool>k{false};atomic<int>op{0};mutex mu;vector<thread>t;auto t0=chrono::steady_clock::now();
for(int w=0;w<3;w++)t.emplace_back([&]{Z z;z.n=N-f;z.X=X;z.deel=&d;z.klaar=&k;z.eind=t0+chrono::milliseconds(long(T*1000));z.vrij.assign(z.n,1);z.vrij[0]=0;if(f)for(int e=1;e<X-1;e++)z.vrij[e*(z.n/(X-1))]=0;if(s)for(int e=1;e<X;e++)z.vrij[e*(z.n/X)]=0;
if(z.nieuw()){lock_guard<mutex>g(mu);k=true;printf("ja");for(auto&b:z.uit){printf(" |");for(int x:b)printf(" %d",x);}printf("\n");}else if(z.op)op++;});for(auto&x:t)x.join();
printf("%d,%d f%d %s top=%d %.0fs\n",N,X,f,k?"ja":op?"open":"nee",(int)d,chrono::duration<double>(chrono::steady_clock::now()-t0).count());}