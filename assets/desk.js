/* ------------------------------------------------------------------
   createDeskFigure(svg) returns { show(i), play(), stop(), destroy() }
   i is 0..3: shoulder rolls, seated round and lift, side reach, sit to stand.
   The same woman as the hero figure (figure.js), on a chair: a small 3D
   skeleton in cm seen by a fixed camera, one camera per move.
   x = side to side (minus is HER right), y = up, z = the way she faces.
   Bones keep their length. Legs are solved from hips to planted feet.
   With prefers-reduced-motion, play() steps between held poses instead.
------------------------------------------------------------------- */
(function(){
'use strict';
const NS='http://www.w3.org/2000/svg', VIEWBOX='-100 -180 200 200';
const C={skin:'#9A5233',skinD:'#77381F',top:'#0B6E73',topD:'#07545A',leg:'#542049',legD:'#3A1033',
  hair:'#2A0B25',shade:'#EE9A00',ground:'#F9BE45',
  chT:'#D93A74',chF:'#C2185B',chS:'#8E0F41',cue:'#3A1033'};
const B={thigh:44,shin:42,hip:9,upper:29,fore:26,ankle:7.5,sh:16.2,shUp:40.8};
const SEAT=41, HIPY=50, CH={w:21.5,back:-29,front:12,t:4.6};

/* ---- maths ---- */
const V=(x,y,z)=>[x,y,z], add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a=>Math.hypot(a[0],a[1],a[2]);
const nor=a=>mul(a,1/(len(a)||1)), crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const lerp=(a,b,t)=>a+(b-a)*t, mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t)), cl=(v,a,b)=>Math.min(b,Math.max(a,v));
const ss=(a,b,v)=>{const t=cl((v-a)/(b-a),0,1);return t*t*(3-2*t)}, rad=d=>d*Math.PI/180;
const slerp=(a,b,t)=>{const w=Math.acos(cl(dot(a,b),-1,1));if(w<1e-4)return a;const s=Math.sin(w);return nor(add(mul(a,Math.sin((1-t)*w)/s),mul(b,Math.sin(t*w)/s)))};
const rot=(v,k,a)=>{const c=Math.cos(a),s=Math.sin(a);return add(add(mul(v,c),mul(crs(k,v),s)),mul(k,dot(k,v)*(1-c)))};
const perp=(v,axis)=>nor(sub(v,mul(axis,dot(v,axis))));
/* monotone cubic through keys: smooth, never overshoots */
function curve(xs,ys){
  const n=xs.length,d=[],m=[];
  for(let i=0;i<n-1;i++)d[i]=(ys[i+1]-ys[i])/(xs[i+1]-xs[i]);
  m[0]=0;m[n-1]=0;for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
  return x=>{x=cl(x,xs[0],xs[n-1]);let i=0;while(i<n-2&&x>xs[i+1])i++;const h=xs[i+1]-xs[i],t=(x-xs[i])/h,t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*ys[i]+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*ys[i+1]+(t3-t2)*h*m[i+1]};
}
function ik(a,b,l1,l2,pole){
  const d=sub(b,a),L=Math.min(len(d),(l1+l2)*0.9995),u=nor(d),x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x)),side=perp(pole,u);
  return {mid:add(add(a,mul(u,x)),mul(side,h)),end:add(a,mul(u,L)),side};
}

/* ---- the four moves: time in seconds -> pose -------------------------
   lean: whole trunk tipped forward at the hips; low, high: bend shared along
   the lower and upper spine; tilt: side bend towards her right; neck, nod:
   absolute angles from upright; up/fwd: shoulder blades raised / moved forward. */
const rest={hipY:HIPY,hipZ:-7,lean:1,low:0,high:0,tilt:0,neck:8,nod:0,headTilt:0,up:0,fwd:0,footZ:36,knees:9.5,breath:0};
const pose=o=>Object.assign({},rest,o);
/* a ramp that starts and ends gently but runs evenly in between */
const glide=(t,e)=>{const v=1/(1-e);return t<e?v*t*t/(2*e):t>1-e?1-v*(1-t)*(1-t)/(2*e):v*(t-e/2)};
const DEG=Math.PI*2;

