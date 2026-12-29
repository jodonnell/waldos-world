#version 300 es
precision highp float;
/*
 * Draws one part as if it were a photo. Places are those of the page, with y down and z towards
 * whoever looks, so that a part is where its joint is. What there is to see is put in by real.mjs.
 */
out vec4 o;
uniform vec2 jit;
uniform vec2 size;
uniform float ratio;

float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 h3(vec3 p){return vec3(h1(p),h1(p+17.3),h1(p+41.7));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
/** How near the closest of many scattered places is, and the one after it. */
vec2 cells(vec2 p){vec2 i=floor(p),f=fract(p);vec2 r=vec2(9.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);vec2 q=g+h3(vec3(i+g,1.)).xy-f;float d=length(q);if(d<r.x){r=vec2(d,r.x);}else if(d<r.y)r.y=d;}return r;}

float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float ball(vec3 p,float x,float y,float z,float r){return length(p-vec3(x,y,z))-r;}
float ell(vec3 p,float x,float y,float z,float a,float b,float c){vec3 r=vec3(a,b,c);p-=vec3(x,y,z);float k=length(p/r);return k*(k-1.)/max(length(p/(r*r)),1e-5);}
float cap(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r,s,h);}
float box(vec3 p,vec3 c,vec3 b,float r){vec3 q=abs(p-c)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
vec3 spin(vec3 p,vec3 c,float a){p-=c;float s=sin(a),k=cos(a);p.xy=mat2(k,-s,s,k)*p.xy;return p+c;}
vec3 yaw(vec3 p,vec3 c,float a){p-=c;float s=sin(a),k=cos(a);p.xz=mat2(k,-s,s,k)*p.xz;return p+c;}

const int CLOTH=0,GLOSS=1,STONE=2,METAL=3,WOOD=4,BONE=5,EYE=6,SCALE=7,WET=8,GLOW=9,LEAF=10,SKIN=11,CLAY=12;
/** What is nearest, of what is hard. */
int M;vec3 K;vec3 eyeAt;float eyeSize;vec3 look;
/** What has fur: how near its skin is, how long the hairs are, and their color. */
float furD,furL;vec3 furK;
void put(inout float d,float e,int m,vec3 k){if(e<d){d=e;M=m;K=k;}}
void fur(float e,float l,vec3 k){if(e<furD){furD=e;furL=l;furK=k;}}
void eye(inout float d,vec3 p,float x,float y,float z,float r,vec3 iris,vec3 to){float e=ball(p,x,y,z,r);if(e<d){d=e;M=EYE;K=iris;eyeAt=vec3(x,y,z);eyeSize=r;look=normalize(to);}}
/** Teeth in a row, from one place to another. */
float teeth(vec3 p,vec3 a,vec3 b,float n,float w,float h){vec3 d=b-a;float l=length(d);d/=l;float t=clamp(floor(dot(p-a,d)/l*n),0.,n-1.);vec3 c=a+d*l*(t+.5)/n;float s=.75+.4*h1(vec3(t,n,h));return cap(p,c,c+vec3(0,h*s,2.),w,w*.25);}

float map(vec3 p){
  float d=1e4;furD=1e4;furL=0.;
  //MAP
  return d;
}
/** What has no body: fire, light and mist. */
vec4 paint(vec2 q){
  vec4 c=vec4(0);
  //PAINT
  return c;
}
float solid(vec3 p){float d=map(p);return min(d,furD);}
vec3 nor(vec3 p){vec2 e=vec2(1,-1)*.35;return normalize(e.xyy*solid(p+e.xyy)+e.yyx*solid(p+e.yyx)+e.yxy*solid(p+e.yxy)+e.xxx*solid(p+e.xxx));}
const vec3 L=normalize(vec3(-.55,-.78,.62));
float shade(vec3 p){float t=3.,r=1.;for(int i=0;i<22;i++){float d=map(p+L*t);d=min(d,furD-furL*.4);r=min(r,7.*d/t);t+=clamp(d,3.,20.);if(r<.01||t>200.)break;}return clamp(r,0.,1.);}
float hollow(vec3 p,vec3 n){float s=0.;for(int i=1;i<5;i++){float h=float(i)*4.;s+=(h-solid(p+n*h))/h*.3;}return clamp(1.-s,0.,1.);}
/** The room around it, for what is shiny. */
vec3 room(vec3 r){float up=-r.y;vec3 c=mix(vec3(.16,.13,.1),vec3(.55,.68,.85),smoothstep(-.15,.5,up));c+=vec3(2.6,2.4,2.)*smoothstep(.86,.93,dot(r,L));c+=vec3(.9)*smoothstep(.05,.0,abs(r.x-.62))*smoothstep(-.3,.2,up);return c*mix(.6,1.1,ns(r*3.));}

vec3 surface(vec3 p,vec3 n,vec3 rd){
  map(p);int m=M;vec3 k=K;vec3 ea=eyeAt,lk=look;float es=eyeSize;
  float gloss=.15,power=20.,bump=0.,scatter=.25;
  vec3 e=vec3(.6,0,0);
  #define BUMP(F) {vec3 g=vec3(F(p+e.xyy)-F(p-e.xyy),F(p+e.yxy)-F(p-e.yxy),F(p+e.yyx)-F(p-e.yyx));g-=n*dot(g,n);n=normalize(n-g*bump);}
  #define CLOTHF(q) (ns((q)*vec3(.9,.9,.9))+.6*sin((q).x*1.6)*sin((q).y*1.6))
  #define STONEF(q) (fbm((q)*.12)*3.+ns((q)*.7)*.4)
  #define WOODF(q) (fbm((q)*vec3(.22,.035,.22))*4.)
  #define SCALEF(q) (smoothstep(.0,.35,cells((q).xy*.13).y-cells((q).xy*.13).x)*1.6)
  #define SKINF(q) (ns((q)*.6)*.5+ns((q)*1.4)*.3)
  if(m==EYE){
    float c=dot(normalize(p-ea),lk);float a=acos(clamp(c,-1.,1.));vec3 side=normalize(p-ea-lk*dot(p-ea,lk)+1e-4);
    float an=atan(side.y,side.x);float r=a/.62;
    vec3 w=mix(vec3(.93,.88,.82),vec3(.8,.36,.3),smoothstep(1.2,2.8,r)*.7);w=mix(w,vec3(.7,.12,.1),.6*smoothstep(.62,.7,ns(vec3(an*5.,r*3.,2.)))*smoothstep(1.2,1.9,r));
    vec3 ir=k*(.45+.95*ns(vec3(cos(an)*7.,sin(an)*7.,r*2.5)))*mix(.7,1.5,smoothstep(.3,.85,r));ir=mix(ir,vec3(.01),smoothstep(.82,1.,r));ir=mix(vec3(.004),ir,smoothstep(.42,.47,r));
    k=mix(ir,w,smoothstep(.98,1.08,r));gloss=1.1;power=260.;scatter=.4;k*=mix(.45,1.,smoothstep(-.85,-.1,normalize(p-ea).y));
  }
  else if(m==CLOTH){bump=.5;BUMP(CLOTHF);k*=.72+.5*ns(p*.8);gloss=.03;}
  else if(m==STONE){bump=1.;BUMP(STONEF);k*=.45+1.*fbm(p*.09);k=mix(k,k*vec3(1.2,1.05,.8),ns(p*.04));gloss=.08;
    float moss=smoothstep(.1,.62,-n.y+fbm(p*.05)*1.1-.55);k=mix(k,mix(vec3(.09,.17,.025),vec3(.32,.45,.07),fbm(p*.5)),moss*MOSS);}
  else if(m==METAL){bump=.03;BUMP(STONEF);vec3 r=reflect(rd,n);float f=pow(1.-max(dot(n,-rd),0.),4.);return k*room(r)*(.55+.45*hollow(p,n))*mix(.85,1.,ns(p*.3))+f*.4;}
  else if(m==WOOD){bump=.9;BUMP(WOODF);k*=.45+1.*fbm(p*vec3(.3,.04,.3));gloss=.06;}
  else if(m==BONE){bump=.15;BUMP(SKINF);k*=.8+.3*fbm(p*.12);gloss=.55;power=60.;scatter=.5;}
  else if(m==SCALE){bump=.8;BUMP(SCALEF);vec2 v=cells(p.xy*.13);k*=.5+.75*smoothstep(.0,.3,v.y-v.x);k*=.7+.6*fbm(p*.045);gloss=.4;power=42.;}
  else if(m==WET){bump=.4;BUMP(SKINF);k*=.8+.4*fbm(p*.1);gloss=1.;power=90.;scatter=.6;}
  else if(m==GLOW){return k*(1.6+.8*pow(max(dot(n,-rd),0.),2.));}
  else if(m==LEAF){k*=.6+.8*ns(floor(p*.09));gloss=.35;power=24.;scatter=.8;}
  else if(m==SKIN){bump=.5;BUMP(SKINF);k*=.82+.36*fbm(p*.1);k=mix(k,k*vec3(1.15,.8,.75),ns(p*.05));gloss=.3;power=28.;scatter=.7;}
  else if(m==CLAY){bump=.12;BUMP(STONEF);k*=.85+.3*fbm(p*.1);gloss=.12;power=16.;}
  else{bump=.05;BUMP(SKINF);k*=.9+.2*fbm(p*.06);gloss=.9;power=150.;scatter=.35;}
  float df=max(dot(n,L),0.),wrap=max((dot(n,L)+scatter)/(1.+scatter),0.);
  float sh=shade(p+n*1.5),ao=hollow(p,n);
  vec3 c=k*(vec3(1.75,1.6,1.35)*mix(wrap*.25,df,.7)*sh+vec3(1.75,1.2,.9)*(wrap-df*.7)*.3*scatter*(.4+.6*sh)+vec3(.36,.45,.56)*(.6-.4*n.y)*ao+vec3(.24,.17,.1)*max(n.y,0.)*ao);
  vec3 hv=normalize(L-rd);float fr=pow(1.-max(dot(n,-rd),0.),4.);
  c+=gloss*(pow(max(dot(n,hv),0.),power)*sh*1.3+fr*.35*room(reflect(rd,n))*ao);
  if(m==GLOSS||m==WET||m==EYE)c+=room(reflect(rd,n))*(.03+.1*fr)*ao;
  return c;
}
void main(){
  vec2 q=vec2(gl_FragCoord.x,gl_FragCoord.y);q=(q+jit)/ratio;q.y=size.y-q.y;
  vec3 rd=vec3(0,0,-1),ro=vec3(q,260.);
  float t=0.,al=0.;vec3 ac=vec3(0);
  for(int i=0;i<STEPS;i++){
    vec3 p=ro+rd*t;float s=map(p);float fd=furD,fl=furL;vec3 fk=furK;
    if(s<.08){vec3 n=nor(p);ac+=(1.-al)*surface(p,n,rd);al=1.;break;}
    if(fd<fl){
      float dd=max(fd,0.);vec3 n=nor(p);vec3 cb=normalize(COMB);cb-=n*dot(cb,n);
      vec3 sp=p-n*dd-cb*dd*1.2;float lv=dd/fl;
      float hh=ns(sp*HAIR)*.62+ns(sp*HAIR*.43)*.42;float dn=smoothstep(lv*.86,lv*.86+.12,hh)*(1.-lv*lv*.5);if(fd<.15)dn=1.;
      if(dn>.01){
        vec3 T=normalize(cb+n*.7);float df=.5+.5*dot(n,L),sh=al<.9?shade(p+n*2.):1.;
        float tl=dot(T,L),tv=dot(T,-rd);float kd=sqrt(max(0.,1.-tl*tl)),ks=pow(max(0.,kd*sqrt(max(0.,1.-tv*tv))-tl*tv),20.);
        vec3 li=vec3(1.75,1.55,1.25)*df*df*(.35+.65*kd)*(.14+.86*sh)+vec3(.24,.3,.36)*(.6-.4*n.y);
        vec3 c=fk*li*(.34+.9*lv)*1.4+ks*.2*sh*(.25+fk);c*=.75+.5*ns(sp*.45);
        c+=pow(1.-max(dot(n,-rd),0.),3.)*.12*(.3+fk);
        float a=dn*(fd<.15?1.:.45);ac+=(1.-al)*a*c;al+=(1.-al)*a;if(al>.985)break;
      }
      if(fd<.08){al=1.;break;}
      t+=min(max(.45,fd*.25),1.4);
    }else t+=max(.12,min(s,fd-fl)*PACE);
    if(t>520.)break;
  }
  vec4 over=paint(q);
  vec3 col=ac/max(al,.001);
  col*=.74;col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);col=pow(clamp(col,0.,1.),vec3(1./2.2));
  col+=(h1(vec3(gl_FragCoord.xy,3.))-.5)*.02;
  o=vec4(clamp(col,0.,1.)*al,al);
  o=vec4(mix(o.rgb,over.rgb,over.a),max(o.a,over.a+o.a*(1.-over.a)));
}
