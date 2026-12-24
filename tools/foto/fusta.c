/*
PROJECTE: comptabilitat (Step Quiz, vanilla JS)
FITXER: tools/foto/fusta.c
ROL: La textura de la taula: posts de fusta clara, tallats al llarg d'un tronc.
     Cada anell és una distància a l'eix del tronc, deformada amb soroll.

ÚS: ./fusta amplada alçada mm_per_pixel color.ppm relleu.pgm
*/
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <stdint.h>
static inline uint32_t h32(uint32_t x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return x;}
static inline float at(int x,int y,int s){return (h32((uint32_t)x*374761393u+(uint32_t)y*668265263u+(uint32_t)s*2147483647u)&0xffffff)/16777215.f;}
static inline float sm(float t){return t*t*t*(t*(t*6-15)+10);}
static float no(float x,float y,int s){int i=(int)floorf(x),j=(int)floorf(y);float u=sm(x-i),v=sm(y-j);
 float a=at(i,j,s),b=at(i+1,j,s),c=at(i,j+1,s),d=at(i+1,j+1,s);return (a+(b-a)*u)+((c+(d-c)*u)-(a+(b-a)*u))*v;}
static float fbm(float x,float y,int s,int o){float r=0,a=.5f,t=0;for(int k=0;k<o;k++){r+=a*no(x,y,s+k*17);t+=a;x*=2.03f;y*=2.03f;a*=.5f;}return r/t;}
static float mix(float a,float b,float t){return a+(b-a)*t;}
static float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
static float st(float a,float b,float x){float t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);}
int main(int c,char**v){
 int W=atoi(v[1]),H=atoi(v[2]);float mm=atof(v[3]);
 FILE*f=fopen(v[4],"wb"),*g=fopen(v[5],"wb");fprintf(f,"P6\n%d %d\n255\n",W,H);fprintf(g,"P5\n%d %d\n255\n",W,H);
 float ample=138; // mm d'amplada de cada post (la veta va en horitzontal)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
  float X=i*mm,Y=j*mm; int p=(int)floorf(Y/ample); float y=Y-p*ample; int s=1000+p*97;
  float off=at(p,3,77)*900; float x=X+off;
  // Anells: un tronc tallat al llarg, lleugerament inclinat i amb l'eix fora del tall
  float cy=mix(-90,ample+90,at(p,5,11)), prof=mix(18,70,at(p,6,12));
  float dy=y-cy+ (fbm(x/420,y/300,s,3)-.5f)*70 + (fbm(x/90,y/40,s+5,3)-.5f)*7;
  float dz=prof+(x/1000)*mix(-22,22,at(p,7,13))+(fbm(x/260,p*3.1f,s+9,2)-.5f)*26;
  float r=sqrtf(dy*dy+dz*dz);
  float an=r/mix(3.6f,5.4f,at(p,8,14))+ (fbm(x/50,y/9,s+21,2)-.5f)*.35f;
  float fr=an-floorf(an); float anell=st(0,.72f,fr)*(1-st(.86f,1,fr)); // fusta primerenca -> tardana
  float cada=at((int)floorf(an),p,31); anell*=mix(.55f,1,cada);
  // Fibres i porus, molt allargats en la direcció de la veta
  float fib=fbm(x/38,y/.42f,s+40,4)-.5f, fib2=fbm(x/160,y/1.6f,s+60,3)-.5f;
  float po=no(x/9,y/.30f,s+80); float porus=st(.80f,.93f,po)*mix(.35f,1,1-anell);
  float to=(fbm(x/500,y/160,s+90,3)-.5f)+ (at(p,9,15)-.5f)*.55f;
  float L=.62f - .085f*anell*mix(.6f,1.2f,fbm(x/300,y/60,s+70,2)) + .075f*fib + .10f*fib2 + .17f*to - .13f*porus;
  float R=L*1.17f+.03f, G=L*.93f-.005f, B=L*.675f-.03f;
  // Junta entre posts
  float d=fminf(y,ample-y); float junta=1-st(.25f,1.1f,d); R*=1-.62f*junta;G*=1-.66f*junta;B*=1-.68f*junta;
  unsigned char o[3]={(unsigned char)cl(R*255,0,255),(unsigned char)cl(G*255,0,255),(unsigned char)cl(B*255,0,255)};fwrite(o,1,3,f);
  float re=.62f+.07f*fib-.30f*porus-.02f*anell-.55f*junta-.10f*(1-st(1,3.5f,d)); unsigned char q=(unsigned char)cl(re*255,0,255);fwrite(&q,1,1,g);
 }
 fclose(f);fclose(g);return 0;}
