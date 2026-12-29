#version 300 es
precision highp float;out vec4 o;uniform float NEAR;uniform vec2 jit;
// Which part: 1 tail, 2 far front leg, 3 far hind leg, 4 body, 5 body without fur, 6 near front leg, 7 near hind leg, 8 head,
// 9 only a long piece of its fur
uniform int PART;
#define FUR (PART==5?.012:.115)
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float cap(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r,s,h);}
float ell(vec3 p,vec3 r){float k=length(p/r),l=length(p/(r*r));return k*(k-1.)/l;}
const vec3 H=vec3(-1.2,.62,.22);
vec3 toH(vec3 p){p-=H;float a=-.72;float c=cos(a),s=sin(a);p.xz=mat2(c,s,-s,c)*p.xz;return vec3(p.z,p.y,-p.x);} // x side, y up, z forward
vec3 toHead(vec3 p){vec3 q=p-H;vec3 f=normalize(vec3(-.62,-.06,.78));vec3 r=normalize(cross(vec3(0,1,0),f));vec3 u=cross(f,r);return vec3(dot(q,r),dot(q,u),dot(q,f));}
float headD(vec3 p){vec3 q=toHead(p);q.x=abs(q.x);
 float d=ell(q,vec3(.44,.41,.4));d=sm(d,ell(q-vec3(.2,-.14,.16),vec3(.25,.22,.24)),.12);
 d=sm(d,ell(q-vec3(.085,-.13,.38),vec3(.145,.115,.15)),.07);d=sm(d,ell(q-vec3(0,.02,.33),vec3(.1,.13,.16)),.1);d=sm(d,ell(q-vec3(0,-.26,.3),vec3(.13,.08,.13)),.05);
 d=max(d,-ell(q-vec3(0,-.235,.46),vec3(.13,.03,.2)));
 float e=ell(q-vec3(.31,.38,-.03),vec3(.15,.17,.07));e=max(e,-ell(q-vec3(.32,.39,.05),vec3(.1,.115,.07)));d=sm(d,e,.07);
 return max(d,-(length(q-vec3(.165,.075,.36))-.088));}
float skin(vec3 p){
 if(PART==8)return headD(p);
 if(PART==9)return length(p.yz-vec2(0,-2))-.21;
 if(PART==6){float d=cap(p,vec3(-.72,.0,.28),vec3(-.78,-.72,.3),.2,.13);return sm(d,ell(p-vec3(-.88,-.8,.32),vec3(.2,.11,.15)),.08);}
 if(PART==2){float d=cap(p,vec3(-.6,.0,-.25),vec3(-.45,-.72,-.27),.2,.13);return sm(d,ell(p-vec3(-.54,-.8,-.26),vec3(.2,.11,.14)),.08);}
 if(PART==7){float d=cap(p,vec3(.86,.1,.26),vec3(.98,-.38,.3),.25,.14);d=sm(d,cap(p,vec3(.98,-.38,.3),vec3(.88,-.74,.3),.14,.115),.06);return sm(d,ell(p-vec3(.78,-.8,.32),vec3(.2,.105,.14)),.08);}
 if(PART==3){float d=cap(p,vec3(.75,.1,-.24),vec3(.66,-.4,-.27),.25,.14);d=sm(d,cap(p,vec3(.66,-.4,-.27),vec3(.58,-.74,-.27),.13,.11),.06);return sm(d,ell(p-vec3(.48,-.8,-.26),vec3(.19,.1,.13)),.08);}
 if(PART==1){float d=cap(p,vec3(1.0,.3,0),vec3(1.45,.1,-.02),.1,.085);d=sm(d,cap(p,vec3(1.45,.1,-.02),vec3(1.78,.3,-.02),.085,.08),.06);return sm(d,cap(p,vec3(1.78,.3,-.02),vec3(1.82,.72,0),.08,.085),.06);}
 float d=ell(p-vec3(.05,.12,0),vec3(.98,.47,.42));
 d=sm(d,ell(p-vec3(-.62,.16,.02),vec3(.5,.55,.45)),.3);d=sm(d,ell(p-vec3(.78,.16,0),vec3(.42,.5,.42)),.3);
 return sm(d,cap(p,vec3(-.7,.3,.05),H+vec3(.12,-.08,-.1),.4,.3),.25);}
