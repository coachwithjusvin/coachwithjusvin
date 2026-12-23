/* A toran: marigolds (genda) and mango leaves strung over the About section.
   It hangs still. A pointer or finger brushing past sets it swinging, then it settles and the loop stops.
   createMarigold is also used by the plate. Decorative only; nothing here is needed to read the page. */
(function(){
'use strict';
const TAU=Math.PI*2;
/* Small seeded random, so every visit draws the same garland */
const seeded=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const TONES={
  orange:['#8F2D08','#D9500B','#F26F0C','#FF8E1C','#FFAE3D'],
  yellow:['#A8500A','#EE920A','#FFB31A','#FFC93C','#FFE07A']
};
const f1=n=>n.toFixed(2);

/* One marigold as flat shapes, back to front: rings of ruffled petals, each ring over its own shadow */
window.createMarigold=function(radius,tone,seed,simple){
  const rnd=seeded(seed),T=TONES[tone],out=[];
  const rings=simple?[[1,9],[.66,7],[.34,4]]:[[1,12],[.83,11],[.66,9],[.49,7],[.32,5],[.17,3]];
  function petal(a,tip,half,wob){
    /* a fan with a frilled edge: three soft lobes */
    const base=tip*.3,at=(r,t)=>f1(Math.cos(a+t)*r*radius)+' '+f1(Math.sin(a+t)*r*radius);
    const side=tip*.86;
    return`M${at(base,-half*.5)}L${at(side,-half)}Q${at(tip*1.03,-half*1.02)} ${at(tip*(.985+wob),-half*.5)}Q${at(tip*.9,-half*.32)} ${at(tip*(1.02+wob),-half*.12)}Q${at(tip*1.06,half*.12)} ${at(tip*(.99-wob),half*.36)}Q${at(tip*.91,half*.52)} ${at(tip*(.99-wob),half*.66)}Q${at(tip*1.03,half*1.04)} ${at(side,half)}L${at(base,half*.5)}Z`;
  }
  /* a dark heart, so nothing behind shows through the middle */
  const heart=c=>`M${f1(-c)} 0A${f1(c)} ${f1(c)} 0 1 1 ${f1(c)} 0A${f1(c)} ${f1(c)} 0 1 1 ${f1(-c)} 0Z`;
  out.push({d:heart(radius*.8),fill:T[1]});
  rings.forEach(([tip,n],k)=>{
    const turn=rnd()*TAU,half=Math.PI/n*1.24;
    for(let i=0;i<n;i++){
      const a=turn+i*TAU/n+(rnd()-.5)*.22,t=tip*(.93+rnd()*.12),w=(rnd()-.5)*.07;
      /* each petal lies on its own dark edge; light comes from the upper left */
      out.push({d:petal(a-.02,t+.035,half*1.1,w),fill:T[k?1:0]});
      const v=2.5-(Math.cos(a)*.5+Math.sin(a)*.85)*(.35+tip*.75)+(rnd()-.5)*1.1;
      out.push({d:petal(a,t,half*.9,w),fill:T[Math.max(2,Math.min(4,Math.round(v)))]});
    }
  });
  out.push({d:heart(radius*.05),fill:T[1]});
  return out;
};

function leafShape(len,w,bend){
  const m=bend*w;
  return{
    body:`M0 0C${f1(w*.5)} ${f1(len*.1)} ${f1(w+m)} ${f1(len*.32)} ${f1(w*.72+m)} ${f1(len*.62)}C${f1(w*.5+m)} ${f1(len*.82)} ${f1(w*.12+m)} ${f1(len*.92)} ${f1(m*.6)} ${f1(len)}C${f1(-w*.3+m)} ${f1(len*.9)} ${f1(-w*.62+m)} ${f1(len*.8)} ${f1(-w*.78+m)} ${f1(len*.6)}C${f1(-w+m)} ${f1(len*.3)} ${f1(-w*.5)} ${f1(len*.1)} 0 0Z`,
    half:`M0 0C${f1(w*.5)} ${f1(len*.1)} ${f1(w+m)} ${f1(len*.32)} ${f1(w*.72+m)} ${f1(len*.62)}C${f1(w*.5+m)} ${f1(len*.82)} ${f1(w*.12+m)} ${f1(len*.92)} ${f1(m*.6)} ${f1(len)}C${f1(m*1.1)} ${f1(len*.66)} ${f1(m*1.1)} ${f1(len*.3)} 0 0Z`,
    rib:`M0 0C${f1(m*1.1)} ${f1(len*.3)} ${f1(m*1.1)} ${f1(len*.66)} ${f1(m*.6)} ${f1(len*.95)}`,
    veins:[.24,.38,.52,.66].map(t=>`M${f1(m)} ${f1(len*t)}L${f1(w*.62*(1.1-t*.4)+m)} ${f1(len*(t+.09))}M${f1(m)} ${f1(len*t)}L${f1(-w*.62*(1.1-t*.4)+m)} ${f1(len*(t+.09))}`).join('')
  };
}

window.createGarland=function(host,calm){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)return;
  host.append(canvas);
  const STEP=1/120;
  let W=0,H=0,D=0,dpr=1,res=1,slow=0,sprites=null,ropes=[],leaves=[],knots=[],petals=[],raf=0,last=0,acc=0,quiet=0,near=false,built=0;

  /* w by h, with the point it turns about at ox, oy. Cut close: empty pixels cost as much as full ones. */
  function sprite(w,h,ox,oy,paint){
    const c=document.createElement('canvas');c.width=Math.ceil(w*dpr);c.height=Math.ceil(h*dpr);
    const x=c.getContext('2d');x.scale(dpr,dpr);x.translate(ox,oy);paint(x);
    return{c,w:c.width/dpr,h:c.height/dpr,ox,oy};
  }
  function makeSprites(){
    const flower=(tone,seed)=>sprite(D*1.24,D*1.24,D*.62,D*.62,x=>{for(const p of createMarigold(D*.56,tone,seed)){x.fillStyle=p.fill;x.fill(new Path2D(p.d))}});
    const leaf=(len,w,bend,a,b)=>sprite(w*2.7,len+3,w*1.35,1.5,x=>{
      const s=leafShape(len,w,bend);
      x.fillStyle=a;x.fill(new Path2D(s.body));x.fillStyle=b;x.fill(new Path2D(s.half));
      x.lineCap='round';x.strokeStyle='#A9CF6B';x.lineWidth=Math.max(.7,D*.022);x.globalAlpha=.55;x.stroke(new Path2D(s.veins));
      x.globalAlpha=1;x.lineWidth=Math.max(1,D*.04);x.stroke(new Path2D(s.rib));
    });
    sprites={
      orange:[11,27,43].map(s=>flower('orange',s)),yellow:[5,19,38].map(s=>flower('yellow',s)),
      leaf:[leaf(D*1.75,D*.25,.3,'#4E9A3D','#2F7A3A'),leaf(D*1.62,D*.24,-.35,'#3B8A3C','#24683A'),leaf(D*1.85,D*.26,.05,'#5CA743','#37833B')]
    };
  }
  const dot=(x,y,o)=>Object.assign({x,y,px:x,py:y,fix:false,s:1,spr:null,turn:0},o);

  function layout(){
    const rnd=seeded(108);
    D=H/5.75;
    const bays=Math.max(2,Math.round(W/(D*6.3))),bay=W/bays,top=D*.78;
    ropes=[];leaves=[];knots=[];petals=[];
    const pick=(tone)=>sprites[tone][Math.floor(rnd()*3)];
    /* mango leaves along the lintel */
    const gap=bay/Math.round(bay/(D*.6));
    for(let x=gap/2;x<W+gap/2;x+=gap)leaves.push({x,y:top-D*.14,a:0,v:0,rest:(rnd()-.5)*.2,spr:sprites.leaf[Math.floor(rnd()*3)],s:.92+rnd()*.14});
    const xs=[];for(let i=-1;i<=bays;i++)xs.push(bay*(i+.5));
    /* swags between the knots; the outer two run off the edges */
    for(let i=0;i<xs.length-1;i++){
      const gapS=D*.74,n=Math.round(bay*1.2/gapS),r=[];
      for(let k=0;k<=n;k++){
        const t=k/n,mid=Math.sin(Math.PI*t);
        r.push(dot(xs[i]+bay*t,top+mid*bay*.27,{fix:k===0||k===n,s:.8+.24*mid,spr:pick((k+(n>>1))%2?'orange':'yellow'),turn:rnd()*TAU}));
      }
      ropes.push({r,gap:bay*1.2/n,kind:'swag'});
    }
    /* straight strands from each knot, ending in mango leaves */
    xs.forEach((x,i)=>{
      if(x<-D||x>W+D)return;
      const r=[],n=4;
      for(let k=0;k<=n;k++)r.push(dot(x,top+k*D*.72,{fix:k===0,s:1.02-.05*k,spr:k===0?null:pick(k%2?'yellow':'orange'),turn:rnd()*TAU}));
      r.push(dot(x,top+n*D*.72+D*.9,{tip:true}));
      ropes.push({r,gap:D*.72,kind:'strand'});
      knots.push({x,y:top,spr:pick('orange'),s:1.3,turn:rnd()*TAU});
    });
    for(let i=0;i<900;i++)step(.96);           /* let it find its hanging shape before anyone sees it */
    for(const o of ropes)for(const p of o.r){p.px=p.x;p.py=p.y}
  }

  function step(keep){
    const g=D*75*STEP*STEP;
    let most=0;
    for(const o of ropes){
      for(const p of o.r)if(!p.fix){
        const vx=(p.x-p.px)*keep,vy=(p.y-p.py)*keep;
        p.px=p.x;p.py=p.y;p.x+=vx;p.y+=vy+g;
      }
      for(let it=0;it<10;it++)for(let k=1;k<o.r.length;k++){
        const a=o.r[k-1],b=o.r[k],rest=b.tip?D*.9:o.gap,dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,m=(d-rest)/d;
        const wa=a.fix?0:b.fix?1:b.tip?.12:.5,wb=b.fix?0:a.fix?1:1-wa;
        if(o.kind==='strand'&&k>1){
          /* a strung strand bends in a curve, it does not fold */
          const z=o.r[k-2],qx=b.x-z.x,qy=b.y-z.y,qd=Math.hypot(qx,qy)||1,want=(o.gap+rest)*.965;
          if(qd<want){const h=(want-qd)/qd*.5;b.x+=qx*h;b.y+=qy*h;if(!z.fix){z.x-=qx*h*.4;z.y-=qy*h*.4}}
        }
        a.x+=dx*m*wa;a.y+=dy*m*wa;b.x-=dx*m*wb;b.y-=dy*m*wb;
      }
      for(const p of o.r){const v=Math.abs(p.x-p.px)+Math.abs(p.y-p.py);if(v>most)most=v}
    }
    for(let i=0;i<leaves.length;i++){
      const l=leaves[i],L=leaves[i-1]||l,R=leaves[i+1]||l;
      l.v+=((-52*l.a)+(L.a+R.a-2*l.a)*26)*STEP;l.v*=.981;
    }
    for(const l of leaves){l.a+=l.v*STEP;const v=Math.abs(l.v)*D*.012;if(v>most)most=v}
    for(const p of petals){p.life-=STEP;p.vy+=(D*9-p.vy*2.2)*STEP;p.vx*=.992;p.x+=(p.vx+Math.sin(p.life*7+p.turn)*D*.7)*STEP;p.y+=p.vy*STEP;p.turn+=p.spin*STEP}
    if(petals.length){petals=petals.filter(p=>p.life>0);most=1}
    return most;
  }

  function put(s,x,y,a,k,sq){
    const c=Math.cos(a)*res*k,n=Math.sin(a)*res*k;
    ctx.setTransform(c,n,-n*sq,c*sq,x*res,y*res);ctx.drawImage(s.c,-s.ox,-s.oy,s.w,s.h);
  }
  function thread(r){ctx.moveTo(r[0].x,r[0].y);for(let i=1;i<r.length;i++)if(!r[i].tip)ctx.lineTo(r[i].x,r[i].y)}
  function draw(){
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
    for(const l of leaves)put(l.spr,l.x,l.y,l.a+l.rest,l.s,1);
    ctx.setTransform(res,0,0,res,0,0);ctx.strokeStyle='#E9C98A';ctx.lineWidth=Math.max(1,D*.05);
    ctx.beginPath();ctx.moveTo(0,D*.62);ctx.lineTo(W,D*.62);for(const o of ropes)thread(o.r);ctx.stroke();
    for(const kind of['swag','strand'])for(const o of ropes)if(o.kind===kind){
      const r=o.r,e=r.length-1;
      if(kind==='strand'){
        /* three leaves fanned from the last flower */
        const p=r[e-1],q=r[e],a=Math.atan2(q.y-p.y,q.x-p.x)-Math.PI/2;
        put(sprites.leaf[1],p.x,p.y,a+.42,.72,1);put(sprites.leaf[0],p.x,p.y,a-.42,.72,1);put(sprites.leaf[2],p.x,p.y,a,.86,1);
      }
      for(let k=kind==='swag'?1:e-1;kind==='swag'?k<e:k>0;kind==='swag'?k++:k--){
        const p=r[k],a=r[k-1],b=r[k+1];
        /* flowers sit slightly squashed along the thread, as they do when strung tight */
        const dir=Math.atan2(b.y-a.y,b.x-a.x)+(kind==='swag'?1:-1)*Math.PI/2;
        put(p.spr,p.x,p.y,dir,p.s,.88);
      }
    }
    for(const k of knots)put(k.spr,k.x,k.y,k.turn,k.s,1);
    for(const p of petals){
      ctx.setTransform(res*Math.cos(p.turn),res*Math.sin(p.turn),-res*Math.sin(p.turn)*p.flat,res*Math.cos(p.turn)*p.flat,p.x*res,p.y*res);
      ctx.globalAlpha=Math.min(1,p.life*2.5);ctx.fillStyle=p.fill;ctx.beginPath();ctx.ellipse(0,0,D*.13,D*.085,0,0,TAU);ctx.fill();
    }
    ctx.globalAlpha=1;
  }

  /* On a device that cannot keep up, swing at a lower resolution and sharpen again at rest */
  function scale(to){res=to;canvas.width=Math.round(W*res);canvas.height=Math.round(H*res)}
  function frame(now){
    raf=0;
    if(!near){last=0;return}
    if(last&&res>1){slow=now-last>28?slow+1:Math.max(0,slow-1);if(slow>5){slow=0;scale(1)}}
    acc+=Math.min(.05,last?(now-last)/1000:STEP*2);last=now;
    let most=0;while(acc>=STEP){most=step(.9895);acc-=STEP}
    draw();
    quiet=most<.012?quiet+1:0;
    if(quiet>12){last=0;slow=0;if(res!==dpr){scale(dpr);draw()}acc=0;for(const l of leaves){l.a=l.v=0}for(const o of ropes)for(const p of o.r){p.px=p.x;p.py=p.y}host.removeAttribute('data-swinging');return}
    raf=requestAnimationFrame(frame);
  }
  function wake(){quiet=0;if(!raf&&!calm.matches){host.setAttribute('data-swinging','');raf=requestAnimationFrame(frame)}}

  /* Push whatever lies near the line from (x0,y0) to (x1,y1) */
  function brush(x0,y0,x1,y1,ms){
    const k=STEP*1000/Math.max(4,ms),lim=D*.2,cl=v=>Math.max(-lim,Math.min(lim,v));
    const vx=cl((x1-x0)*k),vy=cl((y1-y0)*k)*.6,dx=x1-x0,dy=y1-y0,q=dx*dx+dy*dy||1,reach=D*1.15;
    let hit=false;
    const nearness=(x,y)=>{const t=Math.max(0,Math.min(1,((x-x0)*dx+(y-y0)*dy)/q));return 1-Math.hypot(x-x0-dx*t,y-y0-dy*t)/reach};
    for(const o of ropes)for(const p of o.r)if(!p.fix){
      const w=nearness(p.x,p.y);if(w<=0)continue;hit=true;
      p.px-=(vx-(p.x-p.px))*w*.5;p.py-=(vy-(p.y-p.py))*w*.3;
    }
    for(const l of leaves){
      const w=nearness(l.x-Math.sin(l.a)*D,l.y+D*1.1*Math.cos(l.a));if(w<=0)continue;hit=true;
      l.v+=Math.max(-6,Math.min(6,-vx/(D*1.2)/STEP-l.v))*w*.5;
    }
    if(hit)wake();
  }
  /* A tap nudges outwards and shakes a few petals loose */
  function tap(x,y){
    let best=null,bd=D*2.2;
    for(const o of ropes)for(const p of o.r)if(!p.fix){
      const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy);
      if(d<bd&&p.spr){bd=d;best=p}
      const w=1-d/(D*2.6);if(w>0){p.px-=(dx||1)/(d||1)*w*D*.13+(x<W/2?1:-1)*w*D*.035;p.py+=w*D*.05}
    }
    for(const l of leaves){const w=1-Math.abs(l.x-x)/(D*3);if(w>0&&y<D*3.2)l.v+=(l.x<x?1:-1)*w*3.4}
    if(best&&petals.length<18)for(let i=0;i<5;i++)petals.push({x:best.x+(Math.random()-.5)*D*.7,y:best.y+D*.2,vx:(Math.random()-.5)*D*3,vy:-D*Math.random()*1.2,turn:Math.random()*TAU,spin:(Math.random()-.5)*7,life:.75+Math.random()*.45,flat:.6+Math.random()*.4,fill:TONES[i%2?'yellow':'orange'][2+i%3]});
    wake();
  }

  let prev=null;
  const local=e=>{const b=host.getBoundingClientRect();return{x:e.clientX-b.left,y:e.clientY-b.top,t:e.timeStamp}};
  /* Listen on the whole section, so a quick pass from outside still counts. Never prevents anything. */
  const zone=host.parentElement;
  zone.addEventListener('pointermove',e=>{
    if(!built||calm.matches)return;
    const p=local(e);
    if(p.y>H+D){prev=null;return}
    if(prev&&p.t-prev.t<120)brush(prev.x,prev.y,p.x,p.y,p.t-prev.t);
    prev=p;
  },{passive:true});
  zone.addEventListener('pointerleave',()=>{prev=null});
  host.addEventListener('pointerdown',e=>{if(built&&!calm.matches){prev=local(e);if(e.pointerType==='touch')return;tap(prev.x,prev.y)}},{passive:true});
  /* On touch, wait for a real tap, so scrolling past does not set it off */
  host.addEventListener('click',e=>{if(built&&!calm.matches&&e.pointerType==='touch'){const p=local(e);tap(p.x,p.y)}});

  function size(){
    const w=host.clientWidth,h=host.clientHeight,r=Math.min(2,window.devicePixelRatio||1);
    if(!w||!h||(built&&w===W&&h===H&&r===dpr))return;
    const fresh=h!==H||r!==dpr||!sprites;
    W=w;H=h;D=H/5.75;dpr=r;scale(r);
    if(fresh)makeSprites();
    layout();built=1;draw();
  }
  /* Nothing is built until the section is close, and nothing runs while it is out of sight */
  new IntersectionObserver(es=>{near=es[es.length-1].isIntersecting;if(near){size();if(host.hasAttribute('data-swinging'))wake()}},{rootMargin:'600px 0px'}).observe(host);
  new ResizeObserver(()=>{if(near)size()}).observe(host);
};
})();
