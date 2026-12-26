/* The lamp for the quiet few minutes: a clay diya with a flame, and a row of seven little ones below it
   that light up as the session goes on. createDiya(svg) returns { flame(seconds), lit(0..1), still() }.
   Nothing moves by itself: the page calls flame() on each frame while a session is playing. */
(function(){
'use strict';
const NS='http://www.w3.org/2000/svg';
const el=(tag,attrs,parent)=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.append(e);return e};
const GENDA='#FFB31A',LIGHT='#FFD166',MILK='#FFF8E7',CLAY='#C4572A',CLAY_DARK='#8F3416',CLAY_LIGHT='#E07B45';
const f=n=>n.toFixed(1);

/* A teardrop, h tall and w wide at its fullest, leaning by `lean` at the tip. Its foot is at 0,0. */
const drop=(h,w,lean)=>`M0 0C${f(-w*.72)} ${f(-h*.04)} ${f(-w*.62)} ${f(-h*.42)} ${f(-w*.2+lean*.4)} ${f(-h*.68)}C${f(lean*.6)} ${f(-h*.82)} ${f(lean*.9)} ${f(-h*.92)} ${f(lean)} ${f(-h)}C${f(w*.12+lean)} ${f(-h*.8)} ${f(w*.66+lean*.3)} ${f(-h*.5)} ${f(w*.52)} ${f(-h*.2)}C${f(w*.42)} ${f(-h*.05)} ${f(w*.2)} 0 0 0Z`;

function bowl(parent,k){
  const g=el('g',{transform:`scale(${k})`},parent);
  /* the far rim, the oil, then the near side with its pinched lip */
  el('path',{fill:CLAY_DARK,d:'M-92 0C-92 -17 -50 -26 0 -26C50 -26 92 -17 104 -6C92 12 50 20 0 20C-50 20 -92 14 -92 0Z'},g);
  el('path',{fill:'#5A2310',d:'M-78 -2C-74 -13 -42 -19 0 -19C40 -19 74 -13 86 -5C72 6 40 11 0 11C-42 11 -76 8 -78 -2Z'},g);
  el('path',{fill:'#D9922B',d:'M-62 0C-54 -8 -30 -11 2 -11C34 -11 58 -8 68 -3C54 5 30 8 0 8C-32 8 -56 6 -62 0Z'},g);
  el('path',{fill:CLAY,d:'M-92 0C-88 16 -50 22 0 22C50 22 90 12 104 -6C102 34 62 66 34 70L-32 70C-64 64 -94 36 -92 0Z'},g);
  el('path',{fill:CLAY_LIGHT,d:'M-88 9C-74 23 -40 28 0 28C44 28 82 19 100 4C99 9 98 13 96 16C78 30 42 38 0 38C-42 38 -74 32 -86 20Z'},g);
  el('path',{fill:CLAY_DARK,d:'M-32 70L34 70C40 74 40 79 32 80L-30 80C-38 79 -38 74 -32 70Z'},g);
  for(let i=-3;i<=3;i++)el('circle',{fill:MILK,cx:i*22+2,cy:51-Math.abs(i)*2.6-(i*i)*.5,r:4.2},g);
  return g;
}

window.createDiya=function(svg){
  svg.setAttribute('viewBox','0 0 400 440');svg.replaceChildren();
  const glow=[[168,'#4A1B41'],[126,'#5E2745'],[86,'#7C3A42']].map(([r,fill])=>el('circle',{cx:206,cy:176,r,fill},svg));
  /* The forest that appears behind the lamp when the meditation gets there */
  const wood=el('g',{class:'calm-wood'},svg);
  const tree=(x,y,s,fill,kind)=>{
    const g=el('g',{transform:`translate(${x} ${y}) scale(${s})`,fill},wood);
    if(kind)el('path',{d:'M-5 0L-3 -60L3 -60L5 0ZM0 -190C20 -150 40 -140 26 -128C46 -108 52 -98 32 -90C54 -66 60 -52 36 -46C12 -38 -12 -38 -36 -46C-60 -52 -54 -66 -32 -90C-52 -98 -46 -108 -26 -128C-40 -140 -20 -150 0 -190Z'},g);
    else el('path',{d:'M-7 0C-4 -30 -5 -60 -4 -84L4 -84C5 -60 4 -30 7 0ZM0 -186C30 -188 48 -166 46 -146C64 -134 62 -104 42 -96C30 -78 -28 -78 -42 -96C-62 -104 -64 -134 -46 -146C-48 -166 -30 -188 0 -186Z'},g);
  };
  for(const a of[[34,330,1.1,'#5A2650',1],[92,322,.95,'#5A2650',0],[318,322,1,'#5A2650',1],[372,330,1.15,'#5A2650',0]])tree(...a);
  for(const a of[[2,346,1.35,'#72325A',0],[60,344,.9,'#72325A',1],[348,344,.95,'#72325A',0],[402,346,1.4,'#72325A',1]])tree(...a);
  el('path',{fill:'#0B6E73',d:'M-62 362C10 338 110 348 200 341C290 334 380 340 462 346C392 372 290 366 200 374C110 382 10 376 -62 362Z'},wood);
  el('path',{fill:'none',stroke:'#4FA3A0','stroke-width':3,'stroke-linecap':'round',d:'M-10 358C30 352 50 354 84 358M320 354C350 350 372 352 410 348M40 368C60 365 74 366 92 368M300 366C324 362 340 363 362 362'},wood);
  for(const[x,y,s]of[[96,92,1],[128,72,.8],[300,84,.95],[330,108,.7]])el('path',{fill:'none',stroke:LIGHT,'stroke-width':3.4,'stroke-linecap':'round','stroke-linejoin':'round',d:'M-13 -3C-9 -9 -3 -7 0 0C3 -7 9 -9 13 -3',transform:`translate(${x} ${y}) scale(${s})`},wood);
  const big=el('g',{transform:'translate(200 268)'},svg);bowl(big,1);
  const wick=el('g',{transform:'translate(4 -6)'},big);
  el('path',{d:'M-4 4L-2 -12L4 -12L6 4Z',fill:MILK},wick);
  const fire=[[GENDA,1,1],[LIGHT,.72,.68],[MILK,.4,.36]].map(([fill,h,w])=>({p:el('path',{fill,transform:'translate(1 -9)'},wick),h,w}));
  const row=[];
  for(let i=0;i<7;i++){
    const at=el('g',{transform:`translate(${50+i*50} 404)`},svg);
    const flame=el('g',{transform:'translate(1 -3)',opacity:0},at);
    el('path',{fill:GENDA,d:drop(27,13,1)},flame);el('path',{fill:LIGHT,d:drop(17,7,.5)},flame);
    bowl(at,.185);row.push(flame);
  }
  /* Ten seconds to a breath: about four while the flame grows, six while it sinks */
  const cycle=t=>{const c=(t%10)/10;return c<.4?(1-Math.cos(c/.4*Math.PI))/2:(1+Math.cos((c-.4)/.6*Math.PI))/2};
  /* t is only for the flicker; b, from 0 to 1, is how full the breath is */
  function flame(t,b=cycle(t)){
    const flick=Math.sin(t*5.3)*.5+Math.sin(t*8.9+1)*.3+Math.sin(t*2.1)*.6,h=104+b*44+flick*2.2,w=50+b*13-flick*.9,lean=flick*3.4;
    for(const p of fire)p.p.setAttribute('d',drop(h*p.h,w*p.w,lean*p.h));
    glow.forEach((g,i)=>g.setAttribute('r',f([168,126,86][i]*(.86+b*.14))));
  }
  function lit(part){row.forEach((r,i)=>r.setAttribute('opacity',part>=(i+1)/7-.0001?1:0))}
  const still=()=>flame(2.6);
  still();lit(0);
  const scene=on=>wood.toggleAttribute('data-on',!!on);
  return{flame,lit,still,cycle,scene};
};
})();