vec3 nor(vec3 p){vec2 e=vec2(.006,0);return normalize(vec3(skin(p+e.xyy)-skin(p-e.xyy),skin(p+e.yxy)-skin(p-e.yxy),skin(p+e.yyx)-skin(p-e.yyx)));}
float eyeD(vec3 p){if(PART!=8)return 9.;vec3 q=toHead(p);q.x=abs(q.x);return length(q-vec3(.165,.075,.335))-.088;}
float noseD(vec3 p){if(PART!=8)return 9.;vec3 q=toHead(p);q.x=abs(q.x);float d=ell(q-vec3(0,-.05,.555),vec3(.085,.052,.055));return max(d,-(length(q-vec3(.04,-.062,.602))-.02));}
float toothD(vec3 p){if(PART!=8)return 9.;vec3 q=toHead(p);q.x=abs(q.x);return cap(q,vec3(.08,-.2,.53),vec3(.075,-.33,.535),.024,.005);}
vec3 coat(vec3 p){if(PART==5)return mix(vec3(.86,.5,.42),vec3(.93,.66,.55),ns(p*6.))*(.9+.2*ns(p*40.));vec3 q=toHead(p);float w=ns(p*3.)*2.+ns(p*8.)*.6;vec3 or=mix(vec3(.74,.2,.02),vec3(.88,.33,.05),ns(p*5.));vec3 wh=vec3(.9,.84,.74),k=vec3(.018,.014,.012);
 float hd=smoothstep(.62,.5,length(q));
 float belly=smoothstep(-.12,-.34,p.y)*smoothstep(-.62,-.45,p.y)*(1.-hd);vec3 c=mix(or,wh,belly*.9);
 float s=sin(p.x*13.+w*2.6+p.y*1.8)+.45*sin(p.x*29.+w*3.);float m=smoothstep(.62,.85,s+.25*ns(p*14.));
 if(p.y<-.3){float l=sin(p.y*27.+w*2.);m=smoothstep(.45,.75,l);}
 if(PART!=9&&p.x>1.2)m=smoothstep(.1,.4,sin((p.x+p.y)*17.+w))+smoothstep(.62,.7,p.y);
 m*=(1.-hd);c=mix(c,k,clamp(m,0.,1.));
 vec3 hc=or;float ax=abs(q.x);
 hc=mix(hc,wh,smoothstep(.12,.05,length((vec2(ax,q.y)-vec2(.17,.21))*vec2(.8,1.25))));hc=mix(hc,wh,smoothstep(-.02,-.1,q.y)*smoothstep(.0,.2,q.z));hc=mix(hc,wh,smoothstep(.2,.3,ax)*smoothstep(.12,-.12,q.y));
 float fs=smoothstep(.3,.6,sin(q.y*46.+ns(q*9.)*3.-ax*16.))*smoothstep(.19,.25,q.y)*smoothstep(.24,.08,ax);float cs=smoothstep(.35,.65,sin(q.y*30.+ax*26.+ns(q*7.)*3.))*smoothstep(.24,.33,ax)*smoothstep(.3,.18,q.y);
 float ring=smoothstep(.028,.012,abs(length(vec2(ax,q.y)-vec2(.165,.075))-.1))*step(0.,q.z);
 float dots=smoothstep(.45,.75,sin(q.y*85.)*sin(ax*70.+q.y*20.))*smoothstep(.36,.42,q.z)*smoothstep(-.06,-.1,q.y)*smoothstep(-.21,-.18,q.y)*.5;
 hc=mix(hc,k,clamp(fs+cs+ring+dots,0.,1.));if(q.y>.3&&ax>.2)hc=mix(hc,q.z>.0?vec3(.75,.6,.52):k,.8);
 return mix(c,hc,hd);}
