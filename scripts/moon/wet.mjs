/*
 * Watercolor, worked out by the graphics card: thin layers of pigment that take light away from
 * white paper. It pools at the edges, blooms where water runs back into it, and leaves the
 * tooth of the paper free where the brush was nearly dry. Learned from Turner (all turns around
 * the light), Homer (dark is never even), Moran (ridges that get lost in the mist) and Sargent
 * (gaps, and shadows of violet).
 */
const COMMON = `#version 300 es
precision highp float; uniform vec2 size; uniform float fine; uniform sampler2D src; out vec4 o;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){return vec2(h2(p),h2(p+17.7));}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float tooth(vec2 p){return n2(p*.55)*.45+n2(p*.27+9.)*.35+n2(p*1.1+3.)*.2;}
vec3 lay(vec3 c,vec3 pig,float d){return c*pow(max(pig,vec3(.004)),vec3(max(d,0.)));}
// One wash: how much pigment there is where f>0. It pools at its edge, and is uneven inside.
float washOf(float f,vec2 p,float rim){float in_=smoothstep(0.,.012,f);float edge=exp(-max(f,0.)/rim)*in_;return in_*(.5+.75*fbm(p*.011+3.)) + edge*.75;}
// Where water has run back into the paint: pale inside, with a frilled dark edge.
float bloom(vec2 p,float cell,float seed){vec2 g=floor(p/cell);float r=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=g+vec2(x,y);vec2 k=h22(c+seed);if(k.x>.42)continue;vec2 at=(c+.2+.6*h22(c+seed+5.))*cell;vec2 d=p-at;float a=atan(d.y,d.x);float rad=cell*(.16+.3*k.y)*(1.+.28*(fbm(vec2(a*2.2+k.x*40.,k.y*9.)*2.)-.5)+.14*(n2(vec2(a*13.,k.y*30.))-.5)+.5*(fbm(p*.02+k*9.)-.5));float f=1.-length(d)/rad;r+=-.55*smoothstep(0.,.5,f)+.75*exp(-abs(f)*22.);}return r;}
`
/** The sky from the ground up into space. */
export const SKY = `${COMMON}const vec3 INDIGO=vec3(.13,.16,.42),VIOLET=vec3(.42,.24,.56),TEAL=vec3(.16,.46,.56),ROSE=vec3(.88,.38,.46),GOLD=vec3(.98,.70,.30),PRUSS=vec3(.07,.13,.28);
void main(){
  // Places count from where the page of the ground begins: above it is space.
  vec2 p=vec2(gl_FragCoord.x,size.y*fine-gl_FragCoord.y)/fine-vec2(0.,size.y-640.);
  float t=tooth(p*fine);
  vec2 e=vec2(760.,300.);vec2 q=p-e;float r=length(q*vec2(.8,1.));float a=atan(q.y,q.x);
  // It all turns around the light, as with Turner.
  float whirl=exp(-r/520.);vec2 w=p+vec2(fbm(p*.004)-.5,fbm(p*.004+31.)-.5)*220.;
  float ta=r*.0045+fbm(p*.006)*1.2;vec2 dir=mat2(cos(ta),-sin(ta),sin(ta),cos(ta))*(q/max(r,1.));float swirl=fbm(dir*1.5+vec2(r*.010,r*.004)+20.);
  float high=p.y/600.;float light=exp(-pow(r/215.,2.));
  vec3 c=vec3(.995,.985,.955);
  // First, warm and very wet.
  float warm=smoothstep(.30,.92,high+.35*(fbm(w*.005)-.5));
  c=lay(c,GOLD,.50*warm*(.55+.8*fbm(w*.004+5.))*(1.-.25*smoothstep(.9,1.02,high)));
  c=lay(c,ROSE,.50*smoothstep(.2,.62,high+.4*(fbm(w*.006+11.)-.5))*(1.-smoothstep(.66,.95,high+.3*(fbm(w*.005+2.)-.5)))*(.25+1.4*smoothstep(.3,.7,fbm(w*.007))));
  // Then colder ones, each over the last once it was dry.
  float up=1.-smoothstep(.02,.80,high);
  for(int i=0;i<7;i++){float k=float(i);
    float sc=.0032+.0011*k;vec2 v=w+vec2(k*331.,k*97.);
    float f=mix(fbm(v*sc),swirl,.55*whirl+.12)+up*(.56-.040*k)-.60-light*.55-.014*k;
    vec3 pig=i==0?VIOLET:i==1?TEAL:i==2?INDIGO:i==3?VIOLET:i==4?INDIGO:i==5?TEAL:PRUSS;
    // Every other one goes on while it is still wet, and has no edge.
    bool isWet=i%2==1;float d=isWet?smoothstep(-.02,.26,f)*(.35+1.1*fbm(v*.009+3.)):washOf(f,v,.010)*.62;
    d*=(i==6?.34:i>3?.36:.46);
    d*=max(.12,1.+1.15*bloom(p+k*77.,270.-16.*k,k*3.1));
    c=lay(c,pig,d*(.80+.42*(1.-t)*1.3));
  }
  // Far up there are clouds of light.
  float space=1.-smoothstep(-420.,-40.,p.y);
  vec3 dark=lay(lay(vec3(1.,.98,.95),INDIGO,1.05+.5*fbm(w*.004)),PRUSS,.42+.5*fbm(w*.006+40.));
  float band=exp(-pow((p.y+620.+.34*(p.x-1000.)+260.*(fbm(p*.0028)-.5))/210.,2.));
  float neb=fbm(w*.0046+60.);
  vec3 nebula=lay(vec3(1.,.97,.95),ROSE,.9*smoothstep(.40,.66,fbm(w*.005+80.)));
  nebula=lay(nebula,TEAL,.8*smoothstep(.45,.62,fbm(w*.0045+120.)));nebula=lay(nebula,VIOLET,.5*washOf(neb-.44,p,.012)*(1.+.8*bloom(p,210.,9.)));
  float open=band*smoothstep(.30,.62,neb+.10*(t-.5));
  c=mix(c,mix(dark,nebula,open*.72),space);
  // Hatched with a nearly dry brush, along the whirl.
  float dry=n2(dir*22.+fbm(p*.01)*3.)*.6+n2(dir*60.+r*.004)*.4;
  c=lay(c,INDIGO,.20*smoothstep(.62,.72,dry-.25*(t-.5)*2.)*smoothstep(150.,330.,r)*up);
  // Paint that has run down.
  for(int i=0;i<3;i++){float k=float(i);float cw=74.+k*31.;float id=floor(p.x/cw);float rr=h2(vec2(id,k+3.));if(rr<.36){float x0=(id+.3+.4*h2(vec2(id,k+8.)))*cw+7.*(n2(vec2(p.y*.02,id))-.5);float end=170.+330.*h2(vec2(id,k+20.));float wd=1.6+2.2*rr*2.;float dx=abs(p.x-x0);float body=smoothstep(wd+1.,wd-.5,dx)*step(p.y,end)*smoothstep(60.,240.,p.y)*step(-20.,p.y);float drop=smoothstep(wd*2.,wd*1.6,length((p-vec2(x0,end))*vec2(1.,.62)));float rim=.45+.75*smoothstep(wd*.35,wd,dx);c=lay(c,INDIGO,max(body*rim*.30,drop*.42)*(1.-light));}}
  // Moon dust in the air: a dry brush over the tooth of the paper near the ground.
  float streak=fbm(vec2(p.x*.0045,p.y*.05))+.2*(fbm(p*.02)-.5);
  c=lay(c,ROSE,.26*smoothstep(.52,.56,streak-.22*(t-.5))*smoothstep(.62,.75,high)*(1.-smoothstep(.98,1.1,high)));
  // Splashes of the brush.
  for(int i=0;i<3;i++){float k=float(i),cs=34.+38.*k;vec2 g=floor(p/cs);vec2 rn=h22(g+k*9.);if(rn.x<.10){vec2 at=(g+.25+.5*h22(g+3.+k))*cs;float rad=(1.4+3.6*rn.y)*(1.+.5*k)*(1.+.35*(n2(p*.35)-.5));float f=1.-length(p-at)/rad;c=lay(c,i==1?ROSE:INDIGO,(smoothstep(0.,.2,f)*.35+.5*exp(-abs(f-.1)*9.)*step(0.,f))*(1.-light));}}
  // Stars: paper that was kept free of paint.
  for(int i=0;i<3;i++){float k=float(i),cs=26.+30.*k;vec2 g=floor(p/cs);vec2 rn=h22(g+50.+k*7.);if(rn.x<.17){vec2 at=(g+.2+.6*h22(g+60.+k))*cs;float rad=(.7+1.5*rn.y*rn.y)*(1.+.55*k)*(1.+.6*(n2(p*.8)-.5));c=mix(c,vec3(1.,.99,.95),smoothstep(rad+.7,rad-.3,length(p-at))*smoothstep(.72,.5,high));}}
  // The grain of the paper takes some light as well.
  c*=.965+.06*t;o=vec4(c,1.);
}`
/** Ridges that are dark above and get lost in the mist. */
export const HILLS = `${COMMON} uniform float seed; uniform vec3 one; uniform vec3 two;
float ridge(float x){float s=0.,a=.5,f=.0034;for(int i=0;i<6;i++){float n=1.-abs(2.*n2(vec2(x*f+seed*7.,seed+float(i)))-1.);s+=a*n*n;a*=.5;f*=2.07;}return s;}
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*fine-gl_FragCoord.y)/fine;float t=tooth(p*fine);
 float top=size.y*(1.04-1.12*ridge(p.x))+(fbm(vec2(p.x*.05,2.))-.5)*7.;float f=p.y-top;if(f<0.){o=vec4(0);return;}
 float dx=(ridge(p.x+7.)-ridge(p.x-7.))*30.;vec2 v=vec2(p.x+f*.55*sin(p.x*.011+seed)+34.*(fbm(p*.014+seed)-.5),f);
 float gully=fbm(vec2(v.x*.017+fbm(p*.012)*1.8,v.y*.0085));vec3 c=vec3(1.);
 float fade=1.-smoothstep(size.y*.05,size.y*.72,f+60.*(fbm(p*.012)-.5));
 c=lay(c,one,(.30+.7*fbm(p*.009))*mix(.32,1.,fade)*(1.+.4*bloom(p,170.,seed)));
 c=lay(c,two,washOf(gully-.50,p,.014)*.62*fade);
 c=lay(c,two,.45*exp(-f/3.)+.34*smoothstep(.0,.8,dx+.5*(fbm(p*.03)-.5))*fade);
 float snow=smoothstep(.56,.60,fbm(vec2(v.x*.03,v.y*.022)+4.)+.3*(t-.5))*smoothstep(75.,10.,f);c=mix(c,vec3(1.,.98,.96),snow*.8);
 c=lay(c,two,.24*(1.-t)*fade);float mist=1.-smoothstep(size.y*.35,size.y*.95,f+90.*(fbm(p*.008+9.)-.5));
 float al=smoothstep(0.,1.5,f)*mist;o=vec4(c*al,al);}`
