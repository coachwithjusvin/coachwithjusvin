/* ------------------------------------------------------------------
   createPoseFigure(svg) returns
     pose(key)  the finished posture, still (show is the same thing)
     step(i)    moves to step i, from 0, and holds it; returns the time in ms
     rest()     moves back to the finished posture; returns the time in ms
     stop()     holds whatever is on screen
     destroy()
   window.POSE_KEYS lists the keys, window.POSE_STEPS the number of steps.
   With prefers-reduced-motion every change is instant.
   The same woman and the same rig as figure.js and desk.js: a small 3D
   skeleton in cm seen by a fixed camera, one camera per pose.
   x = side to side (minus is HER right), y = up, z = the way she faces.
   Bones keep their length; hands and feet are solved from where they rest.
   Each pose keeps one camera, one scale and one floor line for all its steps.
------------------------------------------------------------------- */
(function(){
'use strict';
const NS='http://www.w3.org/2000/svg', VIEWBOX='0 0 200 200';
const C={skin:'#9A5233',skinD:'#77381F',top:'#0B6E73',topD:'#07545A',leg:'#542049',legD:'#3A1033',
  hair:'#2A0B25',shade:'#E08F00',mat:'#0B6E73',matD:'#07545A'};
const B={thigh:44,shin:42,hip:9,upper:29,fore:26,ankle:7.5,sh:16.2,shUp:40.8};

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

/* ---- postures -----------------------------------------------------------
   lean: trunk tipped forward at the hips; low, high: bend shared along the lower
   and upper spine; tilt: side bend to HER right; neck, nod, turn, cock: head.
   legs(s), arms(s): s is -1 for her right, 1 for her left.
   A leg is an ankle on the floor (to), or in the air (air), or a knee on the floor
   (kn), or the ball of the foot on the floor with the heel raised (ball, phi).
   An arm is a resting place for the wrist (wr) or free directions (u, f). Arms
   with t:true are measured from the trunk, the others from the floor. */
const flat=(s,a)=>({toe:nor([s*Math.sin(rad(a)),0,Math.cos(rad(a))]),sole:[0,-1,0]});
const topDown=a=>({toe:[0,-Math.sin(rad(a)),-Math.cos(rad(a))],sole:[0,Math.cos(rad(a)),-Math.sin(rad(a))]});       /* top of the foot on the floor */
const roll=(x,z,phi)=>{const c=Math.cos(rad(phi)),s=Math.sin(rad(phi));return{to:[x,12.5*s+7.4*c,z-12.5*c+7.4*s],toe:[0,-s,c],sole:[0,-c,-s]}};   /* heel raised over a fixed ball of the foot */
const base={lean:0,low:0,high:0,tilt:0,neck:4,nod:0,turn:0,cock:0,breath:0};
const K=(a,b)=>Object.assign({},a,b);
const flip=(k,cx)=>{const p=v=>v&&[2*cx-v[0],v[1],v[2]],d=v=>v&&[-v[0],v[1],v[2]];
  const each=(o,ds,ps)=>{const r=Object.assign({},o);ds.forEach(n=>{if(r[n])r[n]=d(r[n])});ps.forEach(n=>{if(r[n])r[n]=p(r[n])});return r};
  return K(k,{hip:p(k.hip),tilt:-k.tilt,turn:-k.turn,cock:-k.cock,legs:s=>each(k.legs(-s),['toe','sole','pole'],['to','kn','air']),
    arms:s=>{const a=k.arms(-s),r=each(a,['u','f','pole','h','pal','th'],a.t?[]:['wr']);if(a.t&&a.wr)r.wr=d(a.wr);return r}})};

/* arms used by several poses */
const hang=s=>({u:[s*.2,-1,-.03],f:[s*.05,-1,.1],h:[s*.02,-1,.1],pal:[-s,0,0],th:[0,0,1],curl:.14});
const slack=s=>({fwd:5,up:1,u:[s*.2,-1,.06],f:[s*.02,-1,.24],h:[-s*.04,-1,.24],pal:[-s*.7,0,-.7],th:[-s*.7,0,.7],curl:.22});
const wide=s=>({t:true,up:2,inn:1,u:[s,.02,.1],f:[s,.08,.14],h:[s,.08,.1],pal:[0,0,1],th:[0,1,0],curl:.06});
const high=s=>({t:true,up:4.6,inn:2.4,u:[s*.1,1,.02],f:[-s*.05,1,.04],h:[-s*.04,1,.02],pal:[-s,0,0],th:[0,0,-1],curl:0});
const poise=s=>({u:[s*.74,-.66,.06],f:[s*.84,-.5,.2],h:[s*.95,-.3,.2],pal:[0,-1,.1],th:[0,0,1],curl:.12});
const gather=s=>({t:true,u:[s*.36,-.92,.16],f:[-s*.2,.05,.95],h:[-s*.2,.5,.85],pal:[-s,0,0],th:[0,.8,-.4],curl:.06});
const palms=s=>({t:true,wr:[s*2.2,27,17],pole:[s*.8,-.6,-.1],h:[-s*.06,.97,.2],pal:[-s,0,0],th:[0,.4,-1],curl:0});
const spread=s=>({u:[s,.02,-.02],f:[s,.03,.02],h:[s,0,0],pal:[0,-1,0],th:[0,0,1],curl:0});
const floorHand=(x,z)=>s=>({up:2,wr:[s*x,2.4,z],pole:[s*.55,.1,-.8],h:[0,0,1],pal:[0,-1,0],th:[-s,0,0],curl:0,down:1});

const stand=(z=0)=>K(base,{hip:[0,93,z],arms:hang,legs:s=>({to:[s*9.5,B.ankle,z],pole:[s*.05,0,1],...flat(s,7)})});

/* tree: standing leg is her right */
const tFoot={up:{air:[8.9,75.1,6.2],pole:[.85,.3,.42],toe:[-.12,-.99,.08],sole:[-1,.1,0]},
  mid:{air:[10.5,45,9],pole:[.86,.1,.5],toe:[.16,-.9,.36],sole:[-.86,-.3,-.3]},
  heel:{air:[4.2,14.6,4],pole:[.8,0,.6],toe:[.62,-.5,.6],sole:[-.4,-.86,-.3]},
  down:{to:[14,B.ankle,0],pole:[.1,0,1],...flat(1,9)}};
const tLegs=f=>s=>s<0?{to:[-4,B.ankle,0],pole:[-.05,0,1],...flat(-1,7)}:tFoot[f];
const T0=K(base,{hip:[0,93,0],tilt:-2,cock:1,arms:hang,legs:tLegs('down')}),T1=K(T0,{tilt:0,cock:0,arms:poise,legs:tLegs('heel')}),
  Tm=K(T1,{legs:tLegs('mid')}),T2=K(T1,{legs:tLegs('up')}),T3=K(T2,{arms:palms}),Tb=K(T1,{hip:[5,92.8,0],legs:tLegs('down')}),t_=k=>flip(k,5);

/* goddess */
const G0=stand(21.7),Gf=(l,r)=>s=>{const o=s>0?l:r;return{to:[s*(o?43.8:9.5),B.ankle,21.7],pole:o?[s*.85,.05,.53]:[s*.05,0,1],...flat(s,o?58:7)}};
const G1=K(G0,{hip:[0,85.7,21.7],legs:Gf(1,1)});

/* warrior: feet at -46 and 74, so the middle is 14 */
const W0=K(base,{hip:[14,93,0],arms:hang,legs:s=>({to:[14+s*9.5,B.ankle,0],pole:[s*.05,0,1],...flat(s,7)})});
const wLegs=(l,r,a)=>s=>s>0?{to:[l,B.ankle,0],pole:a>40?[1,.1,.25]:[.1,0,1],...flat(1,a)}:{to:[r,B.ankle,0],pole:[-.2,.1,1],...flat(-1,10)};
const W1=K(W0,{hip:[14,76,0],legs:wLegs(74,-46,10)}),W2=K(W1,{arms:spread,legs:wLegs(74,-46,86)}),W3=K(W2,{hip:[24.4,66.5,0],turn:76}),Wc=K(W1,{arms:spread}),w_=k=>flip(k,14);

/* low lunge: the resting knee is at -19.4; her left foot steps first */
const LK=-19.4,kneel=(x,z)=>({kn:[x,5.5,z],to:[x,5,z-42],...topDown(32)});
const lStep={to:[9,B.ankle,43.5],pole:[0,.2,1],...flat(0,0)};
const lLegs=f=>s=>s<0||!f?kneel(s*9,LK):f==='step'?lStep:f==='lift'?{air:[9,17,-44],pole:[0,-.6,.8],toe:[0,-.86,-.5],sole:[0,.5,-.86]}:{air:[9,19.5,-10],pole:[0,.35,1],toe:[0,-.62,.78],sole:[0,-.78,-.62]};
const L0=K(base,{hip:[0,49.4,-17],lean:84,low:-2,high:4,neck:78,nod:58,legs:lLegs(0),arms:floorHand(18,34)});
const Ll=K(L0,{hip:[0,49.5,-15.5],lean:84,legs:lLegs('lift')}),Lm=K(L0,{hip:[0,49.5,-13.5],lean:82,high:9,neck:80,nod:62,legs:lLegs('pass')});
const L1=K(L0,{hip:[0,47.4,-6],lean:66,low:2,high:8,neck:56,nod:34,legs:lLegs('step'),
  arms:s=>({up:1,wr:[s*18,8.6,36.5],pole:[s*.6,.1,-.8],h:[0,-.5,.87],pal:[0,-.87,-.5],th:[-s,0,0],curl:0,down:1})});
const L2=K(L1,{hip:[0,45,0],lean:3,low:-4,high:-6,neck:4,nod:-3,arms:s=>({wr:s>0?[12.5,59,30]:[3,59.5,27],pole:[s*.9,-.1,-.6],h:[-s*.12,-.1,1],pal:[0,-1,0],th:[-s,0,0],curl:.3})});
const Lu=K(L1,{hip:[0,46.2,-2],lean:36,low:0,high:4,neck:30,nod:14,arms:s=>({wr:s>0?[23,50,36]:[-15,54,36],pole:[s*.8,0,-.7],h:[-s*.05,-.5,.86],pal:[-s*.3,-.86,-.4],th:[-s,0,0],curl:.15})});
const l_=k=>flip(k,0);

/* downward dog: hands stay at 104, the balls of the feet at 10.4 */
const dog=(phi,pole)=>s=>({ball:[s*9,10.4],phi,...roll(s*9,10.4,phi),pole:pole||[0,-.2,1]}),dHand=s=>({up:4,inn:1,wr:[s*17,2.4,104],pole:[s,.3,-.3],h:[0,0,1],pal:[0,-1,0],th:[-s,0,0],curl:0,down:1});
const DK=50.32,D0=K(base,{hip:[0,49.5,51.5],lean:82,low:-2,high:4,neck:78,nod:58,arms:s=>K(floorHand(17,104)(s),{}),legs:s=>kneel(s*9,DK)});
const Dt=K(D0,{legs:s=>({kn:[s*9,5.5,DK],to:[s*9,24,DK-37.7],toe:[0,-1,-.12],sole:[0,.12,-1]})});
const D1=K(D0,{legs:s=>({kn:[s*9,5.5,DK],...dog(55)(s)})});
const D2=K(base,{hip:[0,82,46],lean:143,low:1,high:-2,neck:140,nod:136,arms:dHand,legs:dog(15)}),D3=K(D2,{hip:[0,78,46.5],lean:142,neck:166,nod:162,legs:dog(21)});

/* child's pose */
const cLegs=s=>({kn:[s*20.5,5.6,38.8],to:[s*8,5,-1.3],...topDown(32)});
const cThigh=(y,z,x)=>s=>({wr:[s*x,y,z],pole:[s*.8,-.1,-.7],h:[-s*.12,-.35,1],pal:[0,-1,-.3],th:[-s,0,0],curl:.25});
const C0=K(base,{hip:[0,48,37],lean:2,legs:cLegs,arms:s=>({wr:[s*17,41,49],pole:[s*.6,-.1,-.8],h:[-s*.1,-1,.25],pal:[0,-.25,-1],th:[-s,0,0],curl:.12})});
const C1=K(C0,{hip:[0,23,0],lean:6,low:2,high:4,neck:8,nod:6,arms:cThigh(26,25,18)});
const cHand=(l,r,p)=>s=>({up:p?4:2,inn:0,wr:[s*21,2.4,s>0?l:r],pole:[s,p?-.5:.1,p?0:-.3],h:[0,0,1],pal:[0,-1,0],th:[-s,0,0],curl:0,down:1});
const Ca=K(C1,{lean:52,low:12,high:16,neck:74,nod:62,arms:cHand(74,64)}),Cb=K(C1,{lean:64,low:14,high:16,neck:90,nod:80,arms:cHand(74,86)});
const C2=K(C1,{lean:72,low:16,high:14,neck:98,nod:92,arms:cHand(90,90,1)}),C3=K(C1,{lean:80,low:18,high:18,neck:118,nod:120,arms:cHand(90,90,1)});

/* easy seat */
const sLegs=s=>s>0?{to:[-2,9.5,37],aim:[28,2,34],toe:[-.9,-.3,.42],sole:[-.1,-.6,-.8]}:{to:[6,5,27],aim:[-28,2,34],toe:[.9,-.02,.42],sole:[.1,-.6,-.8]};
const S2=K(base,{hip:[0,10,0],neck:3,legs:sLegs,arms:s=>({wr:[s*32,21,25],pole:[s*.5,-.6,-.7],h:[s*.35,-.35,1],pal:[0,-1,-.3],th:[-s,0,0],curl:.3})});
const S1=K(S2,{lean:-4,low:8,high:20,neck:22,nod:12,arms:s=>K(S2.arms(s),{fwd:2.5,up:1})});
const S0=K(S2,{lean:-7,low:14,high:32,neck:36,nod:24,arms:s=>({fwd:4,up:1,wr:[s*11,20,33],pole:[s*.9,-.3,-.4],h:[-s*.75,-.3,.6],pal:[0,-1,-.3],th:[-s*.4,0,1],curl:.25})});

const M2=stand(),B0=stand(),B1=K(B0,{arms:high}),B2=K(B1,{hip:[3,93,0],tilt:24,cock:15}),b_=k=>flip(k,0),Bw=K(B0,{arms:wide});
const H0=stand(),hReach=s=>({up:3,inn:1,fwd:2,u:[s*.05,.55,.84],f:[-s*.02,.65,.76],h:[0,.7,.72],pal:[-s,0,0],th:[0,1,-.4],curl:.04});
const hLegs=s=>({to:[s*9,B.ankle,0],pole:[0,.1,1],...flat(s,5)});
const H1=K(H0,{legs:hLegs,arms:hReach}),H3=K(H1,{hip:[0,65,-25],lean:36,low:-3,high:-6,neck:18,nod:4,arms:s=>K(hReach(s),{u:[s*.05,.5,.87],f:[-s*.02,.6,.8],h:[0,.64,.77]})});

/* ---- the poses: seq is a list of [seconds since the one before, posture, is it a step?].
   back closes the ring from the last step to the first. fin: which step is the finished posture. */
const FRONT='mat shadow hipD legL legR trunk head armL armR',SIDE='mat shadow legL armL hipD trunk head legR armR';
const POSES={
  mountain:{view:[8,9],fin:2,seq:[[0,K(M2,{hip:[0,92.6,-1],lean:3,low:6,high:30,neck:30,nod:16,arms:slack}),1],
    [1.1,K(M2,{hip:[0,89.5,-1],lean:2,low:2,high:11,neck:12,nod:5,toes:1,arms:s=>K(slack(s),{fwd:2.5})}),1],[1.3,K(M2,{high:-4,low:-1,neck:3,nod:-1,toes:.4,arms:hang}),1]]},
  sidebend:{view:[8,9],fin:2,seq:[[0,B0,1],[.8,Bw],[.8,B1,1],[1.4,B2,1],[1.3,B1,1],[1.4,b_(B2),1]],back:[[1,B1],[.8,Bw],[.8,B0]]},
  chair:{view:[62,9],fin:3,side:1,order:'mat shadow armL legL hipD trunk head legR armR',seq:[[0,K(H0,{legs:hLegs}),1],[1.4,H1,1],[1.3,K(H3,{hip:[0,79.5,-15],lean:23,neck:13,nod:2,arms:H3.arms}),1],[1.2,H3,1]]},
  tree:{view:[8,9],fin:3,seq:[[0,T0,1],[1.2,T1,1],[.75,Tm],[.75,T2,1],[.6,K(T2,{arms:gather})],[.6,T3,1],[.45,K(T2,{arms:gather})],[.6,Tm],[.6,Tb],[.5,t_(T1)],[.5,t_(Tm)],[.5,K(t_(T2),{arms:gather})],[.45,t_(T3),1]],
    back:[[.4,K(t_(T2),{arms:gather})],[.6,t_(Tm)],[.6,Tb],[.5,T0]]},
  goddess:{view:[8,9],fin:3,seq:[[0,G0,1],[.9,K(G0,{hip:[9,86,20],legs:Gf(1,0)})],[.9,G1,1],[.6,K(G1,{arms:gather})],[.6,K(G1,{arms:palms}),1],[1.5,K(G1,{hip:[0,65.4,0],lean:3,arms:palms}),1]]},
  warrior2:{view:[8,9],fin:3,seq:[[0,W0,1],[.9,K(W0,{hip:[30,84,0],legs:wLegs(74,4.5,10)})],[.9,W1,1],[1.4,W2,1],[1.5,W3,1],[1.2,Wc],[1.2,w_(W3),1]],back:[[1,Wc],[.9,K(W0,{hip:[30,84,0],legs:wLegs(74,4.5,10)})],[.9,W0]]},
  lunge:{view:[76,9],fin:2,side:1,mat:[-31,31,-86,72],order:SIDE,seq:[[0,L0,1],[.45,Ll],[.6,Lm],[.6,L1,1],[.8,Lu],[.8,L2,1],[.5,Lu],[.45,L1],[.45,Lm],[.4,Ll],[.35,L0],[.35,l_(Ll)],[.4,l_(Lm)],[.45,l_(L1)],[.5,l_(Lu)],[.5,l_(L2),1]],back:[[.5,l_(Lu)],[.45,l_(L1)],[.5,l_(Lm)],[.4,l_(Ll)],[.4,L0]]},
  downdog:{view:[80,8],fin:3,side:1,mat:[-31,31,-42,140],order:SIDE,seq:[[0,D0,1],[.5,Dt],[.5,D1,1],[1.7,D2,1],[1.2,D3,1]]},
  child:{view:[72,20],fin:3,side:1,mat:[-34,34,-32,122],order:SIDE,seq:[[0,C0,1],[1.5,C1,1],[.8,Ca],[.5,Cb],[.5,C2,1],[1.3,C3,1]]},
  seat:{view:[8,14],fin:2,lap:1,sit:1,mat:[-60,60,-22,58],order:'mat shadow hipD trunk head legL legR armL armR',seq:[[0,S0,1],[1.2,S1,1],[1.4,S2,1]]}
};
/* scale and place of each pose in the square, so that every step fits */
const FIT={mountain:[1.02,100.7,186.47],sidebend:[0.8615,101.11,187.02],chair:[1.0069,119.54,186.58],tree:[1.02,96.35,186.08],goddess:[1.066,103.77,182.73],warrior2:[0.9451,86.93,185.41],lunge:[1.1051,92.49,180.92],downdog:[0.9789,147.24,181.76],child:[1.1106,147.53,162.56],seat:[1.4311,103.58,166.11]};

/* ---- skeleton ---- */
const LEG=(B.thigh+B.shin)*.9965;
/* hips can only be where the planted feet and knees let them be */
function settle(hip,legs){
  let o=hip;
  for(const s of[-1,1]){const q=legs[s];if(q.kn){const j=o[0]+s*B.hip,r=Math.sqrt(B.thigh**2-(q.kn[0]-j)**2),y=o[1]-q.kn[1],z=o[2]-q.kn[2],l=Math.hypot(y,z);o=[o[0],q.kn[1]+y/l*r,q.kn[2]+z/l*r]}}
  for(const s of[-1,1]){const q=legs[s];if(!q.kn&&!q.air&&q.to){const d=LEG**2-(o[0]+s*B.hip-q.to[0])**2-(o[2]-q.to[2])**2;o=[o[0],Math.min(o[1],q.to[1]+Math.sqrt(Math.max(0,d))),o[2]]}}
  return o;
}
function trunk(S,p,o){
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
  const f=S.frame(B.shUp);S.out=a=>add(add(mul(f.rt,a[0]),mul(f.up,a[1])),mul(f.fw,a[2]));S.into=a=>[dot(a,f.rt),dot(a,f.up),dot(a,f.fw)];
  /* head: angles are absolute */
  const n=rad(p.neck),r=rad(p.cock),nd=rad(p.nod),y=rad(p.turn);
  S.neckDir=rot([0,Math.cos(n),Math.sin(n)],[0,0,1],r);
  S.fd=[Math.sin(y)*Math.cos(nd),-Math.sin(nd),Math.cos(y)*Math.cos(nd)];S.hr=rot([Math.cos(y),0,-Math.sin(y)],S.fd,r*.8);S.hu=crs(S.fd,S.hr);
}
/* the collar bone swings from the breast bone and keeps its length */
function shoulder(S,s,q){const home=[s*(B.sh-2.5),0,-1],v=mul(nor(add(home,[-s*q.inn,q.up,q.fwd])),len(home));
  return{s,sh:add(S.at(s*2.5,B.shUp,1),S.out(v)),shift:v[1],push:v[2]+1}}
const reach=(A,wr,pole)=>{const k=ik(A.sh,wr,B.upper,B.fore,pole);A.u=nor(sub(k.mid,A.sh));A.fo=nor(sub(k.end,k.mid))};
const hang2=A=>{A.el=add(A.sh,mul(A.u,B.upper));A.wr=add(A.el,mul(A.fo,B.fore))};

/* one written posture -> skeleton */
function solve(k){
  const S={p:k},legs={'-1':k.legs(-1),1:k.legs(1)},o=settle(k.hip,legs);S.o=o;trunk(S,k,o);S.leg={};S.arm={};
  for(const s of[-1,1]){
    const q=legs[s],hip=add(o,[s*B.hip,0,0]),R={s,hip,q};
    if(q.kn){R.knee=q.kn;R.ankle=add(q.kn,mul(nor(sub(q.to,q.kn)),B.shin));R.side=nor(sub(nor(sub(R.knee,hip)),nor(sub(R.ankle,R.knee))))}
    else if(q.aim){const a=nor(q.aim);R.knee=add(hip,mul(a,B.thigh));const b=nor(sub(q.to,R.knee));R.ankle=add(R.knee,mul(b,B.shin));R.side=nor(sub(a,b))}
    else{const l=ik(hip,q.air||q.to,B.thigh,B.shin,q.pole);R.knee=l.mid;R.ankle=l.end;R.side=l.side}
    R.toe=nor(q.toe);R.sole=perp(q.sole,R.toe);S.leg[s]=R;
    const a=Object.assign({up:0,inn:0,fwd:0},k.arms(s)),d=v=>nor(a.t?S.out(v):v),A=shoulder(S,s,a);A.q=a;
    if(a.wr){A.pole=d(a.pole);reach(A,a.t?S.at(...a.wr):a.wr,A.pole)}else{A.u=d(a.u);A.fo=d(a.f);A.pole=nor([s*.5,-.3,-.8])}
    hang2(A);A.h=d(a.h);A.pal=perp(d(a.pal),A.h);A.th=d(a.th);A.curl=a.curl;S.arm[s]=A;
  }
  return S;
}

/* ---- a pose as one line in time: every joint is a smooth curve through the postures ---- */
const SCAL=['lean','low','high','tilt','neck','nod','turn','cock'];
const made={};
function line(key){
  if(made[key])return made[key];
  const P=POSES[key],rows=P.seq.concat(P.back||[]),T=[],ks=[],steps=[];let t=0;
  for(const[dt,k,st]of rows){t+=dt;T.push(t);ks.push(solve(k));if(st)steps.push(t)}
  const one=f=>curve(T,ks.map(f)),vec=f=>{const c=[0,1,2].map(i=>one(S=>f(S)[i]));return x=>[c[0](x),c[1](x),c[2](x)]};
  const ch={o:vec(S=>S.o),toes:one(S=>S.p.toes||0)};for(const n of SCAL)ch[n]=one(S=>S.p[n]);
  ch.leg={};ch.arm={};
  for(const s of[-1,1]){const l=S=>S.leg[s],a=S=>S.arm[s];
    ch.leg[s]={ankle:vec(S=>l(S).ankle),side:vec(S=>l(S).side),toe:vec(S=>l(S).toe),sole:vec(S=>l(S).sole),phi:one(S=>l(S).q.phi||0)};
    ch.arm[s]={up:one(S=>a(S).q.up),inn:one(S=>a(S).q.inn),fwd:one(S=>a(S).q.fwd),curl:one(S=>a(S).curl),wr:vec(S=>a(S).wr),pole:vec(S=>a(S).pole),
      W:['h','pal','th'].map(n=>vec(S=>a(S)[n])),L:['u','fo','h','pal','th'].map(n=>vec(S=>S.into(a(S)[n])))}}
  return made[key]={P,T,ks,steps,ch,end:t,ring:!!P.back};
}
/* something resting on the floor lifts, travels and lands */
function carry(a,b,t){const d=len(sub(b,a));if(d<.01)return a;const e=t*t*(3-2*t),q=mix(a,b,e),w=Math.sin(Math.PI*t);return d<1.5||Math.abs(b[1]-a[1])>3?q:[q[0],q[1]+Math.min(9,2+d*.12)*w*w,q[2]]}
function posture(L,x){
  const {T,ks,ch}=L;x=cl(x,0,L.end);let i=0;while(i<T.length-2&&x>T[i+1])i++;
  const X=ks[i],Y=ks[i+1],t=(x-T[i])/(T[i+1]-T[i]),p={breath:0,sit:L.P.sit,lap:L.P.lap,side:L.P.side,toes:ch.toes(x)};for(const n of SCAL)p[n]=ch[n](x);
  const S={p},legs={};
  for(const s of[-1,1]){const a=X.leg[s],b=Y.leg[s],c=ch.leg[s],g=legs[s]={toe:c.toe(x),sole:c.sole(x)};
    if(a.q.kn&&b.q.kn)g.kn=a.q.kn;
    if(a.q.ball&&b.q.ball)Object.assign(g,roll(a.q.ball[0],a.q.ball[1],c.phi(x)));
    else if(!g.kn&&!a.q.air&&!b.q.air&&!a.q.kn&&!b.q.kn&&!a.q.aim)g.to=carry(a.ankle,b.ankle,t);
    else if(a.q.air||b.q.air)g.air=c.ankle(x);else g.to=c.ankle(x);
    g.bent=(a.q.phi?1-t:0)+(b.q.phi?t:0)}
  const o=S.o=settle(ch.o(x),legs);trunk(S,p,o);S.arm={};
  for(const s of[-1,1]){const g=legs[s],hip=add(o,[s*B.hip,0,0]),R={s,hip,lap:p.lap,sit:p.sit,toes:p.toes,bent:g.bent},an=g.to||g.air;
    if(g.kn){R.knee=g.kn;R.ankle=add(g.kn,mul(nor(sub(an,g.kn)),B.shin));R.side=nor(sub(nor(sub(R.knee,hip)),nor(sub(R.ankle,R.knee))))}
    else{const l=ik(hip,an,B.thigh,B.shin,ch.leg[s].side(x));R.knee=l.mid;R.ankle=l.end;R.side=l.side}
    R.toe=nor(g.toe);R.sole=perp(g.sole,R.toe);S[s<0?'legL':'legR']=R;
    const a=X.arm[s],b=Y.arm[s],c=ch.arm[s],A=shoulder(S,s,{up:c.up(x),inn:c.inn(x),fwd:c.fwd(x)}),fixed=a.q.wr&&b.q.wr&&!a.q.t&&!b.q.t;
    if(fixed){reach(A,a.q.down&&b.q.down?carry(a.wr,b.wr,t):c.wr(x),nor(c.pole(x)));[A.h,A.pal,A.th]=c.W.map(f=>nor(f(x)))}
    else{const v=c.L.map(f=>nor(S.out(f(x))));[A.u,A.fo,A.h,A.pal,A.th]=v}
    hang2(A);if(A.wr[1]<2.3){reach(A,[A.wr[0],2.3,A.wr[2]],nor(c.pole(x)));hang2(A)}
    A.pal=perp(A.pal,A.h);A.curl=c.curl(x);S.arm[s]=A;S.fixed=(S.fixed||0)|(fixed?1:0);
  }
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

function createPoseFigure(svg){
  let RX,RY,CAM,sy,cy,cp,sp;
  function camera(yaw,pit){sy=Math.sin(rad(yaw));cy=Math.cos(rad(yaw));sp=Math.sin(rad(pit));cp=Math.cos(rad(pit));
    RX=[cy,0,-sy];RY=[sy*sp,-cp,cy*sp];CAM=[sy*cp,sp,cy*cp]}
  const P=v=>[dot(v,RX),dot(v,RY)];
  function ell(c,A,Bv,Cv){let a=0,b=0,d=0;for(const v of[A,Bv,Cv]){const x=dot(v,RX),y=dot(v,RY);a+=x*x;b+=x*y;d+=y*y}return{c:P(c),a,b,d}}
  const ball=(c,r)=>({c:P(c),a:r*r,b:0,d:r*r});
  function bone(a,b,keys,offDir,n=9){const T=keys.map(k=>k[0]),r=curve(T,keys.map(k=>k[1])),o=curve(T,keys.map(k=>k[2]||0)),out=[];
    for(let i=0;i<=n;i++){const t=lerp(T[0],T[T.length-1],i/n);out.push(ball(add(mix(a,b,t),mul(offDir,o(t))),r(t)))}return out}

  svg.textContent='';svg.setAttribute('viewBox',VIEWBOX);
  if(!svg.hasAttribute('role')&&!svg.hasAttribute('aria-label'))svg.setAttribute('aria-hidden','true');
  const root=document.createElementNS(NS,'g');svg.appendChild(root);
  const part={},node={};let cur;
  const open=n=>{cur=part[n]=document.createElementNS(NS,'g');root.appendChild(cur)};
  const mk=(name,fill,o)=>{const e=document.createElementNS(NS,'path');e.setAttribute('fill',fill);if(o)for(const k in o)e.setAttribute(k,o[k]);cur.appendChild(e);node[name]=e};
  const pair=(n,d,l)=>{mk(n+'D',d);mk(n,l)};
  const stroke=(n,c,w)=>mk(n,'none',{stroke:c,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round'});
  open('mat');mk('matD',C.matD);mk('mat',C.mat);
  open('shadow');mk('shadow',C.shade);
  for(const n of['L','R']){open('leg'+n);pair('foot'+n,C.skinD,C.skin);pair('leg'+n,C.legD,C.leg)}
  open('hipD');mk('hipsD',C.legD);open('trunk');mk('hips',C.leg);mk('torso',C.skin);mk('neck',C.skin);pair('top',C.topD,C.top);mk('neckline',C.skin);mk('straps',C.top);
  open('head');mk('neckD',C.skinD);mk('bun',C.hair);mk('hair',C.hair);mk('ear',C.skinD);pair('face',C.skinD,C.skin);mk('fringe',C.hair);stroke('lines',C.hair,.8);
  for(const n of['L','R']){open('arm'+n);pair('arm'+n,C.skinD,C.skin);pair('hand'+n,C.skinD,C.skin);stroke('fing'+n,C.skinD,.6)}
  const set=(n,d)=>node[n].setAttribute('d',d), two=(n,es,k,m)=>{set(n+'D',chain(es));set(n,chain(lit(es,k,m)))};

  function drawLeg(n,L){
    const back=mul(L.side,-1);
    const front=L.lap,th=bone(L.hip,L.knee,L.sit?[[0,8.4,0],[.22,8.6,-.3],[.5,7.9,-.7],[.78,6.8,-.3],[1,5.9,0]]:M.view[0]<20?[[0,7.8,0],[.17,9,-.2],[.5,7.7,-.7],[.78,6.1,-.3],[1,5.5,0]]:[[0,9.2,0],[.22,9.2,-.3],[.5,7.7,-.7],[.78,6.1,-.3],[1,5.5,0]],back,12);
    const sh=bone(L.knee,L.ankle,[[0,L.sit?5.9:5.5,0],[.14,5.2,.3],[.34,5.5,1.3],[.6,4.2,.8],[.84,3.05,.1]],back,12);
    const all=th.concat(sh);set('leg'+n+'D',chain(all));
    /* seen from the front the thighs run into the lap, so no rim there */
    set('leg'+n,chain(all.map((e,i)=>{const q=front?ss(5,13,i):1;return lit([e],lerp(1.03,.84,q),lerp(0,.12,q))[0]})));
    const t=L.toe,up=mul(L.sole,-1),w=nor(crs(up,t)),q=(a,b)=>add(add(L.ankle,mul(t,a)),mul(up,b)),E=(a,b,rw,rh,rt)=>ell(q(a,b),mul(w,rw),mul(up,rh),mul(t,rt));
    const an=bone(L.knee,L.ankle,[[.78,3.0,.2],[1,2.9,0]],back,3);
    /* the toes stay flat when the heel lifts */
    const bt=L.bent||0,c0=q(12.5,-5.3),t1=nor(mix(t,[t[0],0,Math.max(.05,t[2])],bt)),u1=nor(crs(t1,w)),tw=3.7+1.1*(L.toes||0),tip=ell(mix(q(16.5,-5.9),[c0[0]+t1[0]*4.4,1.5,c0[2]+t1[2]*4.4],bt),mul(w,tw),mul(u1,1.5),mul(t1,2.4));
    const ft=[ball(L.ankle,2.9),E(-2.6,-4,2.9,3.4,3.2),E(2,-3.4,3.2,3.9,3.6),E(7,-4.4,3.8,2.9,3.6),E(12.5,-5.3,4.3+.7*(L.toes||0),2.1,3.2),tip];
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
    set('neckline',chain([T(46.5,7.2,4,2.5,3),T(43,8.2,4,4,3),T(39.5,6.3,4,5.8,3)]));
    set('straps',[-1,1].filter(s=>s>0||!S.p.side).map(s=>{const k=S.arm[s].shift*.35,q=(r,u,w)=>add(S.at(s*r,u,w),mul(S.frame(u).up,k*ss(37,46,u)));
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
      if(o.length>2){const q=o.map(a=>a.p),f=v=>v[0].toFixed(2)+' '+v[1].toFixed(2),e=q.length-1;ln+='M'+f(q[0]);for(let i=1;i<e;i++)ln+='Q'+f(q[i])+' '+f(i<e-1?mix(q[i],q[i+1],.5):q[e])}};
    for(const s of[-1,1]){arc([[s*1.8,.1],[s*2.7,-.45],[s*3.7,-.4],[s*4.6,.15]]);arc([[s*1.6,2.7],[s*3,3.2],[s*4.7,2.5]])}
    arc([[-2.2,-4.9],[-1.2,-5.5],[0,-5.7],[1.2,-5.5],[2.2,-4.9]]);
    set('lines',ln);
  }  let M=base;
  const quad=(m,y)=>poly([[m[0],m[2]],[m[1],m[2]],[m[1],m[3]],[m[0],m[3]]].map(q=>P(V(q[0],y,q[1]))));
  const calm=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
  let N=null,x=0,v=0,raf=0;                             /* the pose, where we are on its line, how fast */
  function draw(){
    const S=posture(N,x);
    drawLeg('L',S.legL);drawLeg('R',S.legR);drawTrunk(S);drawHead(S);drawArm('L',S.arm[-1]);drawArm('R',S.arm[1]);
    const spot=(x,z,a,b)=>poly(pts(ell(V(x,0,z),[a,0,0],[0,.01,0],[0,0,b])));
    if(!M.mat)set('shadow',[S.legL,S.legR].map(l=>{const n=1-cl((l.ankle[1]-B.ankle)/14,0,1);return n<.05?'':spot(l.ankle[0]+l.toe[0]*7,l.ankle[2]+l.toe[2]*7,(8+6*Math.abs(l.toe[0]))*n,(8+6*Math.abs(l.toe[2]))*n)}).join(''));
    return S;
  }
  const stop=()=>{cancelAnimationFrame(raf);raf=0;v=0};
  function pose(key){
    stop();key=POSES[key]?key:KEYS[0];N=line(key);M=N.P;x=N.steps[M.fin];
    camera(M.view[0],M.view[1]);(M.order||FRONT).split(' ').forEach(n=>root.appendChild(part[n]));
    if(M.mat){const m=M.mat,c=[[m[0],m[2]],[m[1],m[2]],[m[1],m[3]],[m[0],m[3]]];
      set('matD',poly(hull(c.flatMap(q=>[P(V(q[0],-.8,q[1])),P(V(q[0],0,q[1]))]))));set('mat',quad(m,0));set('shadow','')}
    else{set('matD','');set('mat','')}
    const f=FIT[key]||[1,100,190];root.setAttribute('transform',`translate(${f[1]} ${f[2]}) scale(${f[0]})`);
    draw();
  }
  /* go to a place on the line, the short way round; an interrupted movement keeps its speed */
  function go(to){
    const v0=raf?v:0;cancelAnimationFrame(raf);raf=0;const E=N.end;let d=to-x;
    if(N.ring)for(const q of[to+E-x,to-E-x])if(Math.abs(q)<Math.abs(d))d=q;
    const a=Math.abs(d);
    if(a<1e-6){v=0;return 0}
    const hops=N.steps.concat(N.ring?[E]:[]).filter(q=>d>0?q>x+1e-6&&q<x+d-1e-6:q<x-1e-6&&q>x+d+1e-6).length;
    const time=Math.max(.6,hops?Math.min(a,1.2+.35*a):a);
    const x0=x,put=q=>{x=N.ring?((q%E)+E)%E:q};
    if(calm.matches){put(to);v=0;draw();return 0}
    const s0=cl(v0*time,-2.5*a,2.5*a),t0=performance.now();
    const tick=now=>{const t=cl((now-t0)/1000/time,0,1);
      if(t>=1){put(to);v=0;raf=0;draw();return}
      const t2=t*t,t3=t2*t;put(cl(x0+s0*(t3-2*t2+t)+d*(3*t2-2*t3),N.ring?-E:0,N.ring?2*E:E));
      v=(s0*(3*t2-4*t+1)+d*6*(t-t2))/time;draw();raf=requestAnimationFrame(tick)};
    raf=requestAnimationFrame(tick);return Math.round(time*1000);
  }
  pose(KEYS[0]);
  return{pose,show:pose,step:i=>go(N.steps[cl(Math.round(Number(i)||0),0,N.steps.length-1)]),rest:()=>go(N.steps[M.fin]),stop,
    destroy(){stop();svg.textContent=''}};
}
const KEYS=['mountain','sidebend','chair','tree','goddess','warrior2','lunge','downdog','child','seat'];
window.POSE_KEYS=KEYS.slice();
window.POSE_STEPS={};for(const k of KEYS)window.POSE_STEPS[k]=POSES[k].seq.filter(r=>r[2]).length;
createPoseFigure.viewBox=VIEWBOX;
window.createPoseFigure=createPoseFigure;
})();