const sitStand=q=>{                       /* q 0 seated, 1 standing */
  const K=[0,.18,.36,.5,.68,.86,1];
  return pose({q,hipZ:curve(K,[1,1.6,4.5,12,23,30.5,32])(q),hipY:curve(K,[HIPY,HIPY,HIPY+.6,57,74,88,92.6])(q),
    lean:curve(K,[2,20,37,41,28,9,1])(q),neck:curve(K,[8,20,32,34,24,11,6])(q),nod:curve(K,[0,5,10,10,5,1,0])(q),
    footZ:32,reach:curve(K,[0,.45,.9,1,.72,.22,0])(q),stand:ss(.36,1,q)});
};
const MOVES=[
  {yaw:42,pit:12,zoom:1.24,pan:[5,-1],dur:30,key:1.95,order:'shadow armL chairA legL chairB trunk head legR armR cue',
   /* five rolls up, back and down, then five forwards, three seconds each */
   at(t){const dir=t%30<15?1:-1,v=t%15;return roll(glide(v/15,.08)*5*DEG*dir,dir,ss(0,.7,v)-ss(14.3,15,v))},
   still:()=>roll(DEG*.56,1,1),holds:()=>[roll(DEG*.25,1,1),roll(DEG*.5,1,1),roll(DEG*.75,1,1),roll(0,1,1)]},
  {yaw:74,pit:9,zoom:1.24,pan:[10,0],dur:8,key:3.7,order:'shadow chairA legL armL chairB trunk head legR armR cue',
   at(t){t%=8;return round(t<4?ss(0,3.4,t):1-ss(4,7.4,t))},
   still:()=>round(1),holds:()=>[round(1),round(0)]},
  {yaw:4,pit:12,zoom:1.06,pan:[0,0],dur:24,key:6.4,order:'shadow chairA trunk head armL armR chairB legL legR cue',
   at(t){t%=24;const s=t<12?1:-1,u=t%12,arm=ss(.1,4.2,u)-ss(7.8,11.9,u),bend=ss(2.6,5.4,u)-ss(7,9.8,u);
     return pose({side:s,arm,knees:11,tilt:s*(26*bend+.8*Math.sin((u-5.4)*DEG/4)*bend),headTilt:s*20*bend,breath:Math.sin(u*DEG/4)*.5})},
   still(){return this.at(6.4)},holds(){return[this.at(6.4),this.at(18.4)]}},
  {yaw:62,pit:9,zoom:1.02,pan:[15,0],dur:7,key:1.44,order:'shadow chairA armL legL chairB trunk head legR armR cue',
   at(t){t%=7;return sitStand(t<3.3?ss(.1,3,t):1-ss(3.5,6.9,t))},
   still:()=>sitStand(.46),holds:()=>[sitStand(0),sitStand(.46),sitStand(1)]}
];
/* a: 0 low, a quarter turn forward, half high, three quarters back */
function roll(a,dir,cue){return pose({dir,cue,up:3.1-3.7*Math.cos(a),fwd:4.4*Math.sin(a)})}
function round(k){                        /* k 0 chest lifted, 1 rounded */
  return pose({k,lean:lerp(7,-21,k),low:lerp(-7,30,k),high:lerp(-15,45,k),neck:lerp(-2,58,k),nod:lerp(-9,50,k),up:lerp(-.6,1.2,k),fwd:lerp(-2.6,4.4,k),hands:1});
}