/** Something that is colored in as nobody is supposed to: over the lines, and with gaps. */
export const THING = `${COMMON} uniform float seed;
vec4 at(vec2 p){return texture(src,vec2(p.x/size.x,1.-p.y/size.y));}
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*fine-gl_FragCoord.y)/fine;float t=tooth(p*fine);
 vec2 off=vec2(fbm(p*.018+seed)-.5,fbm(p*.018+seed+50.)-.5)*17.+vec2(3.,-2.)+vec2(n2(p*.12)-.5,n2(p*.12+9.)-.5)*3.;vec4 s=at(p+off);
 float al=smoothstep(.35,.65,s.a);if(al<=0.){o=vec4(0);return;}vec3 col=s.rgb/max(s.a,.01);
 float edge=0.;for(int i=0;i<10;i++){float a=float(i)*.628;vec4 k=at(p+off+vec2(cos(a),sin(a))*4.2);edge+=step(.12,length(k.rgb/max(k.a,.01)-col)+ (1.-k.a));}edge/=10.;
 float d=.52+.95*fbm(p*.016+seed*3.)+.42*bloom(p+seed*91.,120.,seed)+.55*smoothstep(.1,.55,edge);d*=.86+.4*(1.-t);
 vec3 c=lay(vec3(1.,.988,.96),col,d);
 vec3 drift=fbm(p*.02+seed+70.)>.5?vec3(.62,.5,.86):vec3(.95,.72,.62);c=lay(c,drift,.7*abs(fbm(p*.02+seed+70.)-.5)*2.4);
 float gap=smoothstep(.70,.74,fbm(p*vec2(.03,.05)+seed*5.)+.35*(t-.5));c=mix(c,vec3(1.,.99,.96),gap*.85);
 o=vec4(c*al,al);}`
