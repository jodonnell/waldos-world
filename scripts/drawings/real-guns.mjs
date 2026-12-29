/* What Juno has you shoot with, as it would be in a museum. */
const HANDLE = `put(d,cap(p,vec3(112,104,0),vec3(94,160,0),15.,18.),WOOD,vec3(.42,.2,.08));put(d,length(vec2(length((p.xy-vec2(146,124))*vec2(1.,1.2))-17.,p.z))-3.,METAL,vec3(1.,.72,.3));`

export const realGuns = {
  // A blunderbuss, of brass and wood.
  gun: {
    map: `{${HANDLE}put(d,sm(cap(p,vec3(40,92,0),vec3(110,84,0),20.,17.),cap(p,vec3(110,86,0),vec3(214,86,0),18.,15.),8.),WOOD,vec3(.46,.22,.09));
    float x=clamp((p.x-120.)/226.,0.,1.);float w=mix(23.,20.,x)+38.*pow(smoothstep(.55,1.,x),2.);float r=length(p.yz-vec2(68,0));float b=max(max(r-w,120.-p.x),p.x-346.);b=max(b,-max(r-w+5.,240.-p.x));put(d,b*.6,METAL,vec3(1.,.7,.28));
    for(int i=0;i<4;i++){float c=136.+float(i)*40.;put(d,length(vec2(p.x-c,r-24.))-4.5,METAL,i%2==0?vec3(.9,.92,.95):vec3(.95,.45,.25));}put(d,length(vec2(p.x-344.,r-57.))-5.,METAL,vec3(1.,.78,.4));
    put(d,cap(p,vec3(118,54,10),vec3(92,26,10),6.,8.),METAL,vec3(.75,.77,.8));put(d,ball(p,150.,72.,24.,9.),GLOSS,vec3(.7,.02,.04));put(d,ball(p,30.,94.,0.,17.),METAL,vec3(1.,.72,.3));}`,
    pace: 0.8,
  },
  // Of plastic, and the best that there was.
  soaker: {
    map: `{put(d,cap(p,vec3(112,104,0),vec3(94,160,0),14.,16.),GLOSS,vec3(1.,.36,.02));put(d,length(vec2(length((p.xy-vec2(146,122))*vec2(1.,1.2))-17.,p.z))-3.5,GLOSS,vec3(1.,.36,.02));
    put(d,box(p,vec3(140,84,0),vec3(108,22,20),9.),GLOSS,vec3(.98,.82,.02));put(d,box(p,vec3(140,84,16),vec3(84,8,8),4.),GLOSS,vec3(.02,.5,.75));put(d,cap(p,vec3(78,40,0),vec3(184,40,0),27.,27.),GLOSS,vec3(.03,.62,.2));put(d,cap(p,vec3(206,40,0),vec3(222,40,0),13.,13.),GLOSS,vec3(1.,.36,.02));
    put(d,cap(p,vec3(240,78,0),vec3(326,78,0),15.,12.),GLOSS,vec3(1.,.36,.02));put(d,length(vec2(length(p.yz-vec2(78,0))-13.,p.x-334.))-7.,GLOSS,vec3(.02,.5,.75));put(d,cap(p,vec3(244,110,0),vec3(296,110,0),15.,15.),GLOSS,vec3(.02,.5,.75));for(int i=0;i<4;i++)put(d,length(vec2(length(p.yz-vec2(110,0))-15.,p.x-248.-float(i)*15.))-3.,GLOSS,vec3(.02,.4,.6));}`,
  },
  // It glows, and burns its way through the air.
  bullet: {
    map: `{float x=clamp((p.x-236.)/104.,0.,1.);float w=30.*sqrt(max(1.-x*x,0.));float r=length(p.yz-vec2(60,0));float b=max(r-w,236.-p.x)*.6;put(d,b,p.x<262.?METAL:GLOW,p.x<262.?vec3(1.,.7,.3):mix(vec3(1.1,.35,.03),vec3(1.7,1.1,.4),x));}`,
    paint: `{float x=clamp((q.x-4.)/250.,0.,1.);float n=fbm(vec3(q.x*.022,q.y*.05,3.)+fbm(vec3(q*.04,1.)));float y=abs(q.y-60.)/(52.*pow(x,.7)+3.);float e=smoothstep(1.,.25,y+(n-.5)*1.7)*smoothstep(0.,.2,x)*smoothstep(268.,232.,q.x)*smoothstep(60.,50.,abs(q.y-60.));vec3 k=mix(vec3(.9,.16,.01),vec3(1.,.85,.4),clamp(x*.7+n*.7-y*.6,0.,1.));c=vec4(k,e);}`,
  },
  drop: {
    paint: `{float x=clamp((q.x-4.)/346.,0.,1.);float n=fbm(vec3(q.x*.02,q.y*.04,5.)+fbm(vec3(q*.03,2.)));float w=46.*pow(x,.8)*sqrt(clamp((1.-x)*5.,0.,1.))+3.;float y=(q.y-60.)/w+(n-.5)*.9*(1.-x);float e=smoothstep(1.,.86,abs(y));float g=fbm(vec3(q.x*.016,q.y*.05,1.)+fbm(vec3(q*.03,4.))*.8)*1.15;vec3 k=mix(vec3(.05,.3,.6),vec3(.45,.8,.98),clamp(.55-y*.5+(g-.5),0.,1.));k=mix(k,vec3(1.),smoothstep(.66,.78,g)*.9);k=mix(k,vec3(1.),smoothstep(.2,.05,length(vec2((q.x-300.)/60.,(y+.45)*1.2))));k=mix(k,vec3(.02,.16,.4),smoothstep(.75,1.,abs(y))*.6);c=vec4(k,e*.95);}`,
  },
  boom: {
    paint: `{vec2 a=(q-120.)/112.;float r=length(a);vec3 f=vec3(a*2.4,4.);float n=fbm(f+fbm(f*2.)*1.3);float m=fbm(f+vec3(.1,.16,0.)+fbm(f*2.+vec3(.1,.16,0.))*1.3);float e=smoothstep(1.,.72,r+(n-.5)*1.1)*smoothstep(1.06,.96,r);float h=clamp(1.25-r*1.15+(n-.5)*1.6,0.,1.);vec3 k=mix(vec3(.09,.07,.07),vec3(.8,.14,.01),smoothstep(.15,.4,h));k=mix(k,vec3(1.,.6,.08),smoothstep(.38,.62,h));k=mix(k,vec3(1.,.96,.75),smoothstep(.62,.9,h));k*=clamp(.95+(m-n)*2.2,.5,1.4);c=vec4(clamp(k,0.,1.),e);}`,
  },
  // A piece of the dragon's fire.
  puff: {
    paint: `{vec2 a=(q-120.)/112.;float r=length(a);float t=atan(a.y,a.x);vec3 f=vec3(a*2.1,9.);float n=fbm(f+fbm(f*1.8+vec3(0.,0.,r*2.))*1.6);float lick=fbm(vec3(cos(t)*2.6,sin(t)*2.6,r*1.4+3.));float e=smoothstep(1.02,.45,r+(lick-.5)*1.3+(n-.5)*.5)*smoothstep(1.,.86,r);float h=clamp(1.2-r*1.05+(n-.5)*1.9,0.,1.);vec3 k=mix(vec3(.62,.06,.0),vec3(1.,.36,.02),smoothstep(.1,.42,h));k=mix(k,vec3(1.,.74,.16),smoothstep(.4,.68,h));k=mix(k,vec3(1.,.97,.78),smoothstep(.68,.95,h));c=vec4(k,e);}`,
  },
}
