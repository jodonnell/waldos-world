/*
 * The tiger as three of the kids draw it: anime, abstract and weird, each cut into parts that
 * can be moved. All of it is SVG on a page of 900 by 620, and it looks to the left.
 */
const anime = () => {

 const HEAD="M250 190 C290 150 400 145 448 195 C490 240 492 330 455 375 C425 412 385 432 345 434 C300 432 262 412 236 376 C205 330 208 236 250 190Z"
 const BODY="M400 330 C470 280 610 285 690 325 C745 355 755 440 720 480 C640 510 480 510 420 480 C380 450 370 370 400 330Z"
 const leg=(x,y,h,w)=>`M${x} ${y} C${x-6} ${y+h*.5} ${x-4} ${y+h*.7} ${x-14} ${y+h-16} C${x-24} ${y+h} ${x-10} ${y+h+4} ${x+10} ${y+h+4} L${x+w} ${y+h+4} C${x+w+8} ${y+h-10} ${x+w} ${y+h*.5} ${x+w+6} ${y}Z`
 const LEGS=[leg(432,455,100,44),leg(648,455,100,46)],BACK=[leg(505,450,92,38),leg(600,450,92,38)]
 const TAIL="M715 380 C800 380 845 310 815 235 C805 205 770 200 772 225 C776 240 800 250 792 290 C780 335 745 345 705 345Z"
 const eye=(x,y,s,f)=>`<g transform="translate(${x} ${y}) scale(${s*f} ${s})"><path d="M-40 -8 C-34 -44 26 -50 40 -16 C44 14 30 44 0 46 C-26 44 -40 20 -40 -8Z" fill="#fff"/><clipPath id="e${x}"><path d="M-40 -8 C-34 -44 26 -50 40 -16 C44 14 30 44 0 46 C-26 44 -40 20 -40 -8Z"/></clipPath><g clip-path="url(#e${x})"><rect x="-50" y="-55" width="100" height="24" fill="#c9c6ee"/><ellipse cx="0" cy="2" rx="28" ry="40" fill="url(#iris)"/><ellipse cx="0" cy="0" rx="12" ry="20" fill="#120a2a"/><path d="M-26 -18 A28 40 0 0 1 26 -18 L26 -6 C10 -16 -10 -16 -26 -6Z" fill="#1b0f45" opacity=".75"/><path d="M-18 24 Q0 42 18 24 Q0 34 -18 24" fill="#fff6a8"/></g><ellipse cx="-11" cy="-16" rx="10" ry="13" fill="#fff"/><circle cx="12" cy="18" r="5.5" fill="#fff"/><circle cx="17" cy="4" r="2.6" fill="#fff"/><path d="M-50 -2 C-42 -52 26 -62 48 -22 C40 -34 14 -44 -8 -40 C-28 -36 -38 -20 -40 -2Z" fill="#150c24"/><path d="M-50 -2 L-58 -14 L-42 -20Z M-45 -20 L-54 -34 L-34 -36Z" fill="#150c24"/><path d="M-22 47 Q0 54 22 44" stroke="#150c24" stroke-width="3" fill="none"/></g>`
 const st='stroke="#1a0f2b" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"'
 const cel=(id,d,base,shade,ox,oy)=>`<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${shade}"/><g clip-path="url(#${id})"><path d="${d}" fill="${base}" transform="translate(${ox} ${oy})"/></g>`
 const strp=[[520,292,-6,70],[570,286,0,82],[622,290,6,78],[672,306,14,66]].map(([x,y,t,h])=>`<path d="M${x-12} ${y} C${x-6+t} ${y+h*.5} ${x+t} ${y+h*.8} ${x+4+t} ${y+h} C${x+8+t} ${y+h*.7} ${x+16+t} ${y+h*.4} ${x+14} ${y}Z" fill="#2a1540"/>`).join("")
 const near=(d,x,id)=>cel(id,d,"#ffa52e","#e0592c",-12,0)+`<path d="${d.replace("Z","")}" fill="none" ${st}/><path d="M${x-2} 490 q22 10 46 0 M${x-6} 515 q24 10 50 0" stroke="#2a1540" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M${x} 545 v12 M${x+15} 545 v13" ${st}/>`
 const far=(d)=>`<path d="${d}" fill="#c9502f" ${st}/>`
 const trunk=` ${cel("bd",BODY,"#ffa52e","#e0592c",-14,-42)}<g clip-path="url(#bd)">${strp}<path d="M400 500 C480 455 640 455 740 500 L740 540 L400 540Z" fill="#fff0dc"/></g><path d="${BODY}" fill="none" ${st}/>
`
 return {
  defs:`<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#2b3fd6"/><stop offset=".55" stop-color="#7a6bff"/><stop offset="1" stop-color="#ffb3d9"/></linearGradient><linearGradient id="iris" x2="0" y2="1"><stop stop-color="#3b0fa0"/><stop offset=".5" stop-color="#1fb2ff"/><stop offset="1" stop-color="#9dfff0"/></linearGradient><linearGradient id="hair" x2=".3" y2="1"><stop stop-color="#ffe45c"/><stop offset=".5" stop-color="#ff9a1f"/><stop offset="1" stop-color="#ff4f3a"/></linearGradient><filter id="glow"><feGaussianBlur stdDeviation="16"/></filter></defs>`,
  joints:{neck:[410,375],tail:[708,362],nearFront:[455,462],nearHind:[671,462],farFront:[524,455],farHind:[619,455]},ground:561,middle:478,scale:0.3,
  parts:{
   tail:` ${cel("tl",TAIL,"#ff9d2e","#d9542b",-8,-8)}<path d="${TAIL}" fill="none" ${st}/><path d="M806 222 C800 200 768 198 772 225 C776 240 790 240 800 250Z" fill="#2a1540"/>
`,
   farFront:far(BACK[0]),farHind:far(BACK[1]),
   body:trunk,
   bald:trunk.replace(strp,"").replaceAll("#ffa52e","#ffd0c2").replaceAll("#e0592c","#ee9c98").replaceAll("#fff0dc","#ffe4da"),
   nearFront:near(LEGS[0],432,"l0"),nearHind:near(LEGS[1],648,"l1"),
   head:` <path d="M236 200 L196 92 L322 158Z M456 200 L512 96 L392 156Z" fill="#ff8a24" ${st}/><path d="M238 182 L215 122 L286 164Z M456 184 L492 126 L418 160Z" fill="#ff9fc4"/>
 ${cel("hd",HEAD,"#ffb23a","#ea6a2c",-12,-16)}<g clip-path="url(#hd)"><path d="M250 370 C270 320 420 320 440 372 C420 440 270 440 250 370Z" fill="#fff4e4"/><path d="M208 300 l44 10 l-42 14Z M210 335 l38 4 l-34 16Z M482 300 l-40 10 l40 14Z M478 335 l-36 4 l30 16Z" fill="#2a1540"/><path d="M230 180 H470 V236 C420 214 280 214 230 242Z" fill="#c4481f" opacity=".5"/></g><path d="${HEAD}" fill="none" ${st}/>
 ${eye(290,300,1.12,1)}${eye(408,300,1.12,-1)}
 <ellipse cx="248" cy="362" rx="20" ry="9" fill="#ff7f9d" opacity=".7"/><ellipse cx="446" cy="360" rx="18" ry="9" fill="#ff7f9d" opacity=".7"/><path d="M236 366 l8 -9 M246 367 l8 -9 M438 364 l8 -9 M448 364 l7 -9" stroke="#e0436e" stroke-width="2.5"/>
 <path d="M341 352 q8 -5 16 0 q-3 9 -8 10 q-5 -1 -8 -10Z" fill="#7a2140"/><path d="M314 374 Q332 384 349 370 Q368 384 388 372 C386 414 364 424 350 424 C334 424 316 412 314 374Z" fill="#7d1436" ${st} stroke-width="4"/><path d="M326 404 Q350 388 376 402 Q364 421 350 422 Q336 421 326 404Z" fill="#ff7a94"/><path d="M320 378 l5 19 l10 -15Z M382 376 l-5 19 l-9 -15Z" fill="#fff"/>
 <path d="M238 246 L196 248 L226 222 L188 196 L238 196 L222 142 L274 172 L292 96 L326 160 L366 82 L384 162 L440 112 L434 180 L498 168 L462 218 L506 244 L458 250 L446 226 L432 262 L414 214 L388 258 L372 206 L340 262 L330 206 L296 252 L288 214 L256 264Z" fill="url(#hair)" ${st}/><path d="M250 196 L272 190 L288 200 L300 180 L322 194 L344 176 L362 194 L388 180 L402 198 L432 190 L424 206 L400 210 L386 200 L364 210 L344 194 L324 210 L302 198 L286 212 L268 202Z" fill="#fffbd0" opacity=".9"/>
 <path d="M486 205 c14 2 20 14 14 24 M508 190 c4 14 -2 22 -14 26 M478 222 c10 8 22 6 26 -4" stroke="#ff2d55" stroke-width="7" fill="none" stroke-linecap="round" transform="translate(28 -52)"/>`,
  }}
}
const abstract = () => {

 const O="#f26419",K="#14110f",C="#f3e9d2",B="#1d4e89",Y="#f6ae2d",Rr="#c1121f",T="#2a9d8f",P="#e8b4bc"
 const trunk=`<g><path d="M360 230 A230 190 0 0 1 790 430 L360 430Z" fill="${O}"/><rect x="430" y="196" width="222" height="222" fill="${Y}" transform="rotate(12 545 305)" style="mix-blend-mode:multiply"/><path d="M640 262 A230 190 0 0 1 790 430 L700 430Z" fill="${B}"/><circle cx="700" cy="330" r="40" fill="${Rr}"/><path d="M700 290 a40 40 0 0 1 0 80Z" fill="${P}"/></g>`
 let bars="";for(let i=0;i<9;i++)bars+=`<rect x="${405+i*40}" y="${215+Math.abs(i-4)*13}" width="${i%3===0?20:11}" height="${215-Math.abs(i-4)*13}" fill="${K}" transform="rotate(${(i-4)*2.5} ${405+i*40} 430)"/>`
 const legs=[[385,B],[470,Rr],[640,K],[735,Y]].map(([x,c],i)=>`<path d="${i%2?`M${x} 424 h56 l-28 146Z`:`M${x} 424 h50 v146 h-50Z`}" fill="${c}"/><path d="M${x-14} 570 a34 34 0 0 1 68 0Z" fill="${i%2?K:O}"/>`)

 return {
  defs:"",
  joints:{neck:[395,335],tail:[782,398],nearFront:[410,428],farFront:[498,428],farHind:[665,428],nearHind:[763,428]},ground:570,middle:440,scale:0.28,
  parts:{
   tail:`<g fill="none" stroke-width="20"><path d="M780 400 A70 70 0 0 0 850 330" stroke="${K}"/><path d="M850 330 A60 60 0 0 0 790 270" stroke="${O}"/><path d="M790 270 A34 34 0 0 1 790 202" stroke="${K}"/></g><circle cx="800" cy="200" r="17" fill="${Y}"/>`,farFront:legs[1],farHind:legs[2],nearFront:legs[0],nearHind:legs[3],
   body:trunk+bars,bald:trunk.replaceAll(O,P).replaceAll(Y,C),
   head:`<circle cx="255" cy="285" r="165" fill="${O}"/><path d="M255 120 A165 165 0 0 1 255 450Z" fill="${Y}"/><path d="M90 285 A165 165 0 0 0 255 450 L255 285Z" fill="${Rr}"/><path d="M100 60 L222 128 L112 205Z" fill="${B}"/><path d="M128 95 L190 130 L134 168Z" fill="${P}"/><path d="M400 40 L300 130 L418 190Z" fill="${K}"/><path d="M386 78 L330 130 L394 162Z" fill="${T}"/>`+[0,1,2].map(i=>`<path d="M${200+i*42} ${128-(i%2)*10} h22 l-11 ${72+(i%2)*24}Z" fill="${K}"/><path d="M${410-i*6} ${250+i*42} v22 l-72 -11Z" fill="${K}"/><path d="M${96+i*5} ${262+i*40} v20 l64 -10Z" fill="${C}"/>`).join("")+`<circle cx="190" cy="250" r="50" fill="${C}"/><circle cx="190" cy="250" r="33" fill="${T}"/><circle cx="190" cy="250" r="16" fill="${K}"/><circle cx="198" cy="242" r="6" fill="${C}"/><rect x="288" y="196" width="88" height="88" fill="${C}" transform="rotate(8 332 240)"/><path d="M288 240 a44 44 0 0 1 88 0Z" fill="${B}" transform="rotate(8 332 240)"/><circle cx="332" cy="244" r="13" fill="${K}"/><path d="M228 306 h58 l-29 34Z" fill="${K}"/><path d="M257 340 v24" stroke="${K}" stroke-width="7"/><rect x="172" y="364" width="170" height="44" fill="${K}"/>${[0,1,2,3,4,5].map(i=>`<path d="M${174+i*28} ${i%2?408:364} h28 l-14 ${i%2?-32:32}Z" fill="${i===3?Y:C}"/>`).join("")}`+`<g stroke="${K}" stroke-width="5">${[0,1,2].map(i=>`<path d="M150 ${330+i*14} L20 ${300+i*36}"/><path d="M350 ${330+i*12} L450 ${304+i*24}"/>`).join("")}</g>`,
  }}
}
const weird = () => {

 const sk="#e9a58c",skd="#b8604f",st='stroke="#3a1420" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"'
 const eye=(x,y,r,a,c="#6f8f2a")=>`<g transform="translate(${x} ${y})"><circle r="${r*1.16}" fill="${skd}"/><circle r="${r}" fill="url(#ball)"/>${[0,1,2,3,4,5,6].map(i=>{const t=i*.9+x;return `<path d="M${r*.95*Math.cos(t)} ${r*.95*Math.sin(t)} Q${r*.7*Math.cos(t+.3)} ${r*.7*Math.sin(t+.3)} ${r*.55*Math.cos(t)} ${r*.55*Math.sin(t)}" stroke="#d23b3b" stroke-width="${r*.03}" fill="none"/>`}).join("")}<g transform="translate(${r*.34*Math.cos(a)} ${r*.34*Math.sin(a)})"><circle r="${r*.48}" fill="${c}"/><circle r="${r*.48}" fill="none" stroke="#1e2a08" stroke-width="${r*.07}"/><circle r="${r*.22}" fill="#0a0508"/><circle cx="${-r*.15}" cy="${-r*.17}" r="${r*.1}" fill="#fff"/></g></g>`
 const shoe=(x,y,c)=>`<path d="M${x-14} ${y-20} L${x+16} ${y-20} L${x+16} ${y+8} L${x-52} ${y+8} C${x-56} ${y-12} ${x-28} ${y-10} ${x-14} ${y-20}Z" fill="${c}" ${st}/><rect x="${x-54}" y="${y+7}" width="72" height="7" fill="#1a0c10"/><path d="M${x-26} ${y-10} l10 6 M${x-18} ${y-15} l10 6" stroke="#fff" stroke-width="3"/>`
 const leg=(x,y,k,h,c)=>`<path d="M${x} ${y} Q${x+k} ${y+h*.45} ${x+k*.3} ${y+h*.5} T${x} ${y+h}" fill="none" stroke="#3a1420" stroke-width="29"/><path d="M${x} ${y} Q${x+k} ${y+h*.45} ${x+k*.3} ${y+h*.5} T${x} ${y+h}" fill="none" stroke="${sk}" stroke-width="23"/><path d="M${x+k*.3-9} ${y+h*.5} q9 9 18 0" stroke="${skd}" stroke-width="3" fill="none"/>${[0,1,2,3,4].map(i=>`<path d="M${x-8+i*4} ${y+h*.7+i*5} l-7 5" stroke="#3a1420" stroke-width="1.5"/>`).join("")}<rect x="${x-15}" y="${y+h-42}" width="30" height="26" fill="#fff" ${st}/><path d="M${x-14} ${y+h-35} h28 M${x-14} ${y+h-28} h28" stroke="#d33" stroke-width="3"/>${shoe(x,y+h,c)}`
 const hand=(x,y,r,f=1)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${f} 1)"><path d="M-20 60 L-22 10 C-34 -6 -46 -14 -50 -26 C-48 -36 -38 -34 -24 -16 L-24 -66 C-22 -78 -10 -78 -9 -66 L-7 -24 L-4 -80 C-2 -92 10 -92 11 -80 L10 -24 L18 -72 C22 -84 33 -80 31 -68 L25 -18 L36 -48 C42 -58 51 -52 48 -42 L32 14 L24 60Z" fill="${sk}" ${st}/><path d="M-22 -68 q6 -7 12 0 M-2 -82 q6 -7 11 0 M20 -74 q6 -6 10 1 M38 -48 q5 -5 9 1" stroke="#e33d5b" stroke-width="7" fill="none" stroke-linecap="round"/></g>`
 let teeth="";for(let i=0;i<11;i++)teeth+=`<path d="M${452+i*21} ${382+Math.sin(i/10*3.14)*-14} h20 v${20+(i*7)%9} q-10 8 -20 0Z" fill="${i===4?"#e7b52c":"#f6efd8"}" stroke="#7a6a50" stroke-width="1.5"/><path d="M${454+i*21} ${440+Math.sin(i/10*3.14)*10} h19 v-${16+(i*5)%8} q-9 -7 -19 0Z" fill="#efe6c8" stroke="#7a6a50" stroke-width="1.5"/>`
 const BODY="M300 330 C340 240 440 300 500 262 C580 215 640 300 710 262 C790 240 830 330 790 400 C770 470 700 430 640 462 C570 492 500 446 430 466 C350 480 280 420 300 330Z"

 const trunk=` <g filter="url(#wob)"><path d="${BODY}" fill="url(#fl)" ${st}/><g clip-path="url(#wb)"><path d="M380 250 q-20 60 10 100 M440 250 q24 50 0 90 M530 230 q-24 50 6 110 M600 220 q26 60 -4 110 M670 250 q-20 50 10 100 M735 230 q24 70 -8 130" fill="none" stroke="#2a0f1c" stroke-width="20" stroke-linecap="round"/></g>
 <path d="M440 412 C480 352 650 352 694 412 C650 466 480 466 440 412Z" fill="#5c0f22" stroke="#d4405a" stroke-width="15"/>${teeth}</g>
 <path d="M560 440 C566 500 600 520 588 556 C580 580 548 570 552 546 C556 520 534 490 536 440Z" fill="#e8607c" ${st}/><path d="M556 450 C558 500 574 520 570 550" stroke="#a82c48" stroke-width="3" fill="none"/>
 ${eye(470,318,17,1)}${eye(566,300,22,2.4,"#3a6fb0")}${eye(642,328,13,.2,"#8a3fb0")}${eye(706,318,19,3)}`
 const stripes=`<g clip-path="url(#wb)"><path d="M380 250 q-20 60 10 100 M440 250 q24 50 0 90 M530 230 q-24 50 6 110 M600 220 q26 60 -4 110 M670 250 q-20 50 10 100 M735 230 q24 70 -8 130" fill="none" stroke="#2a0f1c" stroke-width="20" stroke-linecap="round"/></g>`
 return {
  defs:`<defs><radialGradient id="ball" cx=".4" cy=".35"><stop stop-color="#fffdf2"/><stop offset=".7" stop-color="#f1e6cf"/><stop offset="1" stop-color="#c79a86"/></radialGradient><linearGradient id="fl" x2="0" y2="1"><stop stop-color="#f58a2a"/><stop offset=".6" stop-color="#e0663a"/><stop offset="1" stop-color="#a8324a"/></linearGradient><filter id="wob"><feTurbulence baseFrequency=".012" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="16"/></filter><filter id="pap"><feTurbulence baseFrequency=".7" numOctaves="3"/><feColorMatrix values="0 0 0 0 .2 0 0 0 0 .1 0 0 0 0 .05 0 0 0 .3 0"/></filter><clipPath id="wb"><path d="${BODY}"/></clipPath></defs>`,
  joints:{neck:[318,372],tail:[785,322],nearFront:[352,425],farFront:[455,430],farHind:[640,430],nearHind:[752,405]},ground:574,middle:450,scale:0.28,
  parts:{
   tail:` <path d="M790 320 C860 330 880 250 835 215" fill="none" stroke="#3a1420" stroke-width="30"/><path d="M790 320 C860 330 880 250 835 215" fill="none" stroke="#ee7f33" stroke-width="24"/><path d="M838 312 l18 12 M855 280 l24 2 M852 246 l22 -10" stroke="#3a1420" stroke-width="9"/>${hand(822,170,-22)}
`,
   farFront:leg(410,440,-26,120,"#2b2b2b")+leg(500,440,22,120,"#2b9c56"),farHind:leg(590,440,-24,120,"#c42b2b")+leg(690,430,26,130,"#2b56c4"),
   nearFront:leg(350,430,20,130,"#d64fa0"),nearHind:leg(750,410,30,150,"#e0a020"),
   body:trunk,bald:trunk.replace(stripes,"").replace('url(#fl)',"#f0b3a0"),
   head:` <path d="M330 350 C300 330 290 330 262 340" fill="none" stroke="#3a1420" stroke-width="50"/><path d="M340 352 C300 330 290 330 262 340" fill="none" stroke="#ee7f33" stroke-width="44"/>
 <path d="M160 175 L118 60 L226 128Z M300 165 L352 62 L252 124Z" fill="#ee7f33" ${st}/>${hand(120,86,-28)}${hand(350,88,28,-1)}
 ${eye(228,252,128,2.6)}<path d="M98 214 C130 100 330 100 360 214 C310 150 150 150 98 214Z" fill="#ee7f33" ${st}/><path d="M160 150 l-6 34 M205 128 l0 34 M252 128 l4 34 M298 150 l10 32" stroke="#2a0f1c" stroke-width="13" stroke-linecap="round"/>${[0,1,2,3,4,5,6,7].map(i=>`<path d="M${120+i*31} ${188-Math.sin(i/7*3.14)*34} q-6 -18 ${(i-3.5)*5} -30" stroke="#1a0c10" stroke-width="5" fill="none" stroke-linecap="round"/>`).join("")}
 <path d="M160 392 C186 366 206 380 226 384 C248 378 268 366 294 390 C270 430 186 432 160 392Z" fill="#d4213f" ${st}/><path d="M168 394 C200 386 250 386 288 393 C250 402 200 402 168 394Z" fill="#fff" ${st}/><path d="M190 388 v10 M210 386 v14 M230 386 v14 M250 386 v13 M270 389 v9" stroke="#3a1420" stroke-width="2"/><path d="M190 414 q30 8 60 0" stroke="#ff91a6" stroke-width="5" fill="none"/>
 <g transform="translate(236 122) rotate(-8)"><rect x="-46" y="-8" width="92" height="12" rx="5" fill="#241018" ${st}/><rect x="-29" y="-64" width="58" height="58" fill="#241018" ${st}/><rect x="-29" y="-24" width="58" height="12" fill="#c42b2b"/><path d="M12 -64 c4 -20 20 -16 16 -34" fill="none" stroke="#3b7a2a" stroke-width="5"/><circle cx="30" cy="-106" r="12" fill="#fff" ${st}/><circle cx="27" cy="-105" r="5" fill="#000"/></g>
`,
  }}
}
export const flat = { anime: anime(), abstract: abstract(), weird: weird() }