/* ---- skeleton from a pose ---- */
function solve(p){
  const S={p}, o=V(0,p.hipY,p.hipZ);
  /* the spine is walked in 1 cm steps, so its length never changes */
  const rt0=[1,0,0],F=[];let up=rot([0,1,0],rt0,rad(p.lean)),fw=rot([0,0,1],rt0,rad(p.lean)),rt=rt0,c=o;
  const turn=(ax,a)=>{up=rot(up,ax,a);fw=rot(fw,ax,a);rt=rot(rt,ax,a)};
  for(let u=0;u<=50;u++){F.push({c,up,fw,rt});
    if(u>=2&&u<20)turn(rt,rad(p.low/18));if(u>=20&&u<44)turn(rt,rad(p.high/24));
    if(u>=3&&u<43)turn(fw,rad(p.tilt/40));
    c=add(c,up)}
  S.frame=u=>{if(u<=0){const f=F[0];return{c:add(f.c,mul(f.up,u)),up:f.up,fw:f.fw,rt:f.rt}}
    const i=Math.min(49,Math.floor(u)),t=u-i,a=F[i],b=F[i+1];return{c:mix(a.c,b.c,t),up:nor(mix(a.up,b.up,t)),fw:nor(mix(a.fw,b.fw,t)),rt:nor(mix(a.rt,b.rt,t))}};
  S.at=(r,u,w)=>{const f=S.frame(u);return add(add(f.c,mul(f.rt,r)),mul(f.fw,w))};
  /* legs: feet planted flat */
  for(const s of[-1,1]){
    const toe=nor([s*.12,0,1]),hip=add(o,mul(rt0,s*B.hip)),ank=V(s*p.knees,B.ankle,p.footZ),l=ik(hip,ank,B.thigh,B.shin,[s*.05,.2,1]);
    S[s<0?'legL':'legR']={s,hip,knee:l.mid,ankle:l.end,side:l.side,toe,sole:[0,-1,0]};
  }
  /* shoulders: the collar bone swings from the breast bone and keeps its length */
  S.arm={};
  for(const s of[-1,1]){
    const lifted=p.side?(p.side===s?p.arm:0):0;                    /* move 3: which arm is up */
    const f=S.frame(B.shUp),sc=S.at(s*2.5,B.shUp,1),home=[s*(B.sh-2.5),0,-1],L=len(home);
    const v=mul(nor(add(home,[-s*2.6*lifted,p.up+4.6*lifted,p.fwd])),L);
    const w=q=>add(add(mul(f.rt,q[0]),mul(f.up,q[1])),mul(f.fw,q[2])), sh=add(sc,w(v));
    const A={s,sh,shift:v[1],push:v[2]+1};
    const set=(u,fo,h,pal,th,curl)=>{A.u=u;A.fo=fo;A.h=h;A.pal=pal;A.th=th;A.curl=curl;A.el=add(sh,mul(u,B.upper));A.wr=add(A.el,mul(fo,B.fore))};
    const aim=(wr,pole)=>{const q=ik(sh,wr,B.upper,B.fore,pole);return[nor(sub(q.mid,sh)),nor(sub(q.end,q.mid))]};
    if(p.side){                                                     /* one hand on the seat, the other overhead */
      const grip=V(s*(CH.w+2.6),SEAT+3.6,7),[u0,f0]=aim(grip,[s*.75,0,-.7]),t=lifted;
      const u1=w(nor([s*.08,1,.02])),f1=w(nor([-s*.12,1,.04])),wide=nor([s,.05,.12]);
      const via=(a,b)=>t<.5?slerp(a,wide,t*2):slerp(wide,b,t*2-1);
      const arc=(a,b)=>{const m=slerp(a,wide,cl(t*2,0,1)),n=slerp(wide,b,cl(t*2-1,0,1));return t<.5?m:n};
      const h0=nor([s*.04,-1,.12]),h1=w(nor([-s*.16,1,.03])),key=(a,m,b)=>t<.5?mix(a,m,t*2):mix(m,b,t*2-1);
      set(arc(u0,u1),arc(f0,f1),arc(h0,h1),key([-s,0,0],[0,0,1],[-s,0,0]),key([0,0,1],[0,1,0],[0,0,-1]),lerp(.42,.05,cl(t*3,0,1)));
    }else if(p.hands){                                              /* hands stay on the knees */
      const k=S[s<0?'legL':'legR'],d=nor(sub(k.knee,k.hip)),wr=add(add(k.hip,mul(d,33.5)),[s*1.6,9.6,0]),[u,fo]=aim(wr,[s*.9,.05,-.6]);
      set(u,fo,nor([-s*.05,-.12,1]),[0,-1,0],[-s,0,0],.32);
    }else if(p.q!==undefined){                                      /* sit to stand: arms float forward for balance */
      const dir=(a,o)=>nor([s*o,-Math.cos(rad(a)),Math.sin(rad(a))]),st=p.stand,r=p.reach;
      const a=lerp(lerp(4,2,st),52,r),b=lerp(lerp(79,12,st),76,r);
      set(dir(a,.1),dir(b,-.02),dir(lerp(lerp(88,12,st),80,r),-.02),mix([0,-1,0],[-s,0,0],Math.max(st,r*.75)),mix([-s,0,0],[0,lerp(0,.8,r),1],Math.max(st,r*.75)),.3);
    }else{                                                          /* arms hang loose beside the chair */
      const sway=p.fwd*-.011;
      set(nor([s*.2,-1,-.05+sway]),nor([s*.04,-1,.16+sway]),nor([-s*.03,-1,.2]),[-s,0,-.25],[-s*.2,0,1],.22);
    }
    A.pal=perp(A.pal,A.h);S.arm[s]=A;
  }
  /* head: angles are absolute, so the gaze stays calm */
  const n=rad(p.neck),r=rad(p.headTilt),nd=rad(p.nod);
  S.neckDir=nor(add(mul(rot([0,Math.cos(n),Math.sin(n)],[0,0,1],r),1),[0,0,0]));
  S.fd=[0,-Math.sin(nd),Math.cos(nd)];S.hr=rot([1,0,0],S.fd,r*.8);S.hu=crs(S.fd,S.hr);
  return S;
}

