/* Jusvin Singh, one-page site. No dependencies; assets/figure.js draws the figure. */
(function(){
'use strict';

const SITE={
  /* Put the address here once his mailbox works. While empty, no email is shown. */
  email:"",
  /* His title, used everywhere it appears on the page. If it changes, also edit the two spans marked
     data-nutrition-title and the claude:search line in index.html. */
  nutritionTitle:"nutritionist"
};

const $=(s,r)=>(r||document).querySelector(s), $$=(s,r)=>Array.from((r||document).querySelectorAll(s));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
/* Clearing first makes a repeated message count as a change for screen readers */
function say(el,text){el.textContent='';setTimeout(()=>{el.textContent=text},60)}

const SVG='http://www.w3.org/2000/svg';
const svgEl=(tag,attrs,parent)=>{const e=document.createElementNS(SVG,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.append(e);return e};
/* One-off movement in answer to an action. Does nothing when the visitor prefers less motion. */
const move=(el,frames,opts)=>reduced.matches||!el.animate?null:el.animate(frames,opts);

/* Everything the visitor has chosen. Memory only: nothing is stored or sent. */
const state={
  message:{step:0,answers:[null,null,null,null],text:'',edited:false,key:''},   /* step 0-3 are questions, 4 is the finished message */
  plate:{foods:[],veg:false}
};

/* ---------- Phone menu ---------- */
function setupMenu(){
  const btn=$('[data-menu-button]'),menu=$('[data-menu]');
  function set(open){
    menu.toggleAttribute('data-open',open);
    btn.setAttribute('aria-expanded',String(open));
    btn.setAttribute('aria-label',open?'Close menu':'Open menu');
    btn.textContent=open?'Close':'Menu';
  }
  const isOpen=()=>menu.hasAttribute('data-open');
  btn.addEventListener('click',()=>set(!isOpen()));
  menu.addEventListener('click',e=>{if(e.target.closest('a'))set(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen()){set(false);btn.focus()}});
  document.addEventListener('pointerdown',e=>{if(isOpen()&&!menu.contains(e.target)&&!btn.contains(e.target))set(false)});
  menu.addEventListener('focusout',e=>{if(e.relatedTarget&&e.relatedTarget!==btn&&!menu.contains(e.relatedTarget))set(false)});
}

/* ---------- 1. Signature figure ---------- */
function setupFigure(){
  const root=$('[data-widget="figure"]'),stage=$('[data-stage]',root),slider=$('[data-slider]',root);
  const word=$('[data-pose-word]',root),caption=$('[data-pose-caption]',root),poseLive=$('[data-pose-live]',root);
  const POSES=[
    {name:'Lift',value:'Strength: Lift',text:'Your legs, back and grip hold the weight. Lifting teaches you how to stay steady when you are still.'},
    {name:'Set down',value:'Set down',text:'Your hips go back, your knees bend and the bar meets the floor. Lowering it slowly teaches patience you can take to the mat.'},
    {name:'Pause',value:'Halfway: Pause',text:'The same wide stance, with nothing in your hands. This is where you notice your breath before you move again.'},
    {name:'Warrior II',value:'Warrior II',text:'Your legs press down and your arms reach wide. Holding the pose teaches your legs to work without rushing.'},
    {name:'Tree',value:'Stillness: Tree',text:'One foot holds you up while the rest of you settles. Balancing teaches you to feel your footing before you lift.'}
  ];
  const fig=createFigure(stage,{floor:false});
  let shown=0,goal=0,raf=0,held=false,pose=0,told=0,sayTimer=0;

  /* The one place that draws: p runs from 0 (strength) to 100 (stillness) */
  function paint(p){
    fig.set(p);
    word.style.fontWeight=String(Math.round(800-420*p/100));
    word.style.fontStretch=(125-50*p/100).toFixed(1)+'%';
    const i=Math.round(p/25);
    if(i!==pose){pose=i;word.textContent=POSES[i].name;caption.textContent=POSES[i].text;root.dataset.pose=String(i)}
  }
  function tick(){
    const d=goal-shown;
    shown=Math.abs(d)<.05?goal:shown+d*(held?.45:.14);
    paint(shown);
    raf=shown===goal?0:requestAnimationFrame(tick);
  }
  function go(v){
    goal=Math.min(100,Math.max(0,v));
    if(+slider.value!==Math.round(goal))slider.value=String(goal);
    slider.setAttribute('aria-valuetext',POSES[Math.round(goal/25)].value);
    if(goal)root.setAttribute('data-used','');
    /* Screen readers hear the caption once, after the slider has come to rest */
    clearTimeout(sayTimer);
    sayTimer=setTimeout(()=>{const i=Math.round(goal/25);if(i!==told){told=i;poseLive.textContent=POSES[i].text}},700);
    if(reduced.matches){shown=Math.round(goal/25)*25;paint(shown)}
    else if(!raf)raf=requestAnimationFrame(tick);
  }
  slider.addEventListener('pointerdown',()=>{held=true});
  for(const t of['pointerup','pointercancel'])addEventListener(t,()=>{held=false});
  slider.addEventListener('input',()=>go(+slider.value));
  slider.addEventListener('keydown',e=>{
    const page=e.key==='PageUp'?1:e.key==='PageDown'?-1:0;
    const step={ArrowRight:5,ArrowUp:5,ArrowLeft:-5,ArrowDown:-5}[e.key];
    if(!page&&!step)return;
    e.preventDefault();
    go(page?(page>0?Math.floor(goal/25)+1:Math.ceil(goal/25)-1)*25:goal+step);
  });
  /* The figure itself can be dragged sideways too */
  let from=null;
  stage.addEventListener('pointerdown',e=>{if(e.button)return;from={x:e.clientX,v:goal};held=true;stage.setPointerCapture(e.pointerId);stage.setAttribute('data-dragging','')});
  stage.addEventListener('pointermove',e=>{if(from)go(from.v+(e.clientX-from.x)/Math.min(stage.clientWidth,480)*100)});
  for(const t of['pointerup','pointercancel'])stage.addEventListener(t,()=>{from=null;stage.removeAttribute('data-dragging')});

  paint(0);
  if(+slider.value)go(+slider.value);   /* some browsers restore the slider after a reload */
}

/* ---------- 3a. Breathing pacer ---------- */
function setupBreathing(){
  const root=$('[data-widget="breathing"]'),btn=$('[data-breath-button]',root),note=$('[data-breath-note]',root);
  const word=$('[data-breath-word]',root),count=$('[data-breath-count]',root),live=$('[data-breath-live]',root);
  const beats=$('[data-breath-beats]',root),shape=$('[data-breath-shape]',root),echo=$('[data-breath-echo]',root);
  const IN=4,OUT=6,ROUNDS=6,ROUND=(IN+OUT)*1000,REST='scale(.55)',FULL='scale(1)';
  /* In: starts softly, slows as the lungs fill. Out: lets go, then a long tail. */
  const BREATH=[{transform:REST,easing:'cubic-bezier(.36,0,.5,1)'},{transform:FULL,offset:IN/(IN+OUT),easing:'cubic-bezier(.38,0,.46,1)'},{transform:REST}];
  let timer=0,began=0,last=-1,arch=null,trail=null,phase='';

  /* ready | in | out | stopped | done */
  function set(name,n){
    root.dataset.state=name;
    const running=name==='in'||name==='out';
    word.textContent=name==='in'?'Breathe in':name==='out'?'Breathe out':'Ready when you are';
    count.textContent=running?String(n):'';
    if(phase!==name){phase=name;beats.replaceChildren(...(running?Array.from({length:name==='in'?IN:OUT},()=>document.createElement('i')):[]))}
    if(running){
      Array.from(beats.children).forEach((d,i)=>d.toggleAttribute('data-on',i<n));
      move(count,[{transform:'scale(1.16)'},{transform:'scale(1)'}],{duration:420,easing:'cubic-bezier(.2,.7,.3,1)'});
    }
    btn.textContent=running?'Stop':name==='done'?'Breathe for another minute':'Start one minute of breathing';
    note.textContent=name==='stopped'?'Stopped. Breathe normally.':name==='done'?'That was one minute. Sit for a moment before you get up.':'';
  }
  /* The count reads the arch's own clock, so number and shape cannot drift apart */
  const elapsed=()=>arch?+arch.currentTime||0:performance.now()-began;
  function beat(){
    const ms=elapsed(),s=Math.floor((ms+8)/1000);
    if(s>=(IN+OUT)*ROUNDS){end('done');say(live,'One minute finished.');return}
    if(s!==last){last=s;const t=s%(IN+OUT);if(t<IN)set('in',t+1);else set('out',t-IN+1)}
    timer=setTimeout(beat,Math.max(16,(s+1)*1000-ms));
  }
  function end(name){
    clearTimeout(timer);timer=0;
    for(const [el,a] of[[shape,arch],[echo,trail]])if(a){
      const from=getComputedStyle(el).transform;a.cancel();
      move(el,[{transform:from},{transform:REST}],{duration:700,easing:'cubic-bezier(.3,0,.3,1)'});
    }
    arch=trail=null;set(name);
  }
  btn.addEventListener('click',()=>{
    if(timer){end('stopped');say(live,'Stopped. Breathe normally.');return}
    for(const el of[shape,echo])for(const a of el.getAnimations?el.getAnimations():[])a.cancel();
    arch=move(shape,BREATH,{duration:ROUND,iterations:ROUNDS});
    trail=move(echo,BREATH,{duration:ROUND,iterations:ROUNDS,delay:320});
    began=performance.now();last=-1;beat();
    /* On a short screen, bring the whole arch and its count into view */
    const low=shape.parentElement.getBoundingClientRect().bottom-innerHeight;
    if(low>0)scrollBy({top:Math.min(low,btn.getBoundingClientRect().top-8),behavior:reduced.matches?'auto':'smooth'});
    say(live,'Breathing pacer started. In for four, out for six. It stops after one minute.');
  });
  set('ready');
}

/* ---------- 3b. Desk break ---------- */
function setupDesk(){
  const root=$('[data-widget="desk"]'),list=$('[data-moves]',root),moves=$$('.move',list);
  const next=$('[data-desk-next]',root),prev=$('[data-desk-prev]',root),pos=$('[data-desk-pos]',root),live=$('[data-desk-live]',root);
  const total=moves.length,DONE='That’s your desk break done.';
  const done=document.createElement('li');done.className='desk-done';
  /* a marigold for finishing */
  const flower=svgEl('svg',{viewBox:'-50 -50 100 100','aria-hidden':'true',focusable:'false'},done),petals=svgEl('g',{},flower);
  for(const q of createMarigold(43,'orange',27))svgEl('path',{d:q.d,fill:q.fill},petals);
  done.append(DONE);list.append(done);
  const box=$('[data-desk-figure]',root),play=$('[data-desk-play]',root),figure=createDeskFigure($('[data-desk-svg]',root));
  let n=1,playing=false;
  /* The figure is still until asked. It keeps moving from one move to the next, and stops when out of sight. */
  function run(on){
    playing=on;play.textContent=on?'Pause':'Show me the move';
    if(on)figure.play();else figure.stop();
  }
  play.addEventListener('click',()=>run(!playing));
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)run(false)});
  new IntersectionObserver(es=>{if(playing&&!es[es.length-1].isIntersecting)run(false)}).observe(box);
  /* n is 1..4 for a move, 5 for finished */
  function show(to,quiet){
    n=to;root.dataset.step=n>total?'done':String(n);
    moves.forEach((m,i)=>m.toggleAttribute('data-on',i===n-1));
    done.toggleAttribute('data-on',n>total);
    box.toggleAttribute('data-off',n>total);
    if(n>total)move(petals,[{transform:'scale(.2) rotate(-110deg)',opacity:0},{transform:'scale(1.06) rotate(5deg)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:560,easing:'cubic-bezier(.3,.6,.4,1)'});
    if(n>total){if(playing)run(false)}else figure.show(n-1);
    pos.textContent=n>total?'':`Move ${n} of ${total}`;
    next.textContent=n>total?'Start again':'Next move';
    prev.hidden=n===1;
    if(!quiet)say(live,n>total?DONE:`Move ${n} of ${total}. ${$('h4',moves[n-1]).textContent}`);
  }
  next.addEventListener('click',()=>show(n>total?1:n+1));
  prev.addEventListener('click',()=>{show(n-1);if(prev.hidden)next.focus()});
  show(1,true);
}

/* ---------- 3c. Plate ---------- */
/* When a plate gets silly. The jokes are about the plate and the food, never about the person eating.
   LIMIT is how many foods from one group set the joke off; PLATE_LIMIT is the whole plate. */
const LIMIT={vegetables:5,grains:3,protein:3,fats:3},PLATE_LIMIT=9;
const JOKES={
  vegetables:[
    'That’s the whole sabzi mandi on one plate. Reduce, reduce, reduce!',
    'The sabzi-wala called. He’d like his cart back. Take one off!',
    'So many vegetables that somewhere a mother is crying happy tears. Still, reduce!'],
  grains:[
    'The grains have invited all their cousins. Reduce, reduce, reduce!',
    'This isn’t a plate any more, it’s a ration shop. Put one back on the shelf!',
    'The grains have booked the whole row and nobody else can sit. Reduce, reduce!'],
  protein:[
    'So much protein that the plate has started doing push-ups. Reduce, reduce, reduce!',
    'The protein corner is flexing at everyone else. Send one of them home!',
    'Your plate just asked for its own gym membership. Too much! Take one off!'],
  fats:[
    'Careful, the plate is getting slippery! Reduce, reduce, reduce!',
    'That corner is so rich it should be paying tax. Take one off!',
    'Somewhere a nani is saying “just one more spoon”. Be strong. Reduce, reduce!'],
  plate:[
    'This plate needs a building permit. Reduce, reduce, reduce!',
    'That’s a full wedding buffet, and nobody brought a gift. Take a few things off!',
    'The plate has filed a complaint. Too much! Reduce, reduce, reduce!',
    'Even the table is sweating now. Reduce, reduce, reduce!']
};
/* Two or more foods, all from one group */
const LONELY={
  vegetables:'All vegetables? A rabbit has started following you.',
  grains:'Only grains? They’re having a party and forgot to invite anyone.',
  protein:'Only protein? This plate thinks every day is arm day.',
  fats:'Only nuts, seeds and fats? The squirrels are very impressed.'
};
function setupPlate(){
  const root=$('[data-widget="plate"]'),s=state.plate;
  const response=$('[data-plate-response]',root),live=$('[data-plate-live]',root),veg=$('[data-veg]',root),vegNote=$('[data-veg-note]',root);
  const plate=$('[data-plate]',root),clear=$('[data-plate-clear]',root);
  const bar=$('[data-plate-bar]',root),barText=$('[data-plate-bar-text]',root),mini=$('[data-plate-mini]',root);
  const foods=[],groups=$$('[data-group]',root).map(g=>g.dataset.group);
  let full=false,ready=false,over='',told=-1,turn=0;

  /* Places in a quarter for one to six foods: x, y from the middle of the plate, then size.
     All clear of the label. The two-line label leaves less room, so that quarter has its own. */
  const HIGH=[[64,128,1.55]],PAIR=[[38,126,1.3],[95,121,1.3]];
  const LOW=[[56,138,1.45]],LOWPAIR=[[34,133,1.15],[86,130,1.15]];
  const row=(xs,y,k)=>xs.map(x=>[x,y,k]);
  const PLACES=[HIGH,HIGH.concat(row([92],36,1.25)),HIGH.concat(row([58,118],36,1.25)),PAIR.concat(row([58,118],36,1.25)),PAIR.concat(row([40,90,140],36,1.15)),PAIR.concat(row([38,79,120,160],35,.93))];
  const PLACES_LOW=[LOW,LOW.concat(row([92],31,1.02)),LOW.concat(row([58,118],31,1.02)),LOWPAIR.concat(row([58,118],31,1.02)),LOWPAIR.concat(row([40,90,140],31,1.02)),LOWPAIR.concat(row([38,79,120,160],31,.93))];
  const SIDE={vegetables:[-1,-1],grains:[1,-1],protein:[1,1],fats:[-1,1]};
  const WEDGE={};
  /* The small plate in the phone bar is the big one without its words */
  svgEl('circle',{class:'plate-rim',cx:220,cy:220,r:211},mini);
  for(const g of groups){
    const from=$(`[data-wedge="${g}"]`,plate),copy=from.cloneNode(true);
    $$('text',copy).forEach(t=>t.remove());mini.append(copy);
    WEDGE[g]=[from,copy].map(w=>{
      const line=$('path',w),fill=svgEl('path',{class:'fill',d:line.getAttribute('d')}),on=svgEl('g',{class:'on-plate'});
      line.after(fill,on);return{w,on};
    });
  }
  /* A marigold for the middle, and a ring of small ones for the rim, kept hidden until the plate is full */
  const flower=(r,tone,seed,simple)=>createMarigold(r,tone,seed,simple).map(q=>`<path d="${q.d}" fill="${q.fill}"/>`).join('');
  function bloom(svg,ring){
    const all=svgEl('g',{class:'bloom'},svg),out=[];
    const add=(x,y,html)=>{const at=svgEl('g',{transform:`translate(${x.toFixed(1)} ${y.toFixed(1)})`},all),f=svgEl('g',{},at);f.innerHTML=html;out.push(f)};
    if(ring){const two=[flower(13,'orange',7,true),flower(12,'yellow',9,true)];for(let i=0;i<32;i++){const a=(i-8)/32*Math.PI*2;add(220+Math.cos(a)*211,220+Math.sin(a)*211,two[i%2])}}
    add(220,220,flower(ring?22:40,'orange',27,!ring));
    return{all,out};
  }
  let blooms=null;
  function celebrate(on){
    if(on&&!blooms)blooms=[bloom(plate,true),bloom(mini,false)];
    if(!blooms)return;
    for(const b of blooms){
      b.all.toggleAttribute('data-on',on);
      if(on)b.out.forEach((f,i)=>{const middle=i===b.out.length-1;
        move(f,[{transform:`scale(0) rotate(${middle?-120:-50}deg)`},{transform:'scale(1.18) rotate(6deg)',offset:.6},{transform:'none'}],{duration:middle?620:380,delay:middle?60:120+i*14,fill:'backwards',easing:'cubic-bezier(.3,.6,.4,1)'})});
    }
    /* each quarter gives a small nod, one after the other */
    if(on)groups.forEach((g,i)=>move(WEDGE[g][0].on,[{transform:'none'},{transform:'translateY(-7px)',offset:.4},{transform:'translateY(1.5px)',offset:.75},{transform:'none'}],{duration:420,delay:80+i*70,easing:'ease-out'}));
  }
  /* Put a food down, or take it away */
  function serve(food,on){
    if(!!food.drawn===on)return;
    if(!on){
      for(const d of food.drawn){
        const a=move(d.firstChild,[{transform:'none',opacity:1},{transform:'translateY(-10px) scale(.5)',opacity:0}],{duration:140,easing:'ease-in',fill:'forwards'});
        if(a)a.onfinish=()=>d.remove();else d.remove();
      }
      food.drawn=null;return;
    }
    food.drawn=WEDGE[food.group].map(({on:box})=>{
      const at=svgEl('g',{},box),d=svgEl('g',{},at);
      d.innerHTML=foodDrawing(food.name);       /* fixed drawings from assets/foods.js */
      if(ready)move(d,[
        {transform:'translateY(-34px) scale(1.25) rotate(-14deg)',opacity:0,easing:'cubic-bezier(.4,0,.9,.6)'},
        {transform:'translateY(0) scale(1.1,.86) rotate(3deg)',opacity:1,offset:.46,easing:'ease-out'},
        {transform:'translateY(-4px) scale(.96,1.05) rotate(-1deg)',opacity:1,offset:.7,easing:'ease-in-out'},
        {transform:'none',opacity:1}],{duration:440});
      return at;
    });
  }
  /* Foods already there move over to make room for the next one */
  function arrange(){
    for(const g of groups){
      const here=foods.filter(f=>f.group===g&&f.drawn).sort((a,b)=>s.foods.indexOf(a.name)-s.foods.indexOf(b.name));
      const spots=(g==='fats'?PLACES_LOW:PLACES)[here.length-1],[sx,sy]=SIDE[g];
      here.forEach((f,i)=>{const [x,y,k]=spots[i];for(const d of f.drawn)d.style.transform=`translate(${220+sx*x}px,${220+sy*y}px) scale(${k})`});
    }
  }
  /* The plain lists in the page become buttons */
  $$('[data-group] li',root).forEach(li=>{
    const name=li.textContent.trim(),b=document.createElement('button');
    b.type='button';b.className='chip';b.textContent=name;
    li.textContent='';li.append(b);
    const food={name,li,b,group:li.closest('[data-group]').dataset.group,nonveg:li.hasAttribute('data-nonveg')};
    foods.push(food);
    b.addEventListener('click',()=>{
      const on=!s.foods.includes(name);
      s.foods=on?s.foods.concat(name):s.foods.filter(f=>f!==name);
      vegNote.textContent='';
      const was=full;render();
      say(live,`${name} ${on?'added':'removed'}. ${over||(full&&!was)?response.textContent:''}`.trim());
    });
  });
  const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
  function render(){
    const on=new Set();
    for(const f of foods){
      const chosen=s.foods.includes(f.name);
      f.b.setAttribute('aria-pressed',String(chosen));
      f.li.hidden=s.veg&&f.nonveg;
      if(chosen)on.add(f.group);
      serve(f,chosen);
    }
    arrange();
    for(const g of groups)for(const {w} of WEDGE[g])w.toggleAttribute('data-on',on.has(g));
    const present=groups.filter(g=>on.has(g)),missing=groups.filter(g=>!on.has(g));
    /* Too much of one group, or of everything? */
    const count=g=>foods.filter(f=>f.group===g&&s.foods.includes(f.name)).length,total=s.foods.length,was=over;
    const crowded=groups.filter(g=>count(g)>=LIMIT[g]).sort((x,y)=>count(y)-LIMIT[y]-count(x)+LIMIT[x]);
    over=total>=PLATE_LIMIT?'plate':crowded[0]||'';
    const relief=was&&!over&&total?'Ahh, the plate can breathe again. ':'';
    let text,short;
    if(over){
      if(total!==told||over!==was)turn++;
      short=JOKES[over][turn%JOKES[over].length];
      text=short+(missing.length?` There’s still room for ${list(missing)}, though.`:' You did get every group, so well done for that.');
    }else if(present.length===1&&total>1){
      short=LONELY[present[0]];text=`${short} There’s room for ${list(missing)} too.`;
    }else{
      text=relief+(!present.length?'Your plate is empty. Start with something you’d enjoy today.'
        :missing.length?`You have ${list(present)} on your plate. There’s room for ${list(missing)} too, if you like.`
        :'You have something from every group. That looks like a good meal to sit down to.');
      short=relief+(!present.length?'Your plate is empty.':missing.length?`Room for ${list(missing)}, if you like.`:'Something from every group.');
    }
    response.textContent=text;barText.textContent=short;
    root.toggleAttribute('data-over',!!over);
    /* The plate wobbles under the load each time something more lands on it */
    if(ready&&over&&total>told)for(const p of[plate,mini])move(p,[0,-4,3.5,-3,2,-1,0].map(r=>({transform:`rotate(${r}deg)`})),{duration:560,delay:200,easing:'ease-in-out'});
    told=total;
    const good=!missing.length&&!over;
    if(full!==good){full=good;celebrate(full)}
    plate.setAttribute('aria-label',present.length?`Your plate: ${list(present)}`:'Your plate');
    veg.checked=s.veg;
  }
  veg.addEventListener('change',()=>{
    s.veg=veg.checked;
    const off=s.veg?foods.filter(f=>f.nonveg&&s.foods.includes(f.name)).map(f=>f.name):[];
    s.foods=s.foods.filter(f=>!off.includes(f));
    const names=list(off).toLowerCase();
    vegNote.textContent=off.length?`${names[0].toUpperCase()+names.slice(1)} ${off.length>1||off[0]==='Eggs'?'are':'is'} off your plate.`:'';
    render();
  });
  clear.addEventListener('click',()=>{s.foods=[];vegNote.textContent='';say(live,'Plate cleared.');render()});
  if(s.veg)s.foods=s.foods.filter(n=>!foods.some(f=>f.nonveg&&f.name===n));
  render();ready=true;
  /* On phones the bar appears once the plate itself has scrolled away above, never over the filter */
  new IntersectionObserver(es=>{const e=es[es.length-1];bar.toggleAttribute('data-on',!e.isIntersecting&&e.boundingClientRect.top<0)},{rootMargin:'0px 0px 100000px 0px'}).observe(plate);   /* the deep margin means a fast flick past the plate still counts */
}

/* ---------- 5. First message ---------- */
const QUESTIONS=[
  {id:'q1',text:'What would you like to ask about?',options:[['gym','Gym training'],['yoga','Yoga'],['both','Gym and yoga together'],['food','Food and nutrition'],['unsure','I’m not sure yet']]},
  {id:'q2',text:'How much have you done before?',options:[['beginner','I’m a beginner'],['little','A little, on and off'],['returning','I’m coming back after a break'],['regular','I exercise regularly']]},
  {id:'q3',text:'What would you like most right now?',options:[['stronger','To get stronger'],['easier','To move more easily'],['calmer','To feel calmer'],['eating','To eat in a way that suits my day'],['routine','A routine that fits my week']]},
  {id:'q4',text:'Is anything making it hard to start?',options:[['time','Finding time'],['nervous','Feeling nervous'],['knowing','Not knowing what to do'],['health','An injury or health concern'],['nothing','Nothing right now']]}
];
const MESSAGE={
  opening:"Hi Jusvin, I’ve just been on your website.",
  q1:{gym:"I’d like to ask about gym training.",yoga:"I’d like to ask about yoga.",both:"I’d like to ask about doing gym training and yoga together.",food:"I’d like to ask about food and nutrition.",unsure:"I’m not sure yet if I should start with the gym, yoga or food."},
  q2:{beginner:"I’m a beginner.",little:"I’ve tried a little, on and off.",returning:"I’m coming back after a break.",regular:"I already exercise regularly."},
  q3:{stronger:"What I’d like most right now is to get stronger.",easier:"What I’d like most right now is to move more easily.",calmer:"What I’d like most right now is to feel calmer.",eating:"What I’d like most right now is to eat in a way that suits my day.",routine:"What I’d like most right now is a routine that fits my week."},
  q4:{time:"Finding time is the hard part for me.",nervous:"I’m a bit nervous about it, to be honest.",knowing:"I often get stuck because I don’t know what to do.",health:"I have an injury or health concern, so I’ll check with a doctor first.",nothing:""},
  closing:"What would you suggest as a first step?"
};
function setupMessage(){
  const root=$('[data-widget="message"]'),s=state.message,LAST=QUESTIONS.length;
  const qView=$('[data-flow-question]',root),readyView=$('[data-flow-ready]',root),live=$('[data-flow-live]',root);
  const title=$('[data-q-title]',root),progress=$('[data-q-progress]',root),qText=$('[data-q-text]',root),options=$('[data-q-options]',root);
  const draft=$('[data-draft]',root),box=$('[data-message]',root),status=$('[data-copy-status]',root),copy=$('[data-copy]',root);
  const back=$('[data-back]',root),skip=$('[data-skip]',root),restartQ=$('[data-restart]',qView);
  const main=$('.flow-main',root),ghost=$('[data-draft-ghost]',root);
  let copyTimer=0,written=null,turned=-1e3;

  const parts=()=>[MESSAGE.opening].concat(QUESTIONS.map((q,i)=>s.answers[i]?MESSAGE[q.id][s.answers[i]]:''));
  const sentences=closing=>parts().concat(closing?MESSAGE.closing:'').filter(Boolean).join(' ');
  /* The words are all there at once; only the sentence that changed is inked in, word by word */
  function write(){
    const next=parts(),fresh=[];
    draft.replaceChildren();
    next.forEach((text,i)=>{
      if(!text)return;
      if(i)draft.append(' ');
      if(!written||written[i]===text){draft.append(text);return}
      text.split(' ').forEach((w,k)=>{const b=document.createElement('span');b.textContent=w;if(k)draft.append(' ');draft.append(b);fresh.push(b)});
    });
    written=next;
    const gap=Math.min(38,420/fresh.length);
    fresh.forEach((b,i)=>move(b,[{opacity:0,color:'#C2185B'},{opacity:1,color:'#C2185B',offset:.2},{opacity:1,color:'#C2185B',offset:.55},{opacity:1,color:'#3A1033'}],{duration:760,delay:i*gap,fill:'backwards'}));
  }
  const drawOptions=(q,chosen)=>options.replaceChildren(...q.options.map(([id,label])=>{
    const b=document.createElement('button');
    b.type='button';b.className='chip';b.textContent=label;
    b.setAttribute('aria-pressed',String(chosen===id));
    b.addEventListener('click',()=>{s.answers[s.step]=id;go(s.step+1)});
    return b;
  }));
  /* Reserve the height of the tallest question and the longest draft, so nothing below ever jumps */
  let width=0;
  function reserve(){
    if(qView.hidden||!main.clientWidth||main.clientWidth===width)return;
    width=main.clientWidth;main.style.minHeight='';
    const hold=document.activeElement&&options.contains(document.activeElement)?Array.from(options.children).indexOf(document.activeElement):-1;
    let most=0;for(const q of QUESTIONS){qText.textContent=q.text;drawOptions(q);most=Math.max(most,main.offsetHeight)}
    main.style.minHeight=Math.ceil(most)+'px';
    qText.textContent=QUESTIONS[s.step].text;drawOptions(QUESTIONS[s.step],s.answers[s.step]);
    if(hold>=0)options.children[hold].focus({preventScroll:true});
  }
  ghost.textContent=[MESSAGE.opening].concat(QUESTIONS.map(q=>Object.values(MESSAGE[q.id]).reduce((a,b)=>b.length>a.length?b:a))).join(' ');
  const key=()=>s.answers.join('|');
  const keepsEdits=()=>s.edited&&s.key===key();

  /* The one place that draws this widget, always from state.message */
  function render(){
    const ready=s.step===LAST;
    root.dataset.view=ready?'ready':'question';
    qView.hidden=ready;readyView.hidden=!ready;
    const health=s.answers[3]==='health';
    if(ready){
      if(!s.key||s.key!==key()){s.text=sentences(true);s.edited=false;s.key=key()}
      if(box.value!==s.text)box.value=s.text;
      $('[data-health-ready]',root).hidden=!health;
      status.textContent='';
      return;
    }
    const q=QUESTIONS[s.step];
    root.dataset.question=String(s.step+1);
    progress.textContent=`Question ${s.step+1} of ${LAST}`;
    qText.textContent=q.text;
    drawOptions(q,s.answers[s.step]);
    $('[data-edit-warning]',root).hidden=!s.edited;
    $('[data-health-q]',root).hidden=!(s.step===3&&health);
    back.hidden=s.step===0;
    restartQ.hidden=s.step===0&&!s.answers.some(Boolean);
    if(keepsEdits()){draft.textContent=s.text;written=null}else write();
    reserve();
  }
  /* Change step, then put focus and view on the new heading */
  function go(step){
    turned=performance.now();
    s.step=step;render();
    const h=step===LAST?$('[data-ready-title]',root):title;
    h.focus({preventScroll:true});
    /* Scroll only if the draft or the last answer would be out of sight */
    const view=(step===LAST?readyView:qView).getBoundingClientRect(),low=step===LAST?h.getBoundingClientRect().bottom+160:options.getBoundingClientRect().bottom;
    if(view.top<0||low>innerHeight)scrollBy(0,view.top-(innerWidth<1000?4:16));
    if(step<LAST)for(const el of[title,options])move(el,[{opacity:.15},{opacity:1}],{duration:170,easing:'ease-out'});
    if(step===LAST)say(live,'Your message is ready. You can edit it in the text box.');
  }
  /* The second half of a double click must not land on whatever the next question put there */
  root.addEventListener('click',e=>{if(e.detail>1&&performance.now()-turned<350&&e.target.closest('button,a')){e.preventDefault();e.stopPropagation()}},true);
  back.addEventListener('click',()=>go(s.step-1));
  skip.addEventListener('click',()=>{s.answers[s.step]=null;go(s.step+1)});
  $$('[data-restart]',root).forEach(b=>b.addEventListener('click',()=>{Object.assign(s,{answers:[null,null,null,null],text:'',edited:false,key:''});go(0)}));
  $('[data-change]',root).addEventListener('click',()=>go(0));
  box.addEventListener('input',()=>{s.text=box.value;s.edited=true;status.textContent=''});

  /* "Ask about yoga" and friends arrive with question 1 answered */
  $$('[data-topic]').forEach(a=>a.addEventListener('click',e=>{
    e.preventDefault();
    s.answers[0]=a.dataset.topic;
    s.step=1;render();
    root.scrollIntoView();
    title.focus({preventScroll:true});
    const r=qView.getBoundingClientRect();
    if(r.top+title.offsetHeight+120>innerHeight||innerWidth<1000)scrollBy(0,r.top);
  }));

  const showStatus=()=>setTimeout(()=>status.scrollIntoView({block:'nearest'}),80);
  async function writeClipboard(text){
    try{await navigator.clipboard.writeText(text);return true}catch(e){}
    box.focus();box.select();
    try{return document.execCommand('copy')}catch(e){return false}
  }
  copy.addEventListener('click',async()=>{
    if(!box.value.trim()){say(status,'There’s nothing to copy yet. Write a few words first, or start again.');showStatus();return}
    const ok=await writeClipboard(box.value);
    if(!ok){box.focus();box.setSelectionRange(0,box.value.length);say(status,'The copy didn’t work, so your message is selected. Copy it from the box, then open the Instagram chat.');showStatus();return}
    if(document.activeElement===box)copy.focus();
    copy.textContent='Copied';clearTimeout(copyTimer);copyTimer=setTimeout(()=>{copy.textContent='Copy my message'},3000);
    say(status,'Message copied. Now open the Instagram chat and paste it in.');showStatus();
  });
  render();
  new ResizeObserver(reserve).observe(main);
}

/* ---------- Title and email from SITE ---------- */
function setupTitle(){$$('[data-nutrition-title]').forEach(e=>{e.textContent=SITE.nutritionTitle})}
function setupEmail(){
  if(!SITE.email)return;
  const row=$('[data-email-row]'),a=document.createElement('a');
  a.href='mailto:'+SITE.email;a.className='link';a.textContent=SITE.email;
  row.append('Or email ',a);row.hidden=false;
}

function setupGarland(){createGarland($('[data-garland]'),reduced)}

/* Put back choices kept across a preview reload, ignoring anything malformed */
function restore(saved){
  const m=saved&&saved.message,p=saved&&saved.plate,str=v=>typeof v==='string'?v:'';
  if(m&&Array.isArray(m.answers)){
    state.message.answers=QUESTIONS.map((q,i)=>q.options.some(o=>o[0]===m.answers[i])?m.answers[i]:null);
    state.message.step=Number.isInteger(m.step)?Math.min(QUESTIONS.length,Math.max(0,m.step)):0;
    state.message.text=str(m.text);state.message.edited=m.edited===true;state.message.key=str(m.key);
  }
  if(p&&Array.isArray(p.foods)){state.plate.foods=p.foods.filter(f=>typeof f==='string');state.plate.veg=p.veg===true}
}
function start(saved){
  restore(saved);
  for(const setup of[setupMenu,setupFigure,setupBreathing,setupDesk,setupPlate,setupMessage,setupGarland,setupTitle,setupEmail])setup();
}

window.claude?.hot?.snapshot(()=>state);
if(window.claude?.hot?.ready)window.claude.hot.ready(start);else start({});
})();
