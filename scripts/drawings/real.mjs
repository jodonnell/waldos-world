/*
 * As Juno draws them: what each would be made of if it were real. Every part is what goes into
 * map() of real.glsl, or into paint() if it has no body.
 */
const thing = (map, more = {}) => ({ map, ...more })

/* A fuzzy animal, mostly mouth, on real springs. */
const coil = (x) => `
  {float h=clamp((p.y-366.)/50.,0.,1.);float a=h*18.85;vec3 c=vec3(${x}.+cos(a)*15.,366.+h*50.,sin(a)*15.);
   put(d,(length(p-c)-4.2)*.55,METAL,vec3(.92,.9,.88));
   put(d,(length(p-vec3(${x}.,418.,0.)-vec3(clamp(p.x-${x}.,-13.,13.),0,0))-4.),METAL,vec3(.9));
   float f=ell(p,${x + 6}.,430.,4.,27.,11.,18.);fur(f,6.,vec3(.62,.12,.05));
   for(int i=0;i<3;i++)put(d,cap(p,vec3(${x + 18}.+float(i)*6.,430.,16.-float(i)*8.),vec3(${x + 29}.+float(i)*5.,438.,17.-float(i)*8.),3.4,.6),BONE,vec3(.12,.1,.09));}`
const paw = (s) => `
  {vec3 h=vec3(${240 + s * 162}.,272.,8.);float f=cap(p,vec3(${240 + s * 88}.,292.,0),vec3(${240 + s * 126}.,300.,4),17.,13.);f=sm(f,cap(p,vec3(${240 + s * 126}.,300.,4),h,13.,12.),9.);f=sm(f,length(p-h)-17.,8.);
   fur(f,10.,vec3(.72,.15,.05));for(int i=0;i<4;i++){float a=float(i)*.5-.75;put(d,cap(p,h+vec3(${s}.*cos(a)*13.,sin(a)*13.,6.),h+vec3(${s}.*cos(a)*30.,sin(a)*28.-3.,8.),4.,.5),BONE,vec3(.13,.11,.1));}}`
const hopper = {
  legBack: thing(coil(205), { pace: 0.8 }),
  legFront: thing(coil(275), { pace: 0.8 }),
  armBack: thing(paw(-1)),
  armFront: thing(paw(1)),
  body: thing(
    `{vec3 q=p;float f=ell(p,240.,290.,0.,84.,80.,72.);
     float r=length(p.xy-vec2(240,290));float crest=smoothstep(-20.,-75.,p.y-290.);
     float mouth=ell(p,250.,328.,66.,52.,22.,60.);f=max(f,-mouth);f=max(f,-(ball(p,208.,272.,64.,27.)));f=max(f,-(ball(p,284.,272.,64.,27.)));
     float n=fbm(p*.05);vec3 k=mix(vec3(.62,.09,.03),vec3(.95,.3,.05),n);k=mix(k,vec3(.95,.62,.25),crest*.85);k=mix(k,vec3(.9,.72,.5),smoothstep(30.,75.,p.y-290.));
     k=mix(k,vec3(.12,.03,.02),smoothstep(37.,28.,min(length(p.xy-vec2(208,272)),length(p.xy-vec2(284,272))))*step(0.,p.z));
     float spikes=0.;for(int i=0;i<5;i++){float a=float(i)*.42-.84;vec3 t=vec3(240.+sin(a)*150.,290.-cos(a)*(160.+20.*float(i%2)),0.);f=sm(f,cap(p,vec3(240.+sin(a)*60.,290.-cos(a)*60.,0.),t,26.,3.),14.);}
     fur(f,13.,k);
     put(d,ell(p,250.,328.,30.,54.,25.,30.),WET,vec3(.35,.03,.04));put(d,ell(p,250.,344.,56.,30.,11.,18.),WET,vec3(.78,.2,.22));
     put(d,teeth(p,vec3(204,311,66),vec3(296,311,66),9.,5.5,17.),BONE,vec3(.93,.87,.7));put(d,teeth(p,vec3(212,348,66),vec3(288,348,66),8.,5.,-14.),BONE,vec3(.93,.85,.66));
     eye(d,p,208.,272.,52.,25.,vec3(.95,.55,.05),vec3(.25,.05,1.));eye(d,p,284.,272.,52.,25.,vec3(.95,.55,.05),vec3(.1,.05,1.));}`,
    { comb: "vec3((p.x-240.)*.01,1.,.2)" },
  ),
}

/* An aubergine with a felt hat, and twigs for arms. */
const boot = (x) => `
  put(d,cap(p,vec3(${x}.,380.,0),vec3(${x}.,420.,0),6.5,5.5),WOOD,vec3(.42,.28,.16));
  {float b=sm(ell(p,${x}.,420.,0.,14.,16.,13.),ell(p,${x + 10}.,431.,4.,22.,9.,14.),8.);put(d,max(b,p.y-439.),SKIN,vec3(.24,.1,.045));put(d,box(p,vec3(${x + 8}.,437.,4.),vec3(25.,3.,15.),2.),CLAY,vec3(.05,.04,.035));}`
const thrower = {
  legBack: thing(boot(215)),
  legFront: thing(boot(265)),
  armBack: thing(
    `{float b=cap(p,vec3(190,285,0),vec3(156,306,6),7.,5.5);b=min(b,cap(p,vec3(156,306,6),vec3(130,334,8),5.5,4.));b=min(b,cap(p,vec3(130,334,8),vec3(108,340,12),3.,1.4));b=min(b,cap(p,vec3(130,334,8),vec3(118,360,8),3.,1.4));b=min(b,cap(p,vec3(130,334,8),vec3(138,358,10),2.8,1.3));b=min(b,cap(p,vec3(158,304,6),vec3(148,284,6),2.8,1.));put(d,b,WOOD,vec3(.48,.32,.19));put(d,ell(spin(p,vec3(146,278,6),.7),146.,276.,6.,5.,11.,2.),LEAF,vec3(.25,.5,.07));}`,
  ),
  armFront: thing(
    `{float b=cap(p,vec3(290,285,0),vec3(330,280,8),7.,5.5);b=min(b,cap(p,vec3(330,280,8),vec3(366,248,10),5.5,4.));b=min(b,cap(p,vec3(366,248,10),vec3(392,240,14),3.,1.4));b=min(b,cap(p,vec3(366,248,10),vec3(380,222,12),3.,1.4));b=min(b,cap(p,vec3(366,248,10),vec3(360,220,14),2.8,1.3));b=min(b,cap(p,vec3(334,278,8),vec3(346,298,8),2.8,1.));put(d,b,WOOD,vec3(.48,.32,.19));put(d,ell(spin(p,vec3(349,304,8),-.6),349.,304.,8.,5.,12.,2.),LEAF,vec3(.25,.5,.07));}`,
  ),
  body: thing(`{float b=sm(ell(p,240.,320.,0.,72.,76.,64.),ell(p,240.,246.,0.,56.,66.,50.),46.);b=max(b,-ell(p,250.,284.,56.,34.,12.,34.));
    put(d,b,GLOSS,mix(vec3(.075,.012,.11),vec3(.2,.03,.24),smoothstep(.45,.75,fbm(p*vec3(.05,.01,.05)))));
    put(d,ell(p,250.,284.,22.,38.,16.,28.),WET,vec3(.3,.02,.05));put(d,teeth(p,vec3(224,276,52),vec3(276,276,52),6.,4.2,11.),BONE,vec3(.92,.85,.68));put(d,teeth(p,vec3(230,293,50),vec3(272,293,50),5.,3.8,-8.),BONE,vec3(.92,.85,.68));
    eye(d,p,216.,242.,40.,20.,vec3(.25,.7,.2),vec3(.25,.08,1.));eye(d,p,272.,242.,40.,20.,vec3(.25,.7,.2),vec3(.1,.08,1.));
    put(d,cap(p,vec3(194,216,50),vec3(232,230,62),6.,4.5),SKIN,vec3(.12,.02,.15));put(d,cap(p,vec3(296,214,50),vec3(258,229,62),6.,4.5),SKIN,vec3(.12,.02,.15));
    float h=clamp((200.-p.y)/160.,0.,1.);float bend=h*h*46.;vec3 q=p-vec3(240.+bend,0,0);float w=mix(72.,5.,h)+2.5*sin(p.y*.17+atan(q.z,q.x)*2.);
    float hat=max(length(q.xz)-w,max(p.y-206.,38.-p.y))*.7;hat=sm(hat,ell(p,240.,204.,0.,100.,8.+3.*sin(p.x*.06),78.),14.);
    put(d,hat,CLOTH,vec3(.055,.13,.42));put(d,max(length(q.xz)-w-2.5,abs(p.y-182.)-9.)*.7,SKIN,vec3(.3,.14,.05));
    put(d,box(p,vec3(247,182,70),vec3(14,12,5),3.),METAL,vec3(1.,.72,.25));put(d,ball(p,288.,40.,0.,15.),METAL,vec3(1.,.72,.25));}`),
}

