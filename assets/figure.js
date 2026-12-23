/* ------------------------------------------------------------------
   createFigure(svg) returns { set(p), pose(p) } where p is 0..100.
   opts.floor:false leaves out the floor disc (the page draws its own ground).
   A small 3D skeleton (cm) seen by a fixed, orthographic camera.
   x = the figure's side to side, y = up, z = towards the viewer.
   Bones never change length: legs and arms are 2-bone IK while a foot
   or hand is fixed to something, and pure joint angles when free.
------------------------------------------------------------------- */
function createFigure(svg,opts){
  'use strict';
  const NS='http://www.w3.org/2000/svg';
  const C={skin:'#9A5233',skinD:'#77381F',top:'#0B6E73',topD:'#07545A',leg:'#542049',legD:'#3A1033',
    hair:'#2A0B25',hairL:'#451A3D',floor:'#FFCB52',shade:'#EE9A00',plate:'#C2185B',plateD:'#8E0F41',plate2:'#FFF8E7',plate2D:'#E3CFA4',steel:'#3A1033',steelL:'#6B3A62'};
  const B={thigh:44,shin:42,hip:9,upper:29,fore:26,grip:7,ankle:7.5,sh:16.2,shUp:40.8};
  const PLATE=22.5, STANCE=48;

  /* ---- maths ---- */
  const V=(x,y,z)=>[x,y,z], add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a=>Math.hypot(a[0],a[1],a[2]);
  const nor=a=>{const l=len(a)||1;return mul(a,1/l)}, crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const lerp=(a,b,t)=>a+(b-a)*t, mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t)), cl=(v,a,b)=>Math.min(b,Math.max(a,v));
  const ss=(a,b,v)=>{const t=cl((v-a)/(b-a),0,1);return t*t*(3-2*t)};
  const rad=d=>d*Math.PI/180;
  const slerp=(a,b,t)=>{const d=cl(dot(a,b),-1,1),w=Math.acos(d);if(w<1e-4)return a;const s=Math.sin(w);return nor(add(mul(a,Math.sin((1-t)*w)/s),mul(b,Math.sin(t*w)/s)))};
  /* rotate v about unit axis k */
  const rot=(v,k,a)=>{const c=Math.cos(a),s=Math.sin(a);return add(add(mul(v,c),mul(crs(k,v),s)),mul(k,dot(k,v)*(1-c)))};
  /* monotone cubic through keys: smooth, never overshoots */
  function curve(xs,ys){
    const n=xs.length,d=[],m=[];
    for(let i=0;i<n-1;i++)d[i]=(ys[i+1]-ys[i])/(xs[i+1]-xs[i]);
    m[0]=0;m[n-1]=0;for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
    return x=>{x=cl(x,xs[0],xs[n-1]);let i=0;while(i<n-2&&x>xs[i+1])i++;const h=xs[i+1]-xs[i],t=(x-xs[i])/h,t2=t*t,t3=t2*t;
      return (2*t3-3*t2+1)*ys[i]+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*ys[i+1]+(t3-t2)*h*m[i+1]};
  }
  function ik(a,b,l1,l2,pole){
    let d=sub(b,a),L=len(d);const max=(l1+l2)*0.9995;if(L>max){L=max}
    const u=nor(d),x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x));
    const side=nor(sub(pole,mul(u,dot(pole,u))));
    return {mid:add(add(a,mul(u,x)),mul(side,h)),end:add(a,mul(u,L)),side};
  }

  /* ---- camera ---- */
  const YAW=rad(16),PIT=rad(12),cy=Math.cos(YAW),sy=Math.sin(YAW),cp=Math.cos(PIT),sp=Math.sin(PIT);
  let pan=0;
  const RX=[cy,0,-sy], RY=[sy*sp,-cp,cy*sp];           /* screen axes in world space */
  const P=v=>[dot(v,RX)-pan,dot(v,RY)];

  /* ---- shapes: every form is a chain of ellipsoids, drawn as the
     union of the hulls of neighbours, so silhouettes are always clean ---- */
  /* small forms need fewer points: the error stays under a tenth of a pixel, and phones draw it faster */
  const ring=N=>Array.from({length:N},(_,i)=>{const a=i/N*2*Math.PI;return[Math.cos(a),Math.sin(a)]}),RINGS=[ring(20),ring(28),ring(44)];
  function ell(c,A,Bv,Cv){const q=[A,Bv,Cv].map(v=>[dot(v,RX),dot(v,RY)]);
    let a=0,b=0,d=0;for(const v of q){a+=v[0]*v[0];b+=v[0]*v[1];d+=v[1]*v[1]}return{c:P(c),a,b,d}}
  const ball=(c,r)=>({c:P(c),a:r*r,b:0,d:r*r});
  const pts=e=>{const l=Math.sqrt(Math.max(1e-6,e.a)),m=e.b/l,n=Math.sqrt(Math.max(1e-6,e.d-m*m));return RINGS[l+n<7?0:l+n<22?1:2].map(d=>[e.c[0]+l*d[0],e.c[1]+m*d[0]+n*d[1]])};
  function hull(p){p=p.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const f=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
    const lo=[],up=[];for(const q of p){while(lo.length>1&&f(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q)}
    for(let i=p.length-1;i>=0;i--){const q=p[i];while(up.length>1&&f(up[up.length-2],up[up.length-1],q)<=0)up.pop();up.push(q)}
    lo.pop();up.pop();return lo.concat(up)}
  const poly=p=>'M'+p.map(q=>Math.round(q[0]*100)/100+' '+Math.round(q[1]*100)/100).join('L')+'Z';
  function chain(es){if(es.length===1)return poly(pts(es[0]));let s='',prev=pts(es[0]);
    for(let i=1;i<es.length;i++){const n=pts(es[i]);s+=poly(hull(prev.concat(n)));prev=n}return s}
  /* lit version: slightly smaller, moved towards a light at upper left */
  const lit=(es,k=0.84,m=0.13)=>es.map(e=>{const r=Math.sqrt(Math.min(e.a,e.d));return{c:[e.c[0]-r*m,e.c[1]-r*m*0.8],a:e.a*k*k,b:e.b*k*k,d:e.d*k*k}});
  /* resample key stations [t, r, off] along a bone */
  function bone(a,b,keys,offDir,n=9){const T=keys.map(k=>k[0]),r=curve(T,keys.map(k=>k[1])),o=curve(T,keys.map(k=>k[2]||0)),out=[];
    for(let i=0;i<=n;i++){const t=lerp(T[0],T[T.length-1],i/n);out.push(ball(add(mix(a,b,t),mul(offDir,o(t))),r(t)))}return out}

  /* ---- svg nodes, back to front ---- */
  svg.textContent='';
  const g=document.createElementNS(NS,'g');svg.appendChild(g);const node={};
  const mk=(name,fill,o)=>{const e=document.createElementNS(NS,'path');e.setAttribute('fill',fill);if(o)for(const k in o)e.setAttribute(k,o[k]);g.appendChild(e);node[name]=e};
  const pair=(n,d,l)=>{mk(n+'D',d);mk(n,l)};
  const stroke=(n,c,w)=>mk(n,'none',{stroke:c,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round'});
  mk('floor',C.floor);mk('shadow',C.shade);
  mk('bun',C.hair);
  mk('hipsD',C.legD);
  for(const s of['L','R']){pair('foot'+s,C.skinD,C.skin);pair('leg'+s,C.legD,C.leg)}
  pair('torso',C.skinD,C.skin);mk('hips',C.leg);pair('top',C.topD,C.top);mk('neckline',C.skin);mk('straps',C.top);
  mk('neck',C.skin);mk('neckD',C.skinD);
  mk('hair',C.hair);mk('ear',C.skinD);pair('face',C.skinD,C.skin);mk('fringe',C.hair);stroke('lines',C.hair,0.8);
  mk('farSleeve',C.steel);mk('bar',C.steel);mk('barL',C.steelL);
  for(const s of['L','R']){mk('p2D'+s,C.plate2D);mk('p1D'+s,C.plateD);mk('p1'+s,C.plate);mk('marks'+s,C.plateD);mk('p2S'+s,C.plate2D);mk('p2'+s,C.plate2);mk('sleeve'+s,C.steel)}
  for(const s of['L','R']){pair('arm'+s,C.skinD,C.skin);pair('hand'+s,C.skinD,C.skin);stroke('fing'+s,C.skinD,0.6)}
  const set=(n,d)=>node[n].setAttribute('d',d), two=(n,es,k,m)=>{set(n+'D',chain(es));set(n,chain(lit(es,k,m)))};

  /* ---- keyframes at 0, 25, 50, 75, 100 ---- */
  const K=[0,25,50,75,100];
  const k={
    px:curve(K,[0,0,0,24.4,24.4]), py:curve(K,[84,51,59,65,65]), pz:curve(K,[-1,-22,-4,0,0]),
    pitch:curve(K,[2,46,4,1,0]),
    headYaw:curve(K,[0,0,0,68,0]), headPitch:curve(K,[-2,4,8,0,-3]),
    yawL:curve(K,[-38,-42,-42,-8,-6]), yawR:curve(K,[38,42,42,84,84]),
    pan:curve(K,[0,0,-12,-4,-45])
  };
  const RELEASE=80, PHI0=Math.asin((24.4-B.hip+STANCE)/85.6), PHI1=rad(-4);

  function spine(p){                                   /* pelvis + trunk frame */
    let x=k.px(p),y=k.py(p),z=k.pz(p);
    const a=rad(k.pitch(p)),lean=rad(-7*Math.sin(Math.PI*ss(76,100,p)));
    if(p>75){const phi=lerp(PHI0,PHI1,ss(75,99,p));      /* swing over the straight standing leg */
      x=-STANCE+85.6*Math.sin(phi)+B.hip*Math.cos(lean);y=B.ankle+85.6*Math.cos(phi)+B.hip*Math.sin(lean)}
    else if(p>25)y=Math.min(y,B.ankle+Math.sqrt(85.6*85.6-(x-B.hip+STANCE)**2));   /* back leg never over-reaches */
    let up=[0,Math.cos(a),Math.sin(a)],fw=[0,-Math.sin(a),Math.cos(a)],rt=[1,0,0];
    up=rot(up,[0,0,1],lean);rt=rot(rt,[0,0,1],lean);
    return{o:V(x,y,z),up,fw,rt};
  }
  const at=(f,r,u,w)=>add(add(add(f.o,mul(f.rt,r)),mul(f.up,u)),mul(f.fw,w));
  const footDir=y=>[Math.sin(rad(y)),0,Math.cos(rad(y))];

  /* Barbell height while held follows from straight arms. The lowest point is
     solved once so that the plates touch the floor exactly at 25. */
  const ARM=B.upper+B.fore+B.grip-0.4, GX=15, BZ=11;
  const heldY=p=>{const s=at(spine(p),B.sh,B.shUp,0);return s[1]-Math.sqrt(ARM*ARM-(GX-s[0])**2-(BZ-s[2])**2)};
  const drop=heldY(25)-PLATE, py0=k.py;
  k.py=p=>py0(p)-drop*(p<25?ss(0,25,p):1-ss(25,50,p));

  /* Free arm poses are solved once from where the wrist should be in the trunk
     frame, then stored as joint directions so that arcs stay natural. */
  const arm=(wrist,pole,h,e=0)=>{const a=V(B.sh-2.4*e,B.shUp+3.6*e,0),q=ik(a,wrist,B.upper,B.fore,nor(pole));return{u:nor(sub(q.mid,a)),f:nor(sub(q.end,q.mid)),h:nor(h),c:0}};
  const armKeys=[null,null,
    arm([2.2,27,17],[.8,-.6,-.1],[-.06,.97,.2]),     /* 50  palms together at the heart */
    arm([71.1,42.5,1],[0,-1,-.3],[1,-.02,0]),          /* 75  arms wide */
    arm([2.3,92,3],[1,.1,.25],[-.05,1,0],1)            /* 100 palms together overhead */
  ];

  function solve(p){
    const f=spine(p),S={f,p};
    /* legs */
    const fl=footDir(k.yawL(p)),fr=footDir(k.yawR(p));
    const step=ss(54,69,p),ax=STANCE+26*step,ay=B.ankle+7*Math.sin(Math.PI*step);
    const hipL=at(f,-B.hip,0,0),hipR=at(f,B.hip,0,0),ankL=V(-STANCE,B.ankle,0);
    const l=ik(hipL,ankL,B.thigh,B.shin,add(fl,[0,.15,0]));
    S.L={hip:hipL,knee:l.mid,ankle:l.end,side:l.side,toe:fl,sole:[0,-1,0]};
    if(p<=RELEASE){const r=ik(hipR,V(ax,ay,0),B.thigh,B.shin,add(fr,[0,.15,0]));
      S.R={hip:hipR,knee:r.mid,ankle:r.end,side:r.side,toe:fr,sole:[0,-1,0]}}
    else{
      const q=free0||(free0=solve(RELEASE).R),t=ss(RELEASE-3,100,p)-ss(RELEASE-3,100,RELEASE),T=t/(1-ss(RELEASE-3,100,RELEASE));
      const lift=Math.sin(Math.PI*T);
      let th=slerp(nor(sub(q.knee,q.hip)),nor([.90,-.30,.30]),T);th=nor(add(th,[0,.22*lift,.12*lift]));
      const sh=slerp(nor(sub(q.ankle,q.knee)),nor([-.955,-.22,-.19]),T);
      const knee=add(hipR,mul(th,B.thigh)),ankle=add(knee,mul(sh,B.shin));
      const toe=slerp(q.toe,nor([-.10,-.99,.14]),T),sole=nor(sub([-1,0,0].map((v,i)=>lerp([0,-1,0][i],v,T)),[0,0,0]));
      S.R={hip:hipR,knee,ankle,side:nor([1,.3,.2]),toe,sole:nor(sub(sole,mul(toe,dot(sole,toe))))};
    }
    /* barbell: held, set down, then rolls towards the viewer and rests */
    const roll=ss(28,58,p)*138;
    S.bar={y:p<25?heldY(p):PLATE,z:BZ+roll,spin:roll/PLATE};
    /* arms */
    for(const s of[-1,1]){
      const e=ss(76,100,p),sh=at(f,s*(B.sh-2.4*e),B.shUp+3.6*e,0);let u,fo,h,curl;
      if(p<=25){u=fo=h=nor(sub(V(s*GX,S.bar.y,BZ),sh));curl=1}
      else{
        const i=p<50?1:p<75?2:3,t=ss(0,1,(p-K[i])/25),m=a=>[a[0]*s,a[1],a[2]];
        const a=i===1?(()=>{const q=held0||(held0=solve(25)),d=q.arm[1].u;return{u:d,f:d,h:d,c:1}})():armKeys[i],b=armKeys[i+1];
        u=m(slerp(a.u,b.u,t));const ap=i===1?Math.sin(Math.PI*t):0,wide=v=>nor(add(v,[.62*ap,0,.45*ap]));   /* hands travel up side by side, never through each other */
        fo=m(wide(slerp(a.f,b.f,i===1?ss(0.06,1,(p-25)/25):t)));h=m(wide(slerp(a.h,b.h,t)));curl=lerp(a.c,b.c,cl(t*2.2,0,1));
      }
      const el=add(sh,mul(u,B.upper)),wr=add(el,mul(fo,B.fore));
      (S.arm||(S.arm={}))[s]={sh,el,wr,u,fo,h,curl,s};
    }
    S.pan=k.pan(p);
    return S;
  }
  let free0,held0;

  /* ---- drawing ---- */
  const disc=(x,y,z,r)=>ell(V(x,y,z),[0.01,0,0],[0,r,0],[0,0,r]);
  const flat=(x,z,a,b)=>ell(V(x,0,z),[a,0,0],[0,.01,0],[0,0,b]);
  function drawLeg(n,L){
    const back=mul(L.side,-1),d=nor(sub(L.knee,L.hip)),e=nor(sub(L.ankle,L.knee));
    const th=bone(L.hip,L.knee,[[0,9.2,0],[.22,9.2,-.3],[.5,7.7,-.7],[.78,6.1,-.3],[1,5.5,0]],back,12);
    const sh=bone(L.knee,L.ankle,[[0,5.5,0],[.14,5.2,.3],[.34,5.5,1.3],[.6,4.2,.8],[.84,3.05,.1]],back,12);
    two('leg'+n,th.concat(sh),.84,.12);
    /* foot in its own frame: toe direction, sole direction, width */
    const t=L.toe,up=mul(L.sole,-1),w=nor(crs(up,t)),q=(a,b)=>add(add(L.ankle,mul(t,a)),mul(up,b));
    const E=(a,b,rw,rh,rt)=>ell(q(a,b),mul(w,rw),mul(up,rh),mul(t,rt));
    const an=bone(L.knee,L.ankle,[[.78,3.0,.2],[1,2.9,0]],back,3);
    const ft=[ball(L.ankle,2.9),E(-2.6,-4,2.9,3.4,3.2),E(2,-3.4,3.2,3.9,3.6),E(7,-4.4,3.8,2.9,3.6),E(12.5,-5.3,4.3,2.1,3.2),E(16.5,-5.9,3.7,1.5,2.4)];
    const esD=chain(an)+chain(ft);set('foot'+n+'D',esD);set('foot'+n,chain(lit(an,.86,.1))+chain(lit(ft,.86,.1)));
  }
  function drawArm(n,A){
    const out=nor(sub(mul(A.u,0),nor(add(A.u,mul(A.fo,-1.001)))));
    const o=len(sub(A.u,A.fo))<.05?[0,0,0]:out;
    const es=bone(A.sh,A.el,[[0,4.9,0],[.2,5.6,0],[.45,4.9,0],[.76,4.0,0],[1,3.5,0]],o,10)
      .concat(bone(A.el,A.wr,[[0,3.5,0],[.2,3.8,0],[.5,3.25,0],[.85,2.3,0],[1,2.1,0]],o,9));
    set('arm'+n+'D',chain(es));
    set('arm'+n,chain(es.map((e,i)=>{const q=ss(2,8,i);return lit([e],lerp(1,.83,q),lerp(0,.13,q))[0]})));  /* no rim at the shoulder, so it joins the trunk */
    /* hand: palm, two finger joints that curl, thumb */
    let pal=nor(sub([-A.s*.3,A.curl>0?-.0:-.2,-1],mul(A.h,dot([-A.s*.3,-.0,-1],A.h))));
    const p=S.p;const inw=[-A.s,0,0],down=[0,-1,0];
    const want=p<=25?[0,0,-1]:p<50?mix([0,0,-1],inw,ss(25,45,p)):p<75?mix(inw,down,ss(50,72,p)):mix(down,inw,ss(75,96,p));
    pal=nor(sub(want,mul(A.h,dot(want,A.h))));
    const w=nor(crs(A.h,pal)),thumbSide=mul(w,dot(w,p<=50?[-A.s,.6,.3]:[0,.4,1])>0?1:-1);
    const c=A.curl,f1=rot(A.h,nor(crs(A.h,pal)),c*1.5),f2=rot(A.h,nor(crs(A.h,pal)),c*2.9);
    const p0=A.wr,p1=add(p0,mul(A.h,7.4)),p2=add(p1,mul(f1,4.8)),p3=add(p2,mul(f2,4.2));
    const E=(c0,a,rw,rh,ra)=>ell(c0,mul(w,rw),mul(nor(crs(a,w)),rh),mul(a,ra));
    const palm=[ball(p0,2),E(add(p0,mul(A.h,3)),A.h,3.1,1.8,2),E(p1,A.h,3.5,1.6,1.8)];
    const fin=[E(p1,A.h,3.5,1.7,1.8),E(p2,f1,3.3,1.5,1.5),E(p3,f2,2.2,1.15,1.4)];
    const th0=add(p0,add(mul(A.h,2.4),mul(thumbSide,1.8))),th1=add(th0,add(mul(A.h,3.2),mul(thumbSide,1.6))),th2=add(th1,add(mul(A.h,2.6),mul(thumbSide,.1-c*2.4)));
    const th=[ball(th0,1.4),ball(th1,1.2),ball(th2,.95)];
    set('hand'+n+'D',chain(palm)+chain(fin)+chain(th));set('hand'+n,chain(lit(palm,.86,.08))+chain(lit(fin,.84,.08))+chain(lit(th,.8,.08)));
    let ln='';if(c>.5){for(const j of[-1.6,0,1.6]){const a=P(add(add(p1,mul(w,j)),mul(pal,-1.3))),b=P(add(add(p2,mul(w,j)),mul(pal,-.4)));ln+=`M${a[0].toFixed(2)} ${a[1].toFixed(2)}L${b[0].toFixed(2)} ${b[1].toFixed(2)}`}}
    set('fing'+n,ln);
  }
  let S;
  function draw(p){
    S=solve(p);pan=S.pan;const f=S.f;
    if(!opts||opts.floor!==false)set('floor',poly(pts(flat(-9,44,150,104))));
    const near=1-cl((S.R.ankle[1]-B.ankle)/30,0,1);
    const sh=(x,z,a,b)=>poly(pts(flat(x,z,a,b)));
    set('shadow',sh(-STANCE+S.L.toe[0]*7,S.L.toe[2]*7,13,9)+(near>.02?sh(S.R.ankle[0]+S.R.toe[0]*7,S.R.toe[2]*7,13*near,9*near):'')
      +(()=>{const c=1-cl((S.bar.y-PLATE)/70,0,.55);return sh(-68,S.bar.z,6,15*c)+sh(69,S.bar.z,6,15*c)})());
    drawLeg('L',S.L);drawLeg('R',S.R);
    /* trunk */
    const T=(u,a,b,w=0,h=3)=>ell(at(f,0,u,w),mul(f.rt,a),mul(f.up,h),mul(f.fw,b));
    const run=(keys,n)=>{const X=keys.map(q=>q[0]),a=curve(X,keys.map(q=>q[1])),b=curve(X,keys.map(q=>q[2])),w=curve(X,keys.map(q=>q[3])),o=[];
      for(let i=0;i<=n;i++){const u=lerp(X[0],X[X.length-1],i/n);o.push(T(u,a(u),b(u),w(u)))}return o};
    const body=[[-6.2,8.6,7,-1.2],[-3.5,11.8,9,-1.4],[0,15.6,10.5,-1.6],[7,14.2,9.6,-.8],[17,10.9,7.8,.4],[28,13,9,.8],[36,14.6,9.4,.6],[43,14.4,7.6,0],[48,8,5.4,-.6]];
    const cut=(a,b)=>{const X=body.map(q=>q[0]),F=[1,2,3].map(i=>curve(X,body.map(q=>q[i])));const o=[];for(let u=a;u<=b+.01;u+=(b-a)/8)o.push([u,F[0](u),F[1](u),F[2](u)]);return o};
    const e=ss(76,100,p),traps=[-1,1].map(s=>[ball(at(f,s*2,47.5,-1),4.2),ball(at(f,s*9,43.1+1.4*e,-.4),4.7),ball(at(f,s*(15.6-2.4*e),40.9+3.4*e,0),4.9)]);
    set('torsoD','');set('torso',chain(run(cut(28,46),8))+traps.map(chain).join(''));
    {const h=run(cut(-6.2,14),12);set('hipsD',chain(h));set('hips',chain(lit(h,.9,.09)))}
    two('top',run(cut(15,37),10),.88,.1);
    set('neckline',chain([T(43,8.2,4,4,3),T(39.5,6.3,4,5.8,3)]));
    set('straps',[-1,1].map(s=>chain([ball(at(f,s*10,38.5,6.6),1.8),ball(at(f,s*9.6,43,5.2),1.5),ball(at(f,s*8.8,46.6,1.2),1.35)])).join(''));
    /* head */
    const yaw=rad(k.headYaw(p)),hp=rad(k.headPitch(p));
    const fd=[Math.sin(yaw)*Math.cos(hp),-Math.sin(hp),Math.cos(yaw)*Math.cos(hp)],hr=[Math.cos(yaw),0,-Math.sin(yaw)],hu=crs(fd,hr);
    const nb=at(f,0,46,-.6),hc=add(add(nb,mul(nor(add(mul(f.up,.75),[0,.5,0])),17.5)),mul(fd,1.6));
    const H=(r,u,w)=>add(add(add(hc,mul(hr,r)),mul(hu,u)),mul(fd,w));
    const HE=(r,u,w,a,h,b)=>ell(H(r,u,w),mul(hr,a),mul(hu,h),mul(fd,b));
    const ne=[ball(nb,5),ball(mix(nb,H(0,-5,-2),.5),4.2),ball(H(0,-5,-2),4.4)];
    set('neck',chain(ne));set('neckD',chain([ball(H(0,-6.5,-.6),4.2),ball(mix(nb,H(0,-6,0),.62),3.5)]));
    set('bun',poly(pts(HE(0,9.5,-7.5,4.6,4.4,4.6))));
    set('hair',chain([HE(0,2.4,-1.6,8.1,8.6,8.8),HE(0,-1.5,-3.6,7.2,6.5,6)]));
    const face=[HE(0,.6,1.6,6.9,7.6,7),HE(0,-3,2.4,6.1,5.6,6),HE(0,-7.6,4.2,3,2.4,3)];
    const nose=[HE(0,1,8,.9,1,.8),HE(0,-1.8,9.4,1.2,1,1.1)];
    set('faceD',chain(face)+chain(nose));set('face',chain(lit(face,.92,.07))+chain(lit(nose,.9,.05)));
    const es=(cy>0)?1:-1;const ear=H(-7*es*(dot(hr,[sy,0,cy])<0?1:1),-1,-1);
    const side=dot(hr,[sy,0,cy])>0?1:-1;set('ear',Math.abs(dot(hr,[sy,0,cy]))>.25?poly(pts(HE(side*7,-1,-.6,.9,2.1,1.4))):'');
    set('fringe',chain([HE(0,7.7,2,5.6,2.8,4.6),HE(0,8.2,-1,7.2,3.4,6)]));
    /* calm closed eyes, brow and mouth: only where the surface faces us */
    const cam=[sy*cp,sp,cy*cp];let ln='';
    const arc=(ps)=>{const o=ps.map(q=>{const r=q[0],u=q[1],w=Math.sqrt(Math.max(0,1-(r/7)**2-(u/9.4)**2))*8.6;return{p:P(H(r,u,w)),v:dot(add(add(mul(hr,r/7),mul(hu,u/9.4)),mul(fd,w/8.6)),cam)}}).filter(o=>o.v>.22);
      if(o.length>2)ln+='M'+o.map(a=>a.p[0].toFixed(2)+' '+a.p[1].toFixed(2)).join('L')};
    for(const s of[-1,1]){arc([[s*1.8,.1],[s*2.7,-.45],[s*3.7,-.4],[s*4.6,.15]]);arc([[s*1.6,2.7],[s*3,3.2],[s*4.7,2.5]])}
    arc([[-2.2,-4.9],[-1.2,-5.5],[0,-5.7],[1.2,-5.5],[2.2,-4.9]]);
    set('lines',ln);
    /* barbell */
    const by=S.bar.y,bz=S.bar.z,cyl=(x0,x1,r)=>chain([disc(x0,by,bz,r),disc(x1,by,bz,r)]);
    set('bar',cyl(-66,66,1.35));set('barL',chain([ball(V(-65,by+.5,bz),.35),ball(V(65,by+.5,bz),.35)]));
    for(const s of[-1,1]){const n=s<0?'L':'R',o=(a,b)=>s<0?[-b,-a]:[a,b];
      const a=o(66,70),b=o(70.4,73),c=o(73,82);
      set('p1D'+n,cyl(a[0],a[1],PLATE));set('p1'+n,poly(pts(disc(a[1],by,bz,PLATE-1.6))));
      let mk='';for(let i=0;i<5;i++){const an=S.bar.spin+i*2*Math.PI/5;mk+=poly(pts(ell(V(a[1],by+Math.cos(an)*(PLATE-5.6),bz+Math.sin(an)*(PLATE-5.6)),[.01,0,0],[0,2,0],[0,0,2])))}
      set('marks'+n,mk);
      const inner=s<0;                                  /* on the far side the small plate sits behind the big one */
      set('p2D'+n,inner?cyl(b[0],b[1],14):'');set('p2S'+n,inner?cyl(a[1]-.1,a[1]+1.4,3.4):cyl(b[0],b[1],14));set('p2'+n,inner?'':poly(pts(disc(b[1],by,bz,13))));
      set('sleeve'+n,inner?cyl(-65.8,-63,2.3):cyl(c[0],c[1],2.2));
      if(inner)set('farSleeve',cyl(c[0],c[1],2.2));
    }
    drawArm('L',S.arm[-1]);drawArm('R',S.arm[1]);
  }
  return{set:draw,pose:solve,bones:B};
}