const vec3 L=normalize(vec3(-.62,.85,.62));
float shad(vec3 p){float t=.1,r=1.;for(int i=0;i<26;i++){float d=skin(p+L*t)-FUR*.5;r=min(r,8.*d/t);t+=clamp(d,.04,.2);if(r<.01||t>3.5)break;}return clamp(r,0.,1.);}
void main(){vec2 u=((gl_FragCoord.xy+jit)/NEAR-vec2(450,310))/310.;vec3 ro=vec3(-2.35,.62,4.15),ta=vec3(.1,.02,0);vec3 w=normalize(ta-ro),r=normalize(cross(w,vec3(0,1,0))),v=cross(r,w);vec3 rd=normalize(u.x*r+u.y*v+2.75*w);
 if(PART==9){ro=vec3(u,2.);rd=vec3(0,0,-1);}
 float t=2.4,al=0.;vec3 ac=vec3(0);bool hit=false;
 for(int i=0;i<190;i++){vec3 p=ro+rd*t;float s=skin(p);float e=min(eyeD(p),min(noseD(p),toothD(p)));
  if(e<.0015){vec3 q=toHead(p);vec3 c,n;vec2 E=vec2(.002,0);
   if(eyeD(p)<.002){n=normalize(vec3(eyeD(p+E.xyy)-eyeD(p-E.xyy),eyeD(p+E.yxy)-eyeD(p-E.yxy),eyeD(p+E.yyx)-eyeD(p-E.yyx)));vec2 k=vec2(abs(q.x)-.158,q.y-.078);float rr=length(k);float an=atan(k.y,k.x);c=mix(vec3(.95,.62,.08),vec3(.45,.5,.06),smoothstep(.02,.065,rr));c*=.6+.7*ns(vec3(an*9.,rr*30.,1.));c=mix(vec3(.004),c,smoothstep(.024,.028,rr));c=mix(c,vec3(.02,.012,.01),smoothstep(.058,.068,rr));c*=.35+.65*smoothstep(.09,-.02,k.y);c*=1.1;}
   else if(noseD(p)<.002){n=normalize(vec3(noseD(p+E.xyy)-noseD(p-E.xyy),noseD(p+E.yxy)-noseD(p-E.yxy),noseD(p+E.yyx)-noseD(p-E.yyx)));c=vec3(.62,.2,.17)*(.7+.5*ns(q*220.));c*=smoothstep(.012,.03,length(vec2(abs(q.x)-.04,q.y+.062)));}
   else{n=normalize(vec3(toothD(p+E.xyy)-toothD(p-E.xyy),toothD(p+E.yxy)-toothD(p-E.yxy),toothD(p+E.yyx)-toothD(p-E.yyx)));c=vec3(.85,.78,.6);}
   vec3 hv=normalize(L-rd);float sp=pow(max(dot(n,hv),0.),180.)*3.+pow(max(dot(n,normalize(vec3(.4,.7,1.)-rd)),0.),60.)*.35;c=c*(.35+.9*max(dot(n,L),0.))+sp+.06*pow(1.-max(dot(n,-rd),0.),3.);ac+=(1.-al)*c;al=1.;break;}
  if(s<FUR){vec3 n=nor(p);vec3 q=toHead(p);float hd=smoothstep(.62,.45,length(q));float fl=FUR*mix(1.,.42,hd*smoothstep(-.05,.2,q.z));float d=max(s,0.);
   if(d<fl){vec3 cb=hd>.5?normalize(-q.x*vec3(-1,0,-.6)+vec3(.35,-.25,-.4)):vec3(.85,-.5,0);cb-=n*dot(cb,n);vec3 sp=p-n*d-cb*d*1.5;float hh=ns(sp*vec3(105.))*.62+ns(sp*vec3(48.))*.42;float lv=d/fl;float dn=smoothstep(lv*.86,lv*.86+.12,hh);dn*=1.-lv*lv*.5;
    if(s<.004)dn=1.;
    if(dn>.01){vec3 bc=coat(p-n*d);vec3 T=normalize(cb+n*.7);float df=.5+.5*dot(n,L);float sh=1.;if(al<.9)sh=shad(p+n*.03);float tl=dot(T,L),tv=dot(T,-rd);float kd=sqrt(max(0.,1.-tl*tl));float ks=pow(max(0.,sqrt(max(0.,1.-tl*tl))*sqrt(max(0.,1.-tv*tv))-tl*tv),22.);
     vec3 li=vec3(1.5,1.35,1.08)*df*df*(.35+.65*kd)*(.12+.88*sh)+vec3(.17,.23,.26)*(.55+.45*n.y)+vec3(.13,.12,.04)*max(-n.y,0.);
     float rim=pow(1.-max(dot(n,-rd),0.),3.);vec3 c=bc*li*(.28+.85*lv)*1.32+ks*.16*sh*vec3(1.,.9,.7)*(.25+bc)+rim*vec3(.5,.5,.3)*.22*(.3+bc)*smoothstep(-.2,.6,n.y+n.x);
     c*=.82+.36*ns(sp*70.);float a=dn*(s<.004?1.:.42);ac+=(1.-al)*a*c;al+=(1.-al)*a;if(al>.985)break;}}
   if(s<.0015){al=1.;break;}
   t+=max(.0065,min(.02,s*.25));}
  else t+=min(max((s-FUR)*.85,.006),e*.9+.002);
  if(t>8.)break;}
 vec3 col=ac/max(al,.001);
 // Whiskers
 if(PART==8)for(int sd=-1;sd<2;sd+=2)for(int i=0;i<6;i++){float f=float(i);vec3 f0=normalize(vec3(-.62,-.06,.78)),rr=normalize(cross(vec3(0,1,0),f0)),uu=cross(f0,rr);float S=float(sd);vec3 a=H+rr*S*.13+uu*(-.1-.018*f)+f0*.47;float md=1.;for(int k=0;k<14;k++){float z=float(k)/13.;vec3 p=a+rr*S*.46*z+uu*((.13-.05*f)*z-.13*z*z)+f0*(.08*z-.1*z*z);vec3 q=p-ro;vec2 s2=vec2(dot(q,r),dot(q,v))/dot(q,w)*2.75;vec3 p2=a+rr*S*.46*(z+.077)+uu*((.13-.05*f)*(z+.077)-.13*(z+.077)*(z+.077))+f0*(.08*(z+.077)-.1*(z+.077)*(z+.077));q=p2-ro;vec2 s3=vec2(dot(q,r),dot(q,v))/dot(q,w)*2.75;vec2 dd=s3-s2,g=u-s2;float h=clamp(dot(g,dd)/dot(dd,dd),0.,1.);md=min(md,length(g-dd*h)+.0012*z);}float wk=.75*smoothstep(.0045,.0012,md);col=mix(col,vec3(1.,.97,.9),wk/max(al+wk-al*wk,.001));al=al+wk-al*wk;}
 col=col*1.18;col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);col=pow(max(col,0.),vec3(1./2.2));col+=(h1(vec3(gl_FragCoord.xy,3.))-.5)*.022;o=vec4(clamp(col,0.,1.)*al,al);}