/* Boulders with moss on them, that have stood up. */
const lump = (x, y, z, a, b, c) =>
  `(ell(p,${x}.,${y}.,${z}.,${a}.,${b}.,${c}.)-(fbm(p*.045)-.5)*16.+abs(ns(p*.03+3.)-.5)*9.)*.7`
const GREY = "vec3(.44,.42,.38)"
const boulder = (s) => {
  const x = (v) => 240 + s * v
  return thing(`put(d,${lump(x(148), 226, 0, 56, 46, 44)},STONE,${GREY});put(d,${lump(x(182), 170, 6, 30, 46, 30)},STONE,vec3(.4,.38,.34));
    {float f=${lump(x(182), 104, 12, 46, 40, 42)};f=max(f,-cap(p,vec3(${x(166)}.,70.,60.),vec3(${x(166)}.,110.,60.),3.,3.));f=max(f,-cap(p,vec3(${x(184)}.,66.,62.),vec3(${x(184)}.,112.,62.),3.,3.));f=max(f,-cap(p,vec3(${x(202)}.,72.,56.),vec3(${x(202)}.,110.,56.),3.,3.));put(d,f,STONE,vec3(.5,.47,.42));}`)
}
const strong = {
  legBack: thing(
    `put(d,${lump(200, 392, 0, 32, 34, 30)},STONE,${GREY});put(d,max(${lump(204, 428, 6, 40, 20, 34)},p.y-439.),STONE,vec3(.36,.34,.31));`,
  ),
  legFront: thing(
    `put(d,${lump(280, 392, 0, 32, 34, 30)},STONE,${GREY});put(d,max(${lump(286, 428, 6, 40, 20, 34)},p.y-439.),STONE,vec3(.36,.34,.31));`,
  ),
  armBack: boulder(-1),
  armFront: boulder(1),
  body: thing(`{float b=${lump(240, 262, 0, 116, 86, 62)};b=sm(b,${lump(240, 340, 0, 88, 54, 56)},24.);b=max(b,-cap(p,vec3(180,262,84),vec3(300,270,84),4.,3.));b=max(b,-cap(p,vec3(240,210,86),vec3(236,330,80),4.,2.));
    put(d,b,STONE,${GREY});float v=abs(p.y-300.-14.*sin(p.x*.05)-8.*ns(p*.08));
    for(int i=0;i<16;i++){float a=float(i);vec3 c=vec3(150.+mod(a*67.,180.),212.+mod(a*41.,40.),46.+12.*h1(vec3(a)));put(d,ball(p,c.x,c.y,c.z,3.+2.*h1(vec3(a,1,2))),LEAF,i%3==0?vec3(.95,.8,.2):vec3(.92,.9,.95));}}`),
  head: thing(`{float b=${lump(240, 140, 14, 76, 66, 58)};b=max(b,-ell(p,246.,176.,74.,46.,15.,40.));b=max(b,-ell(p,210.,134.,74.,24.,14.,24.));b=max(b,-ell(p,276.,134.,74.,24.,14.,24.));
    put(d,b,STONE,vec3(.5,.47,.42));put(d,(ell(p,240.,112.,58.,66.,13.,22.)-(fbm(p*.08)-.5)*8.)*.7,STONE,vec3(.42,.4,.36));
    put(d,ball(p,212.,136.,50.,13.),GLOW,vec3(1.6,.62,.08));put(d,ball(p,276.,136.,50.,13.),GLOW,vec3(1.6,.62,.08));
    put(d,ell(p,246.,176.,34.,46.,18.,20.),STONE,vec3(.05,.045,.04));put(d,teeth(p,vec3(206,166,62),vec3(288,166,62),6.,7.,15.),STONE,vec3(.8,.76,.66));put(d,teeth(p,vec3(212,190,62),vec3(282,190,62),5.,6.,-11.),STONE,vec3(.8,.76,.66));
    for(int i=0;i<13;i++){float a=float(i)-6.;put(d,cap(p,vec3(240.+a*8.,84.+abs(a)*2.,10.),vec3(240.+a*13.,48.+abs(a)*5.+8.*h1(vec3(a+9.)),14.+4.*sin(a)),2.6,.4),LEAF,vec3(.28,.5,.07));}}`),
}