export const DUST = `${COMMON}void main(){vec2 p=vec2(gl_FragCoord.x,size.y*fine-gl_FragCoord.y)/fine;float t=tooth(p*fine);vec3 c=vec3(.99,.975,.95);
 vec2 w=p+vec2(fbm(p*.01)-.5,fbm(p*.01+9.)-.5)*90.;
 c=lay(c,vec3(.62,.56,.80),.26+.42*fbm(w*.008));
 c=lay(c,vec3(.93,.62,.58),washOf(fbm(w*vec2(.005,.016)+4.)-.5,p,.016)*.42);
 c=lay(c,vec3(.32,.34,.66),washOf(fbm(w*vec2(.006,.02)+14.)-.49+p.y*.0007,p,.014)*.30*max(.1,1.+1.2*bloom(p,130.,4.)));
 c=lay(c,vec3(.26,.18,.46),smoothstep(.56,.6,fbm(vec2(p.x*.008,p.y*.09)+2.)+.35*(t-.5))*.22);
 c=lay(c,vec3(.24,.18,.45),.20*(1.-t)+.6*exp(-p.y/5.)+.3*smoothstep(40.,170.,p.y));o=vec4(c,1.);}`
/** The Earth, or the one with a ring. */
export const BALL = `${COMMON} uniform float which;
const vec3 INDIGO=vec3(.13,.16,.42),VIOLET=vec3(.42,.24,.56);
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*fine-gl_FragCoord.y)/fine;float t=tooth(p*fine);vec2 q=p-size*.5;float a=atan(q.y,q.x);float d=length(q);
 if(which<.5){float R=300.*(1.+.008*(fbm(vec2(cos(a),sin(a))*2.+3.)-.5)*4.);float in_=smoothstep(R+1.5,R-1.5,d);if(in_<=0.){o=vec4(0);return;}
  vec3 g=vec3(1.,.99,.965);vec2 u=q/2.38;u+=vec2(fbm(u*.02+4.)-.5,fbm(u*.02+44.)-.5)*46.;
  float cloud=fbm(vec2(u.x*.013,u.y*.045)+8.);float open=smoothstep(.60,.56,cloud+.04*(t-.5));
  g=lay(g,vec3(.10,.50,.74),open*washOf(.14-abs(fbm(u*.012)-.5)*.2+.02,q*1.6,.02)*.75*(1.+.6*bloom(q+900.,150.,2.)));
  g=lay(g,vec3(.05,.30,.62),open*.5*fbm(u*.03+2.));float land=fbm(u*.0125+21.3)-.50;g=mix(g,mix(vec3(1.,.98,.9),g,.12),smoothstep(-.012,.0,land)*open);
  g=lay(g,vec3(.44,.66,.20),open*washOf(land,q*1.7,.012)*.95);g=lay(g,vec3(.72,.40,.16),open*smoothstep(.06,.16,land)*.75);g=lay(g,vec3(.10,.34,.24),open*washOf(fbm(u*.03+70.)-.55,q,.02)*smoothstep(0.,.03,land)*.6);
  float sh=smoothstep(-.15,1.,dot(q/R,normalize(vec2(.86,.5)))+.35*(fbm(q*.009)-.5));g=lay(g,VIOLET,sh*.7*(.7+.6*(1.-t))*(1.+.5*bloom(q+300.,190.,7.)));g=lay(g,INDIGO,smoothstep(.45,1.,sh)*.72);
  g=lay(g,INDIGO,.6*exp(-(R-d)/4.)*(.25+fbm(vec2(cos(a),sin(a))*4.)));g*=.965+.06*t;o=vec4(g*in_,in_);return;}
 vec2 z=q;float zr=d,za=a;mat2 ro=mat2(.95,.30,-.30,.95);vec2 rg=ro*z;float el=length(rg*vec2(1.,3.9));bool frontR=rg.y>0.;vec4 c=vec4(0);
 if(zr<68.){float in_=smoothstep(67.,65.,zr);vec3 g=vec3(1.,.985,.95);vec2 b=ro*z;float bands=fbm(vec2(b.x*.008,b.y*.075+fbm(b*.03)*1.2));
  g=lay(g,vec3(.97,.60,.26),.7+.4*fbm(z*.03));g=lay(g,vec3(.80,.26,.24),washOf(bands-.47,z*4.,.02)*.7);g=lay(g,VIOLET,.95*smoothstep(-.1,1.,dot(z/68.,vec2(.8,.6))+.3*(fbm(z*.04)-.5)));g=lay(g,INDIGO,.55*exp(-(66.-zr)/2.));c=vec4(g*in_,in_);}
 if(zr>66.||frontR){float f=min(el-84.,132.-el)/60.;float gap=smoothstep(1.4,2.6,abs(el-111.));if(f>0.){vec3 g=vec3(1.,.985,.94);g=lay(g,vec3(.95,.62,.30),.55+.6*fbm(vec2(el*.09,za*3.)));g=lay(g,vec3(.62,.24,.42),.7*smoothstep(.45,.6,fbm(vec2(el*.16,za*2.))+.3*(t-.5)));g=lay(g,INDIGO,.7*exp(-f*26.)+.8*(1.-gap));float al=smoothstep(0.,.02,f)*(.75+.25*step(.25,t));c=vec4(mix(c.rgb,g,al),max(c.a,al));}}
 o=c;}`
export const FRONT = `${COMMON} /** How the paint floods in: all of it to the left, and a frilled wet edge. */
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*fine-gl_FragCoord.y)/fine;float f=size.x*.62-p.x+300.*(fbm(p*.006)-.5)+130.*(fbm(p*.03+7.)-.5);float a=smoothstep(0.,10.,f)*(.55+.45*smoothstep(10.,150.,f+60.*(fbm(p*.05)-.5)));for(int i=0;i<2;i++){vec2 g=floor(p/90.);vec2 r=h22(g+float(i)*31.);vec2 at=(g+.3+.4*h22(g+9.))*90.;float s=smoothstep(26.*r.y+4.,22.*r.y+2.,length(p-at)+8.*(fbm(p*.06)-.5));a=max(a,s*step(r.x,.45)*smoothstep(-330.,-40.,f)*.8);}o=vec4(a);}`