/* ---- drawing: every form is a chain of ellipsoids, as in figure.js ---- */
const ring=N=>Array.from({length:N},(_,i)=>{const a=i/N*2*Math.PI;return[Math.cos(a),Math.sin(a)]}),RINGS=[ring(20),ring(28),ring(44)];
function hull(p){p=p.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const f=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const lo=[],up=[];for(const q of p){while(lo.length>1&&f(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q)}
  for(let i=p.length-1;i>=0;i--){const q=p[i];while(up.length>1&&f(up[up.length-2],up[up.length-1],q)<=0)up.pop();up.push(q)}
  lo.pop();up.pop();return lo.concat(up)}
const poly=p=>'M'+p.map(q=>Math.round(q[0]*100)/100+' '+Math.round(q[1]*100)/100).join('L')+'Z';
const pts=e=>{const l=Math.sqrt(Math.max(1e-6,e.a)),m=e.b/l,n=Math.sqrt(Math.max(1e-6,e.d-m*m));return RINGS[l+n<7?0:l+n<22?1:2].map(d=>[e.c[0]+l*d[0],e.c[1]+m*d[0]+n*d[1]])};
function chain(es){if(es.length===1)return poly(pts(es[0]));let s='',prev=pts(es[0]);
  for(let i=1;i<es.length;i++){const n=pts(es[i]);s+=poly(hull(prev.concat(n)));prev=n}return s}
const lit=(es,k=0.84,m=0.13)=>es.map(e=>{const r=Math.sqrt(Math.min(e.a,e.d));return{c:[e.c[0]-r*m,e.c[1]-r*m*0.8],a:e.a*k*k,b:e.b*k*k,d:e.d*k*k}});

function createDeskFigure(svg){
  let RX,RY,CAM,sy,cy,cp,sp;
  function camera(yaw,pit){sy=Math.sin(rad(yaw));cy=Math.cos(rad(yaw));sp=Math.sin(rad(pit));cp=Math.cos(rad(pit));
    RX=[cy,0,-sy];RY=[sy*sp,-cp,cy*sp];CAM=[sy*cp,sp,cy*cp]}
  const P=v=>[dot(v,RX),dot(v,RY)];
  function ell(c,A,Bv,Cv){let a=0,b=0,d=0;for(const v of[A,Bv,Cv]){const x=dot(v,RX),y=dot(v,RY);a+=x*x;b+=x*y;d+=y*y}return{c:P(c),a,b,d}}
  const ball=(c,r)=>({c:P(c),a:r*r,b:0,d:r*r});
  function bone(a,b,keys,offDir,n=9){const T=keys.map(k=>k[0]),r=curve(T,keys.map(k=>k[1])),o=curve(T,keys.map(k=>k[2]||0)),out=[];
    for(let i=0;i<=n;i++){const t=lerp(T[0],T[T.length-1],i/n);out.push(ball(add(mix(a,b,t),mul(offDir,o(t))),r(t)))}return out}

  /* ---- svg nodes, one group per part so each view can stack them its own way ---- */
  svg.textContent='';svg.setAttribute('viewBox',VIEWBOX);
  if(!svg.hasAttribute('role')&&!svg.hasAttribute('aria-label'))svg.setAttribute('aria-hidden','true');
  const root=document.createElementNS(NS,'g');svg.appendChild(root);
  const part={},node={};let cur;
  const open=n=>{cur=part[n]=document.createElementNS(NS,'g');root.appendChild(cur)};
  const mk=(name,fill,o)=>{const e=document.createElementNS(NS,'path');e.setAttribute('fill',fill);if(o)for(const k in o)e.setAttribute(k,o[k]);cur.appendChild(e);node[name]=e};
  const pair=(n,d,l)=>{mk(n+'D',d);mk(n,l)};
  const stroke=(n,c,w)=>mk(n,'none',{stroke:c,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round'});
  open('shadow');mk('ground',C.ground);mk('shadow',C.shade);
  open('chairA');open('chairB');
  for(const n of['L','R']){open('leg'+n);pair('foot'+n,C.skinD,C.skin);pair('leg'+n,C.legD,C.leg)}
  open('trunk');pair('hips',C.legD,C.leg);mk('torso',C.skin);mk('neck',C.skin);pair('top',C.topD,C.top);mk('neckline',C.skin);mk('straps',C.top);
  open('head');mk('neckD',C.skinD);mk('bun',C.hair);mk('hair',C.hair);mk('ear',C.skinD);pair('face',C.skinD,C.skin);mk('fringe',C.hair);stroke('lines',C.hair,.8);
  for(const n of['L','R']){open('arm'+n);pair('arm'+n,C.skinD,C.skin);pair('hand'+n,C.skinD,C.skin);stroke('fing'+n,C.skinD,.6)}
  open('cue');stroke('cue',C.cue,1.45);
  const set=(n,d)=>node[n].setAttribute('d',d), two=(n,es,k,m)=>{set(n+'D',chain(es));set(n,chain(lit(es,k,m)))};

  /* ---- chair: boxes, drawn once per view ---- */
  function box(g,a,b,open){                                  /* a, b: [x0,x1,z0,z1,y] of the bottom and top */
    const c=(q,i,j)=>P(V(q[i],q[4],q[2+j])),f=(d,col)=>{const e=document.createElementNS(NS,'path');
      e.setAttribute('d',poly(d));e.setAttribute('fill',col);e.setAttribute('stroke',col);e.setAttribute('stroke-width',1);e.setAttribute('stroke-linejoin','round');g.appendChild(e)};
    if(open!==2)f([c(a,1,0),c(a,1,1),c(b,1,1),c(b,1,0)],C.chS);     /* her left side, towards us */
    f([c(a,0,1),c(a,1,1),c(b,1,1),c(b,0,1)],C.chF);     /* front */
    if(!open)f([c(b,0,0),c(b,1,0),c(b,1,1),c(b,0,1)],C.chT);     /* top */
  }
  function drawChair(){
    const A=part.chairA,Bn=part.chairB,w=CH.w,u=SEAT-CH.t;A.textContent='';Bn.textContent='';
    const leg=(g,s,z,dz)=>{const x=s*(w-2.4),o=s*1.4;box(g,[x+o-1.7,x+o+1.7,z+dz-1.7,z+dz+1.7,0],[x-2.2,x+2.2,z-2.2,z+2.2,u-1],true)};
    leg(A,-1,CH.back+2.6,-3);leg(A,1,CH.back+2.6,-3);
    const post=s=>{const x=s*(w-2.6);box(A,[x-2,x+2,CH.back+.6,CH.back+4.6,u],[x-1.7,x+1.7,CH.back-5.6,CH.back-2.4,81])};
    post(-1);
    const rail=(y0,y1)=>{const z=y=>CH.back+2.6-6.6*(y-u)/(81-u);box(A,[-w+3,w-3,z(y0)-1.2,z(y0)+1.2,y0],[-w+3,w-3,z(y1)-1.2,z(y1)+1.2,y1])};
    rail(53,57);rail(66,80);post(1);
    leg(A,-1,CH.front-3,1);
    box(A,[-w,w,CH.back,CH.front,u],[-w,w,CH.back,CH.front,SEAT]);
    if(M.yaw<20){leg(Bn,-1,CH.front-3,1);leg(Bn,1,CH.front-3,1);box(Bn,[-w,w,CH.front-4,CH.front,u],[-w,w,CH.front-4,CH.front,SEAT],2)}
    else leg(Bn,1,CH.front-3,1);
  }

  function drawLeg(n,L){
    const back=mul(L.side,-1);
    const front=M.yaw<20,th=bone(L.hip,L.knee,front?[[0,8.4,0],[.22,8.6,-.3],[.5,7.9,-.7],[.78,6.8,-.3],[1,5.9,0]]:[[0,9.2,0],[.22,9.2,-.3],[.5,7.7,-.7],[.78,6.1,-.3],[1,5.5,0]],back,12);
    const sh=bone(L.knee,L.ankle,[[0,front?5.9:5.5,0],[.14,5.2,.3],[.34,5.5,1.3],[.6,4.2,.8],[.84,3.05,.1]],back,12);
    const all=th.concat(sh);set('leg'+n+'D',chain(all));
    /* seen from the front the thighs run into the lap, so no rim there */
    set('leg'+n,chain(all.map((e,i)=>{const q=front?ss(5,13,i):1;return lit([e],lerp(1.03,.84,q),lerp(0,.12,q))[0]})));
    const t=L.toe,up=mul(L.sole,-1),w=nor(crs(up,t)),q=(a,b)=>add(add(L.ankle,mul(t,a)),mul(up,b)),E=(a,b,rw,rh,rt)=>ell(q(a,b),mul(w,rw),mul(up,rh),mul(t,rt));
    const an=bone(L.knee,L.ankle,[[.78,3.0,.2],[1,2.9,0]],back,3);
    const ft=[ball(L.ankle,2.9),E(-2.6,-4,2.9,3.4,3.2),E(2,-3.4,3.2,3.9,3.6),E(7,-4.4,3.8,2.9,3.6),E(12.5,-5.3,4.3,2.1,3.2),E(16.5,-5.9,3.7,1.5,2.4)];
    set('foot'+n+'D',chain(an)+chain(ft));set('foot'+n,chain(lit(an,.86,.1))+chain(lit(ft,.86,.1)));
  }
  function drawArm(n,A){
    const bend=sub(A.u,A.fo),o=len(bend)<.05?[0,0,0]:nor(bend);
    const es=bone(A.sh,A.el,[[0,4.9,0],[.2,5.5,0],[.45,4.8,0],[.76,3.9,0],[1,3.5,0]],o,10)
      .concat(bone(A.el,A.wr,[[0,3.5,0],[.2,3.8,0],[.5,3.25,0],[.85,2.3,0],[1,2.1,0]],o,9));
    set('arm'+n+'D',chain(es));
    set('arm'+n,chain(es.map((e,i)=>{const q=ss(2,8,i);return lit([e],lerp(1,.83,q),lerp(0,.13,q))[0]})));
    const h=A.h,pal=A.pal,w=nor(crs(h,pal)),thumb=mul(w,dot(w,A.th)>=0?1:-1),c=A.curl,ax=nor(crs(h,pal)),f1=rot(h,ax,c*1.5),f2=rot(h,ax,c*2.9);
    const p0=A.wr,p1=add(p0,mul(h,7.4)),p2=add(p1,mul(f1,4.8)),p3=add(p2,mul(f2,4.2));
    const E=(c0,a,rw,rh,ra)=>ell(c0,mul(w,rw),mul(nor(crs(a,w)),rh),mul(a,ra));
    const palm=[ball(p0,2),E(add(p0,mul(h,3)),h,3.1,1.8,2),E(p1,h,3.5,1.6,1.8)],fin=[E(p1,h,3.5,1.7,1.8),E(p2,f1,3.3,1.5,1.5),E(p3,f2,2.2,1.15,1.4)];
    const t0=add(p0,add(mul(h,2.4),mul(thumb,1.8))),t1=add(t0,add(mul(h,3.2),mul(thumb,1.6))),t2=add(t1,add(mul(h,2.6),mul(thumb,.1-c*2.4))),th=[ball(t0,1.4),ball(t1,1.2),ball(t2,.95)];
    set('hand'+n+'D',chain(palm)+chain(fin)+chain(th));set('hand'+n,chain(lit(palm,.86,.08))+chain(lit(fin,.84,.08))+chain(lit(th,.8,.08)));
    let ln='';if(c>.25&&dot(pal,CAM)<.1)for(const j of[-1.6,0,1.6]){const a=P(add(add(p1,mul(w,j)),mul(pal,-1.3))),b=P(add(add(p2,mul(w,j)),mul(pal,-.6)));ln+=`M${a[0].toFixed(2)} ${a[1].toFixed(2)}L${b[0].toFixed(2)} ${b[1].toFixed(2)}`}
    set('fing'+n,ln);
  }
  function drawTrunk(S){
    const T=(u,a,b,w=0,h=3)=>{const f=S.frame(u);return ell(add(f.c,mul(f.fw,w)),mul(f.rt,a),mul(f.up,h),mul(f.fw,b))};
    const body=[[-6.2,8.6,7,-1.2],[-3.5,11.8,9,-1.4],[0,15.6,10.5,-1.6],[7,14.2,9.6,-.8],[17,10.9,7.8,.4],[29,13.2,9.4+S.p.breath*.4,1.5],[36,14.6,9.4+S.p.breath*.4,.7],[43,14.4,7.6,0],[48,8,5.4,-.6]];
    const X=body.map(q=>q[0]),Fn=[1,2,3].map(i=>curve(X,body.map(q=>q[i])));
    const run=(a,b,n)=>Array.from({length:n+1},(_,i)=>{const u=lerp(a,b,i/n);return T(u,Fn[0](u),Fn[1](u),Fn[2](u))});
    const traps=[-1,1].map(s=>{const A=S.arm[s];return[ball(S.at(s*2,47.5,-1),4.2),ball(add(S.at(s*9,43.1,-.4+A.push*.45),mul(S.frame(43).up,A.shift*.5)),4.7),ball(A.sh,4.9),ball(S.at(s*10.2,36,0),4.4)]});
    set('torso',chain(run(28,46,9))+traps.map(chain).join(''));
    two('hips',run(-6.2,14,12),.9,.09);
    two('top',run(12,37,14),.88,.1);
    set('neckline',chain([T(43,8.2,4,4,3),T(39.5,6.3,4,5.8,3)]));
    set('straps',[-1,1].filter(s=>s>0||sy<.8).map(s=>{const k=S.arm[s].shift*.35,q=(r,u,w)=>add(S.at(s*r,u,w),mul(S.frame(u).up,k*ss(37,46,u)));
      return chain([ball(q(9.7,35,5.8),2),ball(q(10,39,6.2),1.8),ball(q(9.6,43,5),1.6),ball(q(8.8,46.6,1.2),1.45)])}).join(''));
  }
  function drawHead(S){
    const {fd,hr,hu}=S,nb=S.at(0,46,-.6),hc=add(add(nb,mul(S.neckDir,17.5)),mul(fd,1.6));
    const H=(r,u,w)=>add(add(add(hc,mul(hr,r)),mul(hu,u)),mul(fd,w)),HE=(r,u,w,a,h,b)=>ell(H(r,u,w),mul(hr,a),mul(hu,h),mul(fd,b));
    set('neck',chain([ball(nb,5),ball(mix(nb,H(0,-5,-2),.5),4.2),ball(H(0,-5,-2),4.4)]));
    set('neckD',chain([ball(H(0,-6.5,-.6),4.2),ball(mix(nb,H(0,-6,0),.62),3.5)]));
    set('bun',poly(pts(HE(0,9.5,-7.5,4.6,4.4,4.6))));
    set('hair',chain([HE(0,2.4,-1.6,8.1,8.6,8.8),HE(0,-1.5,-3.6,7.2,6.5,6)]));
    const face=[HE(0,.6,1.6,6.9,7.6,7),HE(0,-3,2.4,6.1,5.6,6),HE(0,-7.6,4.2,3,2.4,3)],nose=[HE(0,1,8,.9,1,.8),HE(0,-1.8,9.4,1.2,1,1.1)];
    set('faceD',chain(face)+chain(nose));set('face',chain(lit(face,.92,.07))+chain(lit(nose,.9,.05)));
    const sd=dot(hr,CAM);set('ear',Math.abs(sd)>.25?poly(pts(HE(sd>0?7:-7,-1,-.6,.9,2.1,1.4))):'');
    set('fringe',chain([HE(0,7.7,2,5.6,2.8,4.6),HE(0,8.2,-1,7.2,3.4,6)]));
    let ln='';const arc=ps=>{const o=ps.map(q=>{const r=q[0],u=q[1],w=Math.sqrt(Math.max(0,1-(r/7)**2-(u/9.4)**2))*8.6;return{p:P(H(r,u,w)),v:dot(add(add(mul(hr,r/7),mul(hu,u/9.4)),mul(fd,w/8.6)),CAM)}}).filter(o=>o.v>.36);
      if(o.length>2)ln+='M'+o.map(a=>a.p[0].toFixed(2)+' '+a.p[1].toFixed(2)).join('L')};
    for(const s of[-1,1]){arc([[s*1.8,.1],[s*2.7,-.45],[s*3.7,-.4],[s*4.6,.15]]);arc([[s*1.6,2.7],[s*3,3.2],[s*4.7,2.5]])}
    arc([[-2.2,-4.9],[-1.2,-5.5],[0,-5.7],[1.2,-5.5],[2.2,-4.9]]);
    set('lines',ln);
  }
  /* the one move whose path is hard to see in a still: an arc over each shoulder */
  function drawCue(p){
    let d='';
    if(p.cue>.01)for(const s of[-1,1]){const at=a=>P(V(s*33,HIPY+44+11*Math.sin(a),-6.5+11*Math.cos(a))),a0=rad(p.dir>0?-5:185),a1=rad(p.dir>0?185:-5);
      const q=Array.from({length:25},(_,i)=>at(lerp(a0,a1,i/24)));d+='M'+q.map(v=>v.map(n=>n.toFixed(2)).join(' ')).join('L');
      const e=q[24],b=q[21],l=Math.hypot(e[0]-b[0],e[1]-b[1]),x=(b[0]-e[0])/l*4,y=(b[1]-e[1])/l*4,w=j=>`${(e[0]+x*.8-j*y*.62).toFixed(2)} ${(e[1]+y*.8+j*x*.62).toFixed(2)}`;
      d+=`M${w(1)}L${e[0].toFixed(2)} ${e[1].toFixed(2)}L${w(-1)}`}
    set('cue',d);node.cue.setAttribute('opacity',(p.cue||0).toFixed(2));
  }
  let M=MOVES[0];
  function draw(p){
    const S=solve(p),flat=(x,z,a,b)=>poly(pts(ell(V(x,0,z),[a,0,0],[0,.01,0],[0,0,b])));
    set('shadow',[S.legL,S.legR].map(l=>flat(l.ankle[0]+l.toe[0]*7,l.ankle[2]+7,7.5,14)).join(''));
    set('ground',flat(0,(CH.back+p.footZ+16)/2,34,46));
    drawLeg('L',S.legL);drawLeg('R',S.legR);drawTrunk(S);drawHead(S);drawArm('L',S.arm[-1]);drawArm('R',S.arm[1]);
    drawCue(p);
    return S;
  }

  /* ---- playing ---- */
  const calm=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
  let i=0,t=0,playing=false,raf=0,timer=0,last=0;
  const halt=()=>{cancelAnimationFrame(raf);clearTimeout(timer);raf=timer=0};
  const tick=now=>{const dt=Math.min(.05,(now-last)/1000);last=now;t=(t+dt)%M.dur;draw(M.at(t));raf=requestAnimationFrame(tick)};
  let h=0;const step=()=>{const H=M.holds();draw(H[h%H.length]);h++;timer=setTimeout(step,3500)};
  function run(){halt();if(calm.matches){h=0;step()}else{last=performance.now();raf=requestAnimationFrame(tick)}}
  function key(){draw(M.still());t=M.key}
  function show(n){i=cl(Math.round(Number(n)||0),0,MOVES.length-1);M=MOVES[i];camera(M.yaw,M.pit);
    root.setAttribute('transform',`translate(${M.pan[0]} ${M.pan[1]}) scale(${M.zoom})`);
    M.order.split(' ').forEach(n=>root.appendChild(part[n]));drawChair();key();if(playing)run()}
  const onCalm=()=>{if(playing)run()};if(calm.addEventListener)calm.addEventListener('change',onCalm);
  show(0);
  return{show,
    play(){if(!playing){playing=true;run()}},
    stop(){playing=false;halt();key()},
    destroy(){playing=false;halt();if(calm.removeEventListener)calm.removeEventListener('change',onCalm);svg.textContent=''},
    seek(sec){halt();playing=false;t=sec%M.dur;return draw(M.at(t))}};   /* for tests */
}
createDeskFigure.viewBox=VIEWBOX;
createDeskFigure.moves=MOVES.map(m=>m.dur);
window.createDeskFigure=createDeskFigure;
})();