/* A kingfisher. */
const feathers = (dx, dy, dark) => {
  const row = (n, from, to, long, wide, z, color) =>
    `for(int i=0;i<${n};i++){float u=float(i)/${n - 1}.;float a=mix(${from},${to},u);vec3 s=vec3(${232 + dx}.-u*26.,${344 + dy}.-u*4.,${z}.-u*6.);vec3 e=s+vec3(-cos(a),-sin(a)*.9,0.)*(${long}.-u*22.);vec3 m=(s+e)*.5;vec3 q=spin(p,m,-atan(e.y-s.y,e.x-s.x));float l=length(e-s)*.5;float f=ell(q,m.x,m.y,m.z,l,${wide}.,3.2)-.6*sin((q.x+abs(q.y-m.y)*1.4)*1.3)*.5;f=max(f*.7,.6-abs(q.y-m.y)-9.*step(4.,abs(q.x-m.x)-l));vec3 k=${color};k*=.65+.5*smoothstep(-1.,1.,sin((q.x+abs(q.y-m.y)*1.4)*1.3));put(d,f,SKIN,k);}`
  return thing(
    row(
      9,
      "-.35",
      "1.",
      150,
      11,
      20,
      `mix(vec3(.02,.05,.16),vec3(.03,.2,.5),u)*${dark}`,
    ) +
      row(8, "-.3", ".95", 104, 11, 28, `vec3(.03,.32,.68)*${dark}`) +
      row(7, "-.25", ".9", 64, 12, 35, `vec3(.1,.55,.85)*${dark}`) +
      `fur(ell(p,${226 + dx}.,${348 + dy}.,34.,24.,17.,10.),4.,vec3(.05,.4,.78)*${dark});`,
    { pace: 0.7 },
  )
}
const bird = {
  wingFar: feathers(24, -18, 0.55),
  wingNear: feathers(0, 0, "1."),
  body: thing(
    `{float b=sm(ell(p,226.,366.,0.,80.,52.,46.),ell(p,296.,326.,0.,54.,48.,44.),30.);
     for(int i=0;i<4;i++){float a=float(i)*.16-.2;vec3 m=vec3(116.,358.+float(i)*10.,float(i)*3.);vec3 q=spin(p,m,a);put(d,ell(q,m.x,m.y,m.z,56.,9.,3.),SKIN,mix(vec3(.02,.1,.32),vec3(.04,.3,.62),float(i)/3.)*(.7+.4*sin(q.x*1.2)));}
     float under=smoothstep(-6.,12.,p.y-352.-(p.x-226.)*-.12+6.*ns(p*.1));vec3 k=mix(vec3(.02,.24,.62)*(.6+.9*smoothstep(.5,.75,ns(p*.28))),vec3(.86,.34,.05),under);
     float cheek=smoothstep(15.,8.,length((p.xy-vec2(262,352))*vec2(.7,1.)));k=mix(k,vec3(.92,.88,.8),cheek);k=mix(k,vec3(.92,.88,.8),smoothstep(16.,9.,length((p.xy-vec2(326,362))*vec2(.6,1.))));k=mix(k,vec3(.86,.36,.05),smoothstep(12.,6.,abs(p.y-332.-(p.x-280.)*.05))*smoothstep(240.,262.,p.x)*smoothstep(330.,300.,p.x)*.9);
     b=max(b,-ball(p,300.,318.,50.,19.));
     for(int i=0;i<5;i++){float a=float(i);b=sm(b,cap(p,vec3(284.-a*9.,290.+a*2.,0.),vec3(250.-a*15.,254.+a*13.,4.),8.,1.5),7.);}
     fur(b,5.5,k);eye(d,p,300.,318.,38.,17.,vec3(.35,.16,.05),vec3(.5,.1,.9));put(d,cap(p,vec3(278,298,50),vec3(318,309,48),4.,2.),SKIN,vec3(.03,.05,.1));
     put(d,cap(p,vec3(338,330,4),vec3(430,342,8),12.,1.5),BONE,vec3(.07,.065,.06));put(d,cap(p,vec3(336,346,4),vec3(414,350,8),9.,1.2),BONE,vec3(.75,.2,.07));
     for(int s=0;s<2;s++){float x=222.+float(s)*32.;put(d,cap(p,vec3(x,410,4),vec3(x,434,6),4.,3.5),SKIN,vec3(.85,.24,.1));for(int i=0;i<3;i++)put(d,cap(p,vec3(x,434,6),vec3(x+12.-float(i)*11.,438,14.-float(i)*8.),3.4,2.),SKIN,vec3(.85,.24,.1));}}`,
    { comb: "vec3(-1.,.35,0.)" },
  ),
}

/* A lizard, as large as a horse, with the wings of a bat. */
const GREEN = "mix(vec3(.07,.2,.06),vec3(.26,.42,.1),fbm(p*.03))"
const leather = (dark) =>
  thing(
    `{vec3 S=vec3(300,216,0);vec3 E=vec3(270,112,6);vec3 tips[5]=vec3[5](vec3(226,30,0),vec3(168,74,4),vec3(126,126,6),vec3(116,178,6),vec3(168,222,4));
     float sk=1e4;for(int i=0;i<4;i++){vec2 a=tips[i].xy,b=tips[i+1].xy,c=E.xy;vec2 e0=b-a,e1=c-b,e2=a-c,v0=p.xy-a,v1=p.xy-b,v2=p.xy-c;float s=sign(e0.x*e2.y-e0.y*e2.x);
      float k=min(min(s*(v0.x*e0.y-v0.y*e0.x)/length(e0),s*(v1.x*e1.y-v1.y*e1.x)/length(e1)),s*(v2.x*e2.y-v2.y*e2.x)/length(e2));vec2 mid=(a+b)*.5+(c-(a+b)*.5)*-.35;float bite=length(p.xy-mid)-length(e0)*.52;sk=min(sk,max(-k,-bite));}
     {vec2 a=tips[4].xy,b=S.xy,c=E.xy;vec2 e0=b-a,e1=c-b,e2=a-c,v0=p.xy-a,v1=p.xy-b,v2=p.xy-c;float s=sign(e0.x*e2.y-e0.y*e2.x);float k=min(min(s*(v0.x*e0.y-v0.y*e0.x)/length(e0),s*(v1.x*e1.y-v1.y*e1.x)/length(e1)),s*(v2.x*e2.y-v2.y*e2.x)/length(e2));sk=min(sk,-k);}
     float an=atan(p.y-E.y,p.x-E.x);float web=max(sk,abs(p.z-5.*sin(an*7.))-1.6)*.6;
     float vein=smoothstep(.06,.0,abs(fbm(p*.035)-.5));put(d,web,SKIN,mix(vec3(.5,.13,.06),vec3(.22,.04,.03),vein*.8)*${dark});
     float b=sm(cap(p,S,E,12.,8.),cap(p,E,tips[0],7.,2.5),6.);for(int i=1;i<5;i++)b=sm(b,cap(p,E,tips[i],5.,1.8),4.);put(d,b,SCALE,${GREEN}*${dark});
     put(d,cap(p,E,E+vec3(20,-24,6),4.5,.6),BONE,vec3(.16,.13,.1));}`,
    { pace: 0.7 },
  )
const limb = (x) =>
  thing(`{float b=sm(ell(p,${x}.,350.,0.,36.,34.,26.),cap(p,vec3(${x + 6}.,366,2),vec3(${x - 4}.,404,2),19.,13.),14.);b=sm(b,ell(p,${x + 10}.,422.,8.,28.,11.,20.),10.);put(d,b,SCALE,${GREEN});
    for(int i=0;i<4;i++){vec3 c=vec3(${x + 26}.+float(i%2)*4.,424.,22.-float(i)*10.);put(d,sm(1e3,cap(p,c-vec3(10,3,0),c,6.,5.),1.),SCALE,${GREEN});put(d,cap(p,c,c+vec3(15,9,1),4.2,.5),BONE,vec3(.1,.085,.07));}}`)
const flames = (x0, x1, top, bottom) => `
  {float x=(q.x-${x0}.)/${x1 - x0}.;float y=(${bottom}.-q.y)/${bottom - top}.;vec3 f=vec3(q*.03,1.);f.y=q.y*.017;float w=fbm(f+vec3(fbm(f*1.6)*1.7,0,0));float inside=smoothstep(0.,.06,x)*smoothstep(1.,.94,x);float h=(.42+.62*fbm(vec3(q.x*.022,3.,1.)))*smoothstep(0.,.16,x)*smoothstep(1.,.84,x);
   float e=smoothstep(0.,.5,(h-y)*1.5+(w-.5)*1.5)*smoothstep(-.02,.05,y);float hot=clamp((h-y)*1.7+(w-.45)*2.2,0.,1.);
   vec3 k=mix(vec3(.75,.08,.01),vec3(1.,.45,.05),smoothstep(.1,.45,hot));k=mix(k,vec3(1.,.83,.35),smoothstep(.4,.75,hot));k=mix(k,vec3(1.,.98,.85),smoothstep(.75,1.,hot));c=vec4(k,e*inside);}`
const dragon = {
  wingFar: leather(0.6),
  wingNear: leather("1."),
  tail: thing(`{float b=cap(p,vec3(180,286,0),vec3(112,268,0),46.,30.);b=sm(b,cap(p,vec3(112,268,0),vec3(80,200,0),30.,20.),16.);b=sm(b,cap(p,vec3(80,200,0),vec3(104,140,0),20.,13.),14.);b=sm(b,cap(p,vec3(104,140,0),vec3(92,80,0),13.,3.),10.);put(d,b,SCALE,${GREEN});
    for(int i=0;i<7;i++){float u=float(i)/6.;vec3 c=u<.5?mix(vec3(120,238,0),vec3(60,196,0),u*2.):mix(vec3(60,196,0),vec3(88,120,0),u*2.-1.);put(d,cap(p,c,c+vec3(-17.+u*4.,-13.+u*8.,0),6.,.6),BONE,vec3(.2,.16,.11));}}`),
  legBack: limb(215),
  legFront: limb(425),
  fire: { paint: flames(140, 410, 20, 236) },
  body: thing(`{float b=sm(ell(p,250.,278.,0.,112.,82.,72.),ell(p,400.,264.,0.,106.,80.,70.),46.);float belly=smoothstep(296.,322.,p.y+8.*sin(p.x*.03));vec3 k=mix(${GREEN},vec3(.72,.62,.36),belly);b-=belly*2.*abs(sin(p.x*.12));put(d,b,SCALE,k);
    for(int i=0;i<9;i++){float u=float(i)/8.;vec3 c=vec3(168.+u*290.,214.-52.*sin(.35+u*2.4),0.);put(d,cap(p,c+vec3(0,14,0),c+vec3(-9,-14,0),8.,.7),BONE,vec3(.24,.19,.12));}}`),
  head: thing(`{float n=cap(p,vec3(470,240,0),vec3(540,180,0),56.,48.);float b=sm(n,ell(p,556.,176.,4.,60.,50.,48.),20.);b=sm(b,cap(p,vec3(580,180,8),vec3(664,196,10),36.,22.),22.);b=sm(b,cap(p,vec3(556,222,6),vec3(646,240,8),24.,13.),14.);b=sm(b,cap(p,vec3(520,142,44),vec3(596,154,36),12.,8.),12.);
    b=max(b,-box(spin(p,vec3(650,220,20),-.12),vec3(650,220,20),vec3(56,8,70),4.));b=max(b,-ball(p,566.,166.,56.,20.));b=max(b,-ball(p,672.,186.,30.,5.));
    float belly=smoothstep(222.,240.,p.y);put(d,b,SCALE,mix(${GREEN},vec3(.72,.62,.36),belly));put(d,ell(p,628.,221.,6.,52.,9.,26.),WET,vec3(.36,.04,.05));
    put(d,teeth(p,vec3(604,208,34),vec3(684,214,20),9.,4.2,16.),BONE,vec3(.92,.86,.7));put(d,teeth(p,vec3(604,236,32),vec3(660,238,20),7.,3.8,-13.),BONE,vec3(.92,.86,.7));
    eye(d,p,566.,166.,42.,18.,vec3(1.,.42,.03),vec3(.55,.05,.85));
    for(int s=0;s<2;s++){float z=s==0?28.:-20.;float h=cap(p,vec3(530,138,z),vec3(506,88,z+6.),14.,9.);h=sm(h,cap(p,vec3(506,88,z+6.),vec3(526,30,z+4.),9.,1.5),8.);h-=.9*sin(p.y*.7);put(d,h*.8,BONE,vec3(.5,.4,.26));}
    for(int i=0;i<6;i++){float a=float(i);vec3 c=vec3(500.-a*8.,150.+a*17.,20.);put(d,cap(p,c,c+vec3(-34.+a*2.,-12.+a*4.,-4.),6.,.7),BONE,vec3(.26,.2,.13));}}`),
}

/* The world. */
const crown = (balls) => `
  {float s=1e4;${balls.map(([x, y, z, r]) => `s=sm(s,ell(p,${x}.,${y}.,${z}.,${r}.,${Math.round(r * 0.74)}.,${Math.round(r * 0.8)}.),24.);`).join("")}
   s+=(fbm(p*.03)-.5)*40.;if(s<d){if(s>7.)d=min(d,s*.6);else{vec3 w=yaw(spin(p,vec3(320,150,0),.62),vec3(320,150,0),.7)+13.*vec3(ns(p*.05),ns(p*.05+9.),ns(p*.05+23.));vec3 g=w/LEAFS;vec3 i=floor(g);vec3 r=h3(i);vec3 c=(i+.5+(r-.5)*.3)*LEAFS;vec3 q=w-c;q=spin(q,vec3(0),r.x*6.3);q=yaw(q,vec3(0),r.y*3.1);float l=ell(q,0.,0.,0.,LEAFS*.62,LEAFS*.36,.9);l=max(l,s-3.);float keep=step(.12,r.z);
     vec3 f=fract(g);float wall=min(min(min(f.x,1.-f.x),min(f.y,1.-f.y)),min(f.z,1.-f.z))*LEAFS+.35;l*=.7;wall*=.7;
     if(s<-26.)put(d,s+26.,LEAF,CORE);if(keep>.5&&l<wall)put(d,l,LEAF,mix(LEAF1,LEAF2,r.x)*(1.-.35*smoothstep(0.,-20.,s)));else d=min(d,wall);}}}`
const oak = `{float b=cap(p,vec3(320,446,0),vec3(316,300,0),28.,19.);b=sm(b,cap(p,vec3(320,430,0),vec3(276,446,10),16.,7.),16.);b=sm(b,cap(p,vec3(320,430,0),vec3(370,446,8),16.,7.),16.);b=sm(b,cap(p,vec3(316,310,0),vec3(214,214,0),13.,6.),12.);b=sm(b,cap(p,vec3(316,310,0),vec3(424,206,0),13.,6.),12.);b=sm(b,cap(p,vec3(316,306,0),vec3(322,140,0),16.,7.),10.);b-=(fbm(p*vec3(.12,.03,.12))-.5)*10.;put(d,max(b,p.y-444.)*.7,WOOD,BARK);}`
const leaves = (one, two, core, bark = "vec3(.34,.24,.16)", size = 11) => ({
  pace: 0.75,
  steps: 520,
  defines: {
    LEAF1: one,
    LEAF2: two,
    CORE: core,
    BARK: bark,
    LEAFS: `${size}.`,
  },
})

const crate = (c, b) => `box(p,vec3(${c}),vec3(${b}),2.)`
export const real = {
  hopper,
  thrower,
  strong,
  bird,
  dragon,
  tree0: thing(
    oak +
      crown([
        [200, 190, 0, 96],
        [440, 186, 0, 100],
        [320, 116, 0, 118],
        [320, 200, 20, 90],
      ]),
    leaves("vec3(.12,.27,.03)", "vec3(.36,.5,.07)", "vec3(.03,.07,.01)"),
  ),
  tree1: thing(
    oak +
      crown([
        [190, 170, 0, 88],
        [450, 172, 0, 90],
        [320, 104, 0, 124],
        [260, 210, 20, 66],
        [392, 206, 20, 66],
      ]),
    leaves("vec3(.72,.16,.03)", "vec3(.95,.55,.06)", "vec3(.2,.04,.01)"),
  ),
  // A pine, with snow on it.
  tree2: thing(
    `{put(d,(cap(p,vec3(320,446,0),vec3(320,30,0),18.,3.)-(fbm(p*vec3(.12,.03,.12))-.5)*7.)*.8,WOOD,BARK);
     for(int k=0;k<8;k++){float u=float(k)/7.;float y=386.-u*340.;float r=mix(150.,20.,u);vec3 q=p-vec3(320,y,0);float ra=length(q.xz);float a=atan(q.z,q.x)+float(k)*.7;float w=.78+.22*sin(a*9.);float top=ra*.42-6.;float th=mix(20.,5.,ra/r);float s=max(max(q.y-top-th,top-th-q.y),ra-r*w)*.55;s+=(ns(p*.25)-.5)*7.+(ns(p*.7)-.5)*3.;vec3 kk=mix(vec3(.03,.1,.035),vec3(.12,.24,.07),ns(p*.3));kk=mix(kk,vec3(.95,.97,1.05),smoothstep(-.1,.5,(top-q.y)/th+fbm(p*.06)-.55));put(d,s*.6,CLAY,kk);}}`,
    { ...leaves("vec3(0)", "vec3(0)", "vec3(0)"), pace: 0.6 },
  ),
  cloud: {
    paint: `{vec2 a=(q-vec2(180,128))/vec2(150,72);float s=1e3;s=min(s,length((q-vec2(96,140))/vec2(74,46))-1.);s=min(s,length((q-vec2(168,96))/vec2(78,70))-1.);s=min(s,length((q-vec2(250,120))/vec2(80,58))-1.);s=min(s,length((q-vec2(180,152))/vec2(140,34))-1.);
      vec3 f=vec3(q*.018,2.);float n=fbm(f+fbm(f*2.)*.7);float m=fbm(f+vec3(-.16,-.24,.1)+fbm(f*2.+vec3(-.16,-.24,0.))*.7);float e=smoothstep(.3,-.12,s+(n-.5)*1.15);e*=smoothstep(0.,26.,q.x)*smoothstep(360.,334.,q.x)*smoothstep(0.,16.,q.y)*smoothstep(220.,196.,q.y);
      float l=clamp(.95+(n-m)*2.6-(q.y-100.)*.0052,0.,1.);c=vec4(mix(vec3(.5,.56,.66),vec3(1.,.99,.96),l),e);}`,
  },
  sun: {
    paint: `{vec2 a=(q-180.)/100.;float r=length(a);float t=atan(a.y,a.x);float z=sqrt(max(0.,1.-r*r));vec3 s=vec3(a,z)*3.2;float n=fbm(s+fbm(s*2.2)*1.6);float g=1.-abs(2.*fbm(s*2.6+4.)-1.);vec3 k=mix(vec3(.75,.12,.0),vec3(1.,.5,.05),smoothstep(.3,.6,n));k=mix(k,vec3(1.,.9,.45),smoothstep(.55,.85,n*.6+g*.42));k*=.72+.4*z;k=mix(k,vec3(.25,.03,0.),smoothstep(.66,.74,ns(s*1.3+9.))*.75);
      float disc=smoothstep(1.,.985,r);float loops=fbm(vec3(cos(t)*3.,sin(t)*3.,r*2.6-1.));float cor=exp(-(r-1.)*mix(9.,2.8,smoothstep(.35,.72,loops)))*smoothstep(1.78,1.3,r)*.95;vec3 ck=mix(vec3(1.,.3,.02),vec3(1.,.82,.4),exp(-(r-1.)*7.));c=vec4(mix(ck,k,disc),max(disc,cor*step(.98,r)));}`,
  },
  // Two gulls.
  birds: thing(
    `for(int i=0;i<2;i++){float s=i==0?1.:.62;vec3 q=(p-(i==0?vec3(98,92,0):vec3(178,176,0)))/s;q=spin(q,vec3(0),i==0?-.16:.12);float x=abs(q.x);vec3 g=vec3(x,q.yz);
    float w=x<34.?mix(4.,-20.,x/34.):mix(-20.,2.,pow((x-34.)/44.,1.6));float wide=mix(17.,3.,clamp(x/80.,0.,1.));float f=max(max(abs(q.y-w)-mix(3.4,1.2,clamp(x/80.,0.,1.))-4.*smoothstep(12.,0.,x),abs(q.z+3.)-wide),x-80.)*.55;
    float body=sm(ell(q,0.,5.,4.,11.,10.,26.),f,7.);put(d,body*s*.8,SKIN,mix(vec3(.86,.87,.88),vec3(.04),smoothstep(56.,64.,x)));put(d,ball(q,0.,2.,27.,7.)*s,SKIN,vec3(.92));put(d,cap(q,vec3(0,3,33),vec3(3,8,42),2.8,1.2)*s,BONE,vec3(.95,.55,.05));put(d,ball(g,5.,.5,32.,1.5)*s,GLOSS,vec3(.01));}`,
    { pace: 0.8 },
  ),
  // A lollipop.
  spiral: thing(
    `{vec3 q=yaw(p,vec3(120,108,0),.25);vec2 a=q.xy-vec2(120,108);float r=length(a),t=atan(a.y,a.x);float w=r-t/6.2832*26.;float band=mod(w,26.)/26.;float f=max(r-94.,abs(q.z)-9.)-3.+1.6*cos(band*6.2832);vec3 k=band<.34?vec3(.82,.03,.08):band<.67?vec3(.95,.92,.86):vec3(.95,.55,.05);put(d,f*.7,GLOSS,k);put(d,cap(p,vec3(120,190,0),vec3(128,238,0),5.,5.),CLOTH,vec3(.9,.88,.82));}`,
  ),
  // A starfish.
  star: thing(
    `{vec2 a=p.xy-vec2(120,124);float t=atan(a.x,-a.y);float k=mod(t+.6283,1.2566)-.6283;float r=length(a);vec2 q=vec2(sin(k)*r,cos(k)*r);float w=mix(33.,7.,smoothstep(0.,104.,q.y));float f=length(vec3(q.x,max(q.y-96.,0.),p.z*1.5))-w;f-=2.6*smoothstep(.34,.1,cells(p.xy*.11).x);put(d,f*.6,SKIN,mix(vec3(.85,.24,.05),vec3(.98,.68,.38),smoothstep(.3,.12,cells(p.xy*.11).x)));}`,
  ),
  rocket: thing(
    `{vec2 q=vec2(length(p.xz-vec2(120,0)),p.y);float y=clamp((q.y-10.)/170.,0.,1.);float w=44.*pow(sin(clamp(y*.74+.02,0.,1.)*3.1416),.62);float b=max(max(q.x-w,q.y-180.),8.-q.y)*.6;put(d,b,METAL,q.y<66.||(q.y>146.&&q.y<158.)?vec3(.85,.06,.05):vec3(.93,.94,.96));
    put(d,length(vec2(length(p.xy-vec2(120,104))-20.,p.z-42.))-4.,METAL,vec3(1.,.75,.35));put(d,ell(p,120.,104.,38.,19.,19.,7.),GLOSS,vec3(.03,.12,.22));
    for(int i=0;i<3;i++){float a=float(i)*2.0944+.52;vec3 u=vec3(cos(a),0,sin(a));vec3 g=p-vec3(120,0,0);float al=dot(g,u);float ac=dot(g,vec3(-u.z,0,u.x));float f=max(max(abs(ac)-3.5,al-78.),max(-(p.y-112.-(al-30.)*.95),p.y-206.+(78.-al)*.6));f=max(f,20.-al);put(d,f*.6,METAL,vec3(.85,.06,.05));}
    put(d,cap(p,vec3(120,180,0),vec3(120,194,0),18.,26.),METAL,vec3(.3));}`,
    {
      paint: `{vec2 a=vec2((q.x-120.)/22.,(q.y-198.)/40.);float e=smoothstep(1.,.3,abs(a.x)*1.2+a.y*a.y*.8)*smoothstep(0.,.1,a.y);c=vec4(mix(vec3(1.,.5,.08),vec3(.75,.9,1.),smoothstep(.55,0.,a.y+abs(a.x)*.5)),e);}`,
    },
  ),
  // A goldfish.
  fish: thing(`{float b=sm(ell(p,96.,122.,0.,74.,48.,34.),cap(p,vec3(150,120,0),vec3(182,118,0),20.,9.),16.);vec2 v=cells(vec2(p.x*.09,p.y*.13));vec3 k=mix(vec3(.98,.3,.02),vec3(1.,.68,.2),smoothstep(.1,.6,v.x));k=mix(k,vec3(1.,.86,.62),smoothstep(130.,164.,p.y));put(d,b,GLOSS,k);
    for(int i=0;i<3;i++){vec3 c=i==0?vec3(206,92,0):i==1?vec3(206,146,0):vec3(100,66,0);float a=i==0?-.75:i==1?.75:.2;vec3 q=spin(p,c,-a);float f=ell(q,c.x,c.y,c.z,i==2?38.:36.,i==2?22.:18.,2.6)+.8*sin((q.y-c.y)*1.1+(q.x-c.x)*.1);put(d,f*.6,WET,vec3(1.,.42,.08));}
    {vec3 q=spin(p,vec3(104,146,34),.7);put(d,(ell(q,112.,146.,36.,22.,11.,2.4)+.6*sin(q.y*1.3))*.6,WET,vec3(1.,.45,.1));}eye(d,p,46.,108.,20.,13.,vec3(.9,.55,.1),vec3(-.35,0,1.));put(d,length(vec2(length((p.xy-vec2(22,128))*vec2(1.4,1.))-6.,p.z-8.))-3.,WET,vec3(.95,.45,.2));}`),
  // A crate.
  box: thing(`{vec3 C=vec3(120,136,0);vec3 q=yaw(p,C,.62);q.yz=mat2(cos(.42),sin(.42),-sin(.42),cos(.42))*(q.yz-C.yz)+C.yz;p=q;float b=${crate("120,136,0", "62,62,62")};float g=1e4;for(int i=-1;i<2;i++){g=min(g,abs(p.y-136.-float(i)*31.));}b=max(b,1.6-g);put(d,b,WOOD,vec3(.62,.4,.2));
    for(int i=-1;i<2;i+=2)for(int j=-1;j<2;j+=2){float a=float(i)*60.,e=float(j)*60.;put(d,${crate("120.+a,136,e", "10,67,10")},WOOD,vec3(.72,.5,.27));put(d,${crate("120,136.+a,e", "67,10,10")},WOOD,vec3(.7,.47,.25));put(d,${crate("120.+e,136.+a,0", "10,10,67")},WOOD,vec3(.7,.47,.25));}
    for(int i=0;i<2;i++){float a=i==0?1.:-1.;put(d,ball(p,120.+a*58.,82.,71.,3.),METAL,vec3(.5));put(d,ball(p,120.+a*58.,190.,71.,3.),METAL,vec3(.5));}}`),
  bolt: {
    paint: `{float g=0.;vec2 a[6]=vec2[6](vec2(150,6),vec2(96,66),vec2(132,92),vec2(84,140),vec2(122,164),vec2(74,236));for(int i=0;i<5;i++){vec2 b=q+vec2(fbm(vec3(q*.06,1.))-.5,fbm(vec3(q*.06,7.))-.5)*30.;vec2 e=a[i+1]-a[i],w=b-a[i];float h=clamp(dot(w,e)/dot(e,e),0.,1.);float l=length(w-e*h);g=max(g,1.6/max(l,.8));
      vec2 k=vec2(i%2==0?1.:-1.,.75)*(34.+10.*float(i));w=b-a[i+1];h=clamp(dot(w,k)/dot(k,k),0.,1.);l=length(w-k*h);g=max(g,.8*(1.-h*.8)/max(l,.6));}
      float s=smoothstep(4.,20.,min(min(q.x,240.-q.x),min(q.y+12.,250.-q.y)));vec3 k=mix(vec3(.25,.3,.95),vec3(.72,.86,1.),smoothstep(.1,.5,g));k=mix(k,vec3(1.),smoothstep(.6,1.2,g));c=vec4(k,clamp(g*2.6-.12,0.,1.)*s);}`,
  },
  skull:
    thing(`{vec3 q=yaw(p,vec3(120,110,0),-.35);p=q;float b=sm(ell(p,120.,88.,-6.,74.,68.,78.),ell(p,120.,138.,26.,48.,40.,44.),26.);b=sm(b,ell(p,164.,130.,34.,20.,12.,22.),12.);b=sm(b,ell(p,76.,130.,34.,20.,12.,22.),12.);b=sm(b,ell(p,120.,90.,66.,52.,11.,14.),12.);b=max(b,-ell(p,92.,112.,72.,20.,19.,34.));b=max(b,-ell(p,148.,112.,72.,20.,19.,34.));b=max(b,-sm(ell(p,114.,142.,74.,7.,14.,22.),ell(p,126.,142.,74.,7.,14.,22.),4.));b=max(b,-ell(p,170.,152.,20.,16.,20.,24.));b=max(b,-ell(p,70.,152.,20.,16.,20.,24.));
    put(d,b*.85,BONE,mix(vec3(.82,.74,.56),vec3(.05,.035,.025),max(smoothstep(24.,13.,min(length(p.xy-vec2(92,112)),length(p.xy-vec2(148,112))))*smoothstep(72.,56.,p.z),smoothstep(13.,7.,length((p.xy-vec2(120,143))*vec2(1.,.7))))));float j=sm(ell(p,120.,208.,40.,38.,15.,34.),cap(p,vec3(76,150,10),vec3(94,204,34),9.,11.),12.);j=sm(j,cap(p,vec3(164,150,10),vec3(146,204,34),9.,11.),12.);j=max(j,-ell(p,120.,204.,20.,28.,24.,34.));put(d,j,BONE,vec3(.8,.71,.53));
    vec3 g=p;float bow=(p.x-120.)*(p.x-120.)*.016;g.z+=bow;put(d,teeth(g,vec3(88,168,66),vec3(152,168,66),8.,4.2,15.)*.8,BONE,vec3(.88,.8,.6));put(d,teeth(g,vec3(90,200,66),vec3(150,200,66),8.,4.,-14.)*.8,BONE,vec3(.86,.77,.57));}`),
  saucer: thing(
    `{float b=ell(p,120.,112.,0.,110.,24.,100.);b=sm(b,ell(p,120.,100.,0.,70.,26.,64.),14.);b=max(b,-(abs(length(p.xz-vec2(120,0))-86.)-1.2));put(d,b*.8,METAL,vec3(.82,.84,.88));put(d,ell(p,120.,84.,0.,46.,46.,44.),GLOSS,vec3(.04,.2,.2));for(int i=0;i<12;i++){float a=float(i)*.5236;put(d,ball(p,120.+cos(a)*94.,121.,sin(a)*84.,6.),GLOW,i%2==0?vec3(1.5,.9,.2):vec3(.3,1.4,.9));}}`,
    {
      paint: `{float y=(q.y-132.)/104.;float w=mix(36.,92.,y);float e=smoothstep(w,w-16.,abs(q.x-120.))*smoothstep(0.,.08,y)*(1.-smoothstep(.6,1.,y))*.45;c=vec4(.8,1.,.8,e);}`,
    },
  ),
  house: thing(
    `{p=yaw(p,vec3(120,150,0),-.4);float w=${crate("120,168,0", "66,60,54")};vec3 bk=vec3(.55,.2,.12);float row=floor(p.y/9.);float u=p.x+p.z+mod(row,2.)*9.;float mort=max(smoothstep(1.6,.6,abs(mod(p.y,9.)-4.5-4.)),smoothstep(1.6,.6,abs(mod(u,18.)-9.)));bk*=.65+.7*h1(vec3(floor(u/18.),row,2.));bk=mix(bk,vec3(.6,.56,.5),mort);put(d,w+mort*.8,CLAY,bk);
    vec3 r=p-vec3(120,42,0);float roof=max(abs(r.x)*.68-r.y*.74-11.,abs(r.z)-64.);roof=max(roof,-(abs(r.x)*.68-r.y*.74-1.));roof=max(roof,r.y-72.);roof-=1.8*abs(sin(r.y*.42));put(d,roof*.7,CLAY,vec3(.2,.09,.07)*(.6+.8*h1(floor(vec3(p.z*.1+floor(r.y/7.5)*.5,r.y/7.5,1.)))));
    float gab=max(max(abs(r.x)*.68-r.y*.74-3.,abs(r.z)-53.),r.y-70.);put(d,gab,WOOD,vec3(.85,.78,.62));put(d,${crate("166,46,0", "10,34,10")},CLAY,vec3(.45,.17,.11));
    put(d,${crate("120,196,54", "17,32,3")},WOOD,vec3(.1,.26,.16));put(d,ball(p,131.,198.,59.,2.6),METAL,vec3(1.,.75,.3));for(int i=-1;i<2;i+=2){float x=120.+float(i)*42.;put(d,box(p,vec3(x,160,54),vec3(14,17,2.6),1.),WOOD,vec3(.9,.88,.82));put(d,box(p,vec3(x,160,56),vec3(10.5,13.5,2.),.5),GLOW,vec3(1.1,.72,.25));put(d,box(p,vec3(x,160,58),vec3(1.2,14,1.5),.4),WOOD,vec3(.9,.88,.82));put(d,box(p,vec3(x,160,58),vec3(11,1.2,1.5),.4),WOOD,vec3(.9,.88,.82));}
    put(d,(ell(p,120.,232.,10.,96.,9.,72.)-(ns(p*.4)-.5)*7.)*.6,LEAF,vec3(.2,.36,.05));}`,
    { pace: 0.8 },
  ),
  // A sunflower.
  flower:
    thing(`{put(d,cap(p,vec3(126,236,-8),vec3(120,90,-6),5.5,4.5),SKIN,vec3(.2,.38,.07));for(int i=0;i<2;i++){vec3 c=i==0?vec3(158,176,0):vec3(84,194,0);vec3 q=spin(p,c,i==0?.5:-.45);put(d,(ell(q,c.x,c.y,c.z,36.,17.,3.)+.8*sin((q.x-c.x)*.5+abs(q.y-c.y)*.7))*.6,LEAF,vec3(.2,.4,.06));}
    for(int r=0;r<2;r++){float n=18.;vec2 a=p.xy-vec2(120,80);float t=atan(a.y,a.x)+float(r)*.1745;float k=(floor(t/6.2832*n)+.5)/n*6.2832-float(r)*.1745;vec2 u=vec2(cos(k),sin(k));vec3 q=vec3(dot(a,u)-50.,dot(a,vec2(-u.y,u.x)),p.z-float(r)*4.-4.*sin(dot(a,u)*.05));put(d,(ell(q,0.,0.,0.,30.,8.5,2.6)+.3*sin(q.y*2.2))*.55,LEAF,mix(vec3(1.,.5,.02),vec3(1.,.78,.08),clamp(length(a)/80.,0.,1.))*1.5);}
    float s=ell(p,120.,80.,4.,34.,34.,15.);vec2 v=cells((p.xy-vec2(120,80))*.24);put(d,(s-2.4*smoothstep(.5,.1,v.x))*.6,CLAY,mix(vec3(.09,.04,.02),vec3(.42,.22,.06),smoothstep(12.,32.,length(p.xy-vec2(120,80)))));}`),
  mountains: thing(
    `{float g=1e4;for(int i=0;i<2;i++){vec3 c=i==0?vec3(88,36,0):vec3(178,104,-30);vec3 q=p-c;float t=atan(q.z,q.x);float r=length(q.xz);float ridge=(1.-abs(2.*fbm(vec3(cos(t)*2.,sin(t)*2.,float(i)*4.+r*.012))-1.));float h=r*(i==0?2.1:1.95)-ridge*(12.+r*.55)+(fbm(p*.07)-.5)*22.;g=min(g,(h-q.y)*.36);}g=max(g,p.y-226.);float hi=130.+(fbm(p*.05)-.5)*90.;vec3 k=mix(vec3(.93,.95,1.),vec3(.3,.28,.29),smoothstep(-14.,14.,p.y-hi));k=mix(k,vec3(.13,.19,.08),smoothstep(188.,214.,p.y+(fbm(p*.08)-.5)*40.));put(d,g,CLAY,k);}`,
    { pace: 0.7, steps: 420 },
  ),
  // One of those wooden people that are for drawing from.
  somebody:
    thing(`{vec3 W=vec3(.86,.62,.36);put(d,ell(p,120.,38.,0.,22.,28.,22.),WOOD,W);put(d,cap(p,vec3(120,64,0),vec3(120,74,0),7.,7.),WOOD,W*.8);put(d,sm(ell(p,120.,96.,0.,31.,24.,18.),ell(p,120.,112.,0.,22.,20.,15.),10.),WOOD,W);put(d,ball(p,120.,134.,0.,11.),WOOD,W*.8);put(d,ell(p,120.,148.,0.,24.,15.,16.),WOOD,W);
    for(int i=-1;i<2;i+=2){float s=float(i);vec3 a=vec3(120.+s*34.,86,0),e=s>0.?vec3(180,68,8):vec3(66,112,8),h=s>0.?vec3(194,30,12):vec3(54,148,14);put(d,ball(p,a.x,a.y,a.z,8.),WOOD,W*.8);put(d,cap(p,a,e,7.,6.),WOOD,W);put(d,ball(p,e.x,e.y,e.z,7.),WOOD,W*.8);put(d,cap(p,e,h,6.,5.),WOOD,W);put(d,ell(p,h.x+(s>0.?3.:0.),h.y+(s>0.?-13.:12.),h.z,7.,12.,5.),WOOD,W);
      vec3 b=vec3(120.+s*12.,160,0),k=vec3(120.+s*16.,190,6),f=vec3(120.+s*17.,216,0);put(d,cap(p,b,k,9.,7.),WOOD,W);put(d,ball(p,k.x,k.y,k.z,7.6),WOOD,W*.8);put(d,cap(p,k,f,7.,5.),WOOD,W);put(d,ell(p,f.x+5.,221.,6.,13.,5.5,9.),WOOD,W);}}`),
  cactus: thing(
    `{float b=1e4;vec3 gg=vec3(0);for(int i=0;i<5;i++){vec3 a=i==0?vec3(120,240,0):i==1?vec3(110,168,0):i==2?vec3(52,164,4):i==3?vec3(130,142,0):vec3(190,140,4);vec3 e=i==0?vec3(120,64,0):i==1?vec3(56,166,4):i==2?vec3(50,104,4):i==3?vec3(186,142,4):vec3(192,74,4);float r=i==0?40.:18.;vec3 q=p-a,u=e-a;float h=clamp(dot(q,u)/dot(u,u),0.,1.);q-=u*h;bool flat_=i==1||i==3;float t=flat_?atan(q.z,q.y):atan(q.z,q.x);float n=i==0?16.:10.;float f=length(q)-r-(i==0?3.4:1.8)*abs(cos(t*n*.5))*1.;
      float al=flat_?p.x:p.y;float row=(floor(al/13.)+.5)*13.;float ta=floor(t*n/6.2832+.5)*6.2832/n;vec3 o1=flat_?vec3(0,cos(ta),sin(ta)):vec3(cos(ta),0,sin(ta));vec3 c=a+u*h+o1*(r+3.);if(c.y<218.&&h>0.&&h<1.){if(flat_)c.x=row;else c.y=row;}for(int s=0;s<3;s++){vec3 v=normalize(o1+(flat_?vec3(float(s-1)*.8,.2,0):vec3(.2,float(s-1)*.8,0)));put(d,max(cap(p,c,c+v*11.,.9,.3)*.7,p.y-222.),BONE,vec3(.95,.88,.68));}
      b=sm(b,f,5.);}vec3 k=mix(vec3(.08,.2,.07),vec3(.24,.42,.14),fbm(p*.05));put(d,max(b,p.y-226.)*.75,SKIN,k);for(int i=0;i<9;i++){float a=float(i)*.7;put(d,ell(spin(p,vec3(120,10,0),a*.0),120.+cos(a)*9.,20.+sin(a*1.3)*3.,sin(a)*9.,6.,9.,4.),LEAF,vec3(1.,.2,.42));}}`,
    { pace: 0.75 },
  ),
  snail:
    thing(`{float b=cap(p,vec3(40,212,0),vec3(214,220,0),14.,5.);b=sm(b,cap(p,vec3(44,204,0),vec3(34,162,4),15.,13.),16.);b=sm(b,cap(p,vec3(80,206,0),vec3(150,206,0),18.,15.),12.);b=max(b,p.y-226.);b-=1.1*ns(p*.28);put(d,b*.8,WET,vec3(.52,.4,.26));put(d,cap(p,vec3(30,154,8),vec3(12,112,12),4.5,2.6),WET,vec3(.55,.42,.28));put(d,cap(p,vec3(40,154,0),vec3(58,106,4),4.5,2.6),WET,vec3(.55,.42,.28));put(d,ball(p,11.,109.,12.,5.),GLOSS,vec3(.02));put(d,ball(p,59.,103.,4.,5.),GLOSS,vec3(.02));put(d,cap(p,vec3(24,174,12),vec3(12,184,14),3.,1.6),WET,vec3(.55,.42,.28));
    vec2 a=p.xy-vec2(150,136);float t=atan(a.y,a.x)+.6;t=t<-3.1416?t+6.2832:t;float r=length(a);float s=1e4;vec3 k=vec3(0);for(int i=0;i<4;i++){float th=t+float(i)*6.2832;float R=7.6*exp(.0885*th*1.);float w=R*.42+3.;float f=length(vec2(r-R*1.35,p.z*.72))-w*1.02;if(f<s){s=f;k=mix(vec3(.32,.15,.06),vec3(.9,.66,.36),smoothstep(-.6,.7,sin(th*7.)+ns(p*.12)*1.2-.5));k=mix(k,vec3(.24,.1,.04),smoothstep(3.,1.,abs(r-R*1.35-3.)));}}put(d,s*.7,GLOSS,k);put(d,ball(p,150.,136.,0.,9.),GLOSS,vec3(.6,.36,.16));}`),
  grass: {
    paint: `for(int i=0;i<46;i++){float a=float(i);vec3 r=h3(vec3(a,3.,7.));float x0=52.+r.x*136.,h=70.+r.y*140.,le=(r.z-.5)*110.+(x0-120.)*.55;float y=(227.-q.y)/h;if(y<0.||y>1.)continue;float x=x0+le*y*y;float w=5.2*(1.-y)*(1.-y*.3)+.4;float l=(q.x-x)/w;float e=smoothstep(1.,.75,abs(l));vec3 k=mix(vec3(.05,.13,.02),vec3(.42,.6,.14),y*.75+r.y*.25)*(.72+.4*l+.35*smoothstep(.2,.0,abs(l)));c.rgb=mix(c.rgb,k*(.55+.45*a/46.)+.03,e);c.a=max(c.a,e);}`,
  },
  rock: thing(
    `{float b=box(p,vec3(180,46,0),vec3(170,30,60),10.);b=max(b,dot(p-vec3(180,60,0),normalize(vec3(.32,1.,.15)))-34.);b=max(b,dot(p-vec3(180,60,0),normalize(vec3(-.4,1.,.1)))-36.);b+=(.5-fbm(p*.04))*22.+abs(ns(p*.07)-.5)*8.;b=max(b,12.-p.y);put(d,b*.65,STONE,vec3(.36,.3,.27));}`,
    { pace: 0.8, moss: 0.3 },
  ),
  // A meteor.
  ball: thing(
    `{float b=ball(p,156.,122.,0.,62.)-(fbm(p*.05)-.5)*26.;b+=5.*smoothstep(.35,.1,cells(p.xy*.03).x);put(d,b*.7,fbm(p*.07+5.)>.52?STONE:GLOW,fbm(p*.07+5.)>.52?vec3(.16,.11,.09):mix(vec3(.75,.06,.0),vec3(1.5,.5,.06),smoothstep(.3,.7,fbm(p*.1))));}`,
    {
      moss: 0,
      paint: `{float x=(q.x-6.)/150.;float w=fbm(vec3(q.x*.014,q.y*.045,1.)+fbm(vec3(q*.03,3.)));float y=abs(q.y-122.)/(70.*pow(clamp(x,0.,1.),.55)+4.);float r=length(q-vec2(156,122));float e=smoothstep(1.05,.35,y+(w-.5)*1.9)*smoothstep(0.,.3,x)*smoothstep(172.,110.,q.x);e=max(e*step(58.,r),smoothstep(80.,60.,r)*smoothstep(56.,62.,r)*.8);vec3 k=mix(vec3(.85,.12,.01),vec3(1.,.72,.22),clamp(x*.8+w*.7-y*.5,0.,1.));c=vec4(k,e*smoothstep(238.,226.,q.x)*smoothstep(110.,92.,abs(q.y-122.)));}`,
    },
  ),
  // A chestnut, still in its shell.
  spiky: thing(
    `{float b=ball(p,120.,120.,0.,64.);put(d,b,SKIN,vec3(.3,.42,.08));vec3 n=normalize(p-vec3(120,120,0));for(int i=0;i<90;i++){float a=float(i);float z=1.-2.*(a+.5)/90.;float r=sqrt(1.-z*z);vec3 u=vec3(cos(a*2.4)*r,sin(a*2.4)*r,z);if(dot(u,n)>.55)put(d,cap(p,vec3(120,120,0)+u*60.,vec3(120,120,0)+u*(100.+14.*h1(vec3(a)))+vec3(3.*sin(a),3.*cos(a),0),3.6,.4)*.8,SKIN,mix(vec3(.4,.5,.12),vec3(.8,.72,.35),smoothstep(66.,108.,length(p-vec3(120,120,0)))));}}`,
    { pace: 0.6 },
  ),
  fire: { paint: flames(10, 230, -30, 228) },
}
