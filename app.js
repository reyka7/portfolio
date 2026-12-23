'use strict';
const $=(sel,el=document)=>el.querySelector(sel),$$=(sel,el=document)=>[...el.querySelectorAll(sel)];
const clamp=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,v)=>{let t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const hero=$('.hero'),pin=$('.hero-pin'),coinStage=$('.coin-stage'),coins=$$('.coin'),nav=$('.nav');
function createLetters(line){
  const content=line.textContent;line.replaceChildren(...Array.from(content,char=>{
    const span=document.createElement('span');span.textContent=char;span.className='letter';span.setAttribute('aria-hidden','true');return span
  }));
  return [...line.children]
}
const thisLetters=createLetters($('#this-is')),myLetters=createLetters($('#my-word')),portfolioLetters=createLetters($('#portfolio-word'));
function showLetters(letters,start,end,p){
  for(const [i,letter] of letters.entries()){
    let at=start+(end-start)*.80*i/Math.max(1,letters.length-1);
    let prog=smooth(at,at+(end-start)*.20,p);
    if(letter._shown!==prog){letter._shown=prog;letter.style.opacity=String(prog);letter.style.transform='translateY('+((1-prog)*27)+'px)'}
  }
}
// Welcome-only: the existing design note becomes an inline holographic word.
const welcomeTitle=$('.portfolio-title'),welcomeInsertion=$('.portfolio-insertion'),welcomeDesign=$('.design-word');
const welcomeSparks=Array.from({length:15},(_,i)=>{
  const el=document.createElement('span');
  el.className='welcome-spark';
  el.textContent=i%4===0?'✧':i%3===0?'·':'✦';
  el.style.color=['#fff','#ffe7ad','#b9cfff','#e4c2ff','#9df6d8'][i%5];
  el.setAttribute('aria-hidden','true');
  welcomeInsertion.append(el);
  return {el,angle:i*2.39996,delay:(i%4)*.0028,scale:.6+(i%3)*.22,index:i};
});
coins.forEach(coin=>{
  const body=$('.coin-body',coin);
  for(const dir of ['left','right']){
    const wing=document.createElement('span');
    wing.className='welcome-coin-wing '+dir;
    wing.innerHTML='<span class="welcome-feathers">'+ '<i class="welcome-feather"></i>'.repeat(4)+'</span>';
    coin.insertBefore(wing,body);
  }
  for(let z=-6;z<=6;z++){
    const disk=document.createElement('div');disk.className='coin-layer';disk.style.transform='translateZ('+z+'px)';body.append(disk)
  }
  for(const back of [false,true]){
    const face=document.createElement('div');face.className='coin-face';face.style.transform=back?'translateZ(-7px) rotateY(180deg)':'translateZ(7px)';
    const sign=document.createElement('span');sign.className='coin-symbol';sign.textContent='$';face.append(sign);body.append(face)
  }
});
function bounce(t){let n=7.5625,d=2.75;if(t<1/d)return n*t*t;if(t<2/d)return n*(t-=1.5/d)*t+.75;if(t<2.5/d)return n*(t-=2.25/d)*t+.9375;return n*(t-=2.625/d)*t+.984375}
// Scatter is picked once per visit, so reversing the scroll retraces the same
// paths instead of respawning the coins. Two settle below, one above.
const coinConfig=[
  {start:.642,end:.765,fraction:.19,level:'below',rx:25,ry:-26,rz:-14,spin:520,fly:.891,flyEnd:.974,direction:-1},
  {start:.676,end:.814,fraction:.69,level:'below',rx:35,ry:27,rz:12,spin:-640,fly:.904,flyEnd:.990,direction:-1},
  {start:.659,end:.79,fraction:.84,level:'above',rx:22,ry:-29,rz:-19,spin:580,fly:.898,flyEnd:.981,direction:1}
].map(q=>({...q,fraction:q.fraction+(Math.random()-.5)*.055,rz:q.rz+(Math.random()-.5)*9}));
let geometry=null,lastHeroProgress=-1,portfolioOffset=0;
let portraitCelebrated=false,portraitCanBurst=false;
const portraitFigure=document.querySelector('.portrait'),sparkLayer=document.querySelector('.portrait-sparks');
const sparkColours=['#fff','#ffd97c','#b5d0ff','#e4c2ff','#9df6d8','#ffb4d1'];
let lastBurst=0;
function portraitBurst(count=54){
  if(reduced||!portraitCanBurst||!portraitFigure||!sparkLayer||Date.now()-lastBurst<200)return;
  const rect=portraitFigure.getBoundingClientRect(),layer=sparkLayer.getBoundingClientRect();
  if(rect.height<15||rect.width<15)return;
  lastBurst=Date.now();
  const x=rect.left-layer.left+rect.width/2,y=rect.top-layer.top+rect.height/2;
  for(let i=0;i<count;i++){
    const particle=document.createElement('span'),angle=Math.random()*Math.PI*2,range=.12+Math.random()*.54;
    particle.className='portrait-spark';particle.textContent=['✦','✧','⋆','•'][i%4];
    particle.style.left=x+'px';particle.style.top=y+'px';
    particle.style.setProperty('--spark-x',Math.cos(angle)*range*layer.width+'px');
    particle.style.setProperty('--spark-y',Math.sin(angle)*range*layer.height+'px');
    particle.style.setProperty('--spark-size',8+Math.random()*20+'px');
    particle.style.setProperty('--spark-time',1.15+Math.random()*.65+'s');
    particle.style.setProperty('--spark-rotation',(Math.random()-.5)*420+'deg');
    particle.style.setProperty('--spark-color',sparkColours[i%sparkColours.length]);
    sparkLayer.append(particle);particle.addEventListener('animationend',()=>particle.remove(),{once:true});
    setTimeout(()=>particle.remove(),2200);
  }
}
portraitFigure?.addEventListener('pointerenter',()=>portraitBurst());
portraitFigure?.addEventListener('focus',()=>portraitBurst());
portraitFigure?.addEventListener('click',()=>portraitBurst());
portraitFigure?.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();portraitBurst();}});

function measureHero(){
  // Restore the unexpanded layout before measuring; this avoids resize drift.
  welcomeTitle.style.removeProperty('--welcome-title-size');
  welcomeInsertion.style.removeProperty('--welcome-gap');
  welcomeDesign.style.removeProperty('--welcome-reveal');
  const stage=coinStage.getBoundingClientRect(),title=welcomeTitle.getBoundingClientRect(),kicker=$('.portfolio-kicker').getBoundingClientRect();
  const my=$('#my-word').getBoundingClientRect(),word=$('#portfolio-word').getBoundingClientRect();
  const base=parseFloat(getComputedStyle(welcomeTitle).fontSize);
  const gap=welcomeInsertion.getBoundingClientRect().width;
  const designWidth=welcomeDesign.offsetWidth;
  const finalWidth=my.width+word.width+designWidth+base*.40;
  const fit=Math.min(1,(stage.width*.92-3)/Math.max(1,finalWidth));
  geometry={w:stage.width,h:stage.height,left:my.left-stage.left,width:word.right-my.left,top:title.top-stage.top-portfolioOffset,kickerBottom:kicker.bottom-stage.top-portfolioOffset,bottom:title.bottom-stage.top-portfolioOffset,sizes:coins.map(c=>c.offsetWidth),base,gap,designWidth,fit};
}
function updateHero(scrollProgress){
  // All opening beats depend solely on scroll position. Pausing the scroll
  // freezes the scene, and scrolling back reverses the sequence.
  const p=clamp(scrollProgress);
  const {w,h,left,width,top,kickerBottom,bottom,sizes}=geometry;
  const greeting=1;
  const name=smooth(.09,.16,p);
  const portrait=smooth(.205,.285,p);
  const introExit=smooth(.355,.435,p),portfolioIn=smooth(.425,.47,p),portfolioOut=smooth(.962,1,p);
  // The burst belongs only to the visible portrait scene, never the title scene.
  portraitCanBurst=portrait>.8 && p<.355;
  pin.classList.toggle('portrait-active',portraitCanBurst);
  if(portraitFigure)portraitFigure.tabIndex=portraitCanBurst?0:-1;
  if(!portraitCanBurst)sparkLayer?.replaceChildren();
  if(portraitCanBurst && portrait>.92 && !portraitCelebrated){portraitCelebrated=true;requestAnimationFrame(()=>portraitBurst(36));}
  if(portrait<.1)portraitCelebrated=false;
  pin.style.setProperty('--greeting-opacity',String(greeting));
  pin.style.setProperty('--greeting-y',((1-greeting)*22)+'px');
  // Move the original words apart and reveal "design" in the opening.
  const open=smooth(.825,.875,p),reveal=smooth(.844,.886,p);
  const scale=mix(1,geometry.fit,open);
  welcomeTitle.style.setProperty('--welcome-title-size',geometry.base*scale+'px');
  welcomeInsertion.style.setProperty('--welcome-gap',mix(geometry.gap,(geometry.designWidth+geometry.base*.40)*scale,open)+'px');
  welcomeDesign.style.setProperty('--welcome-reveal',String(reveal));
  welcomeTitle.setAttribute('aria-label',reveal>.6?'my design portfolio':'my portfolio');
  // Deterministic sparkles: the scroll controls every frame, even in reverse.
  welcomeSparks.forEach(({el,angle,delay,scale:s,index})=>{
    const f=clamp((p-.842-delay)/.050),show=f>0&&f<1;
    el.style.opacity=show?String(Math.sin(Math.PI*f)**.8):'0';
    el.style.fontSize=Math.max(8,geometry.base*.17*s)+'px';
    el.style.left=(17+66*(index%5)/4)+'%';
    el.style.transform='translate(-50%,-50%) translate('+Math.cos(angle)*geometry.base*.68*f+'px,'+Math.sin(angle)*geometry.base*.68*f+'px) scale('+(Math.sin(Math.PI*f)*.7+.3)+') rotate('+(f*65)+'deg)';
  });
  pin.style.setProperty('--intro-opacity',String(1-introExit));
  pin.style.setProperty('--intro-y',(-introExit*60)+'px');
  pin.style.setProperty('--name-layout',String(name));
  pin.style.setProperty('--name-opacity',String(name));
  pin.style.setProperty('--name-y',((1-name)*18)+'px');
  pin.style.setProperty('--portrait-layout',String(portrait));
  pin.style.setProperty('--portrait-opacity',String(portrait));
  pin.style.setProperty('--portrait-y',((1-portrait)*12-introExit*20)+'px');
  pin.style.setProperty('--portfolio-opacity',String(portfolioIn*(1-portfolioOut)));
  portfolioOffset=-portfolioOut*55;
  pin.style.setProperty('--portfolio-y',portfolioOffset+'px');
  showLetters(thisLetters,.43,.52,p);
  showLetters(myLetters,.52,.555,p);
  showLetters(portfolioLetters,.55,.635,p);
  pin.style.setProperty('--hero-progress',(scrollProgress*100)+'%');
  coinStage.style.visibility=p<.635||p>=1?'hidden':'visible';
  if(p<.635||p>=1)return;
  coins.forEach((coin,i)=>{
    const q=coinConfig[i],size=sizes[i],t=clamp((p-q.start)/(q.end-q.start)),settle=bounce(t);
    const flight=clamp((p-q.fly)/(q.flyEnd-q.fly));
    const lift=flight*flight,wing=smooth(q.fly-.014,q.fly+.008,p);
    const flutter=Math.sin(Math.max(0,flight)*Math.PI*19);
    let x=clamp(left+width*q.fraction-size/2+Math.sin(t*Math.PI)*(i===1?-1:1)*Math.min(w*.04,38),3,w-size-3);
    const targetY=q.level==='above'?(top+kickerBottom-size)/2:Math.min(h-size-14,bottom+(i===0?size*.14:size*.28));
    let y=mix(-size*1.2,targetY,settle)+portfolioOffset;
    if(flight>0){
      // A/B exit LEFT, C exits RIGHT, with a curved upward flutter.
      const edge=q.direction<0?-size*2:w+size*2;
      x=mix(x,edge,.35*flight+.65*lift);
      y-=(targetY+size*.95)*lift+Math.sin(flight*Math.PI)*size*.65+flutter*size*.09*smooth(0,.2,flight)*(1-flight);
    }
    const spin=(1-t)*q.spin,straight=smooth(q.fly-.008,q.fly+.032,p);
    coin.style.opacity=String(smooth(q.start,q.start+.018,p)*(1-smooth(.83,1,flight)));
    coin.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) rotateZ('+(q.rz+Math.sin(t*Math.PI)*20+flight*q.direction*12).toFixed(1)+'deg) scale('+mix(1,.63,flight)+')';
    $('.coin-body',coin).style.transform='rotateX('+mix(q.rx+spin*.45,12,straight).toFixed(1)+'deg) rotateY('+mix(q.ry+spin,0,straight).toFixed(1)+'deg)';
    $$('.welcome-coin-wing',coin).forEach((el,j)=>{
      el.style.opacity=String(wing);
      el.style.transform='scale('+wing+') rotate('+((j===0?1:-1)*(flutter*24-7))+'deg)';
    });
  })
}
const navLinks=$$('.nav nav a');
let pending=false;
function update(){
  pending=false;
  const rect=hero.getBoundingClientRect(),progress=clamp(-rect.top/Math.max(1,rect.height-pin.clientHeight));
  const navThreshold=nav.clientHeight+10;
  const light=$('#work').getBoundingClientRect().top<navThreshold&&$('#art').getBoundingClientRect().top>=navThreshold;
  let section='home';for(const el of [hero,$('#bio'),$('#work'),$('#art'),$('#contact')])if(el.getBoundingClientRect().top<=nav.clientHeight+innerHeight*.17)section=el.id;
  // Measure layout before visual writes; outside the opening only navigation
  // needs updating, not the 3-D layers or the lettering.
  if(!reduced){
    if(!geometry)measureHero();
    if(progress!==lastHeroProgress){lastHeroProgress=progress;updateHero(progress)}
  }
  nav.classList.toggle('light',light);
  navLinks.forEach(a=>a.classList.toggle('active',a.hash==='#'+section))
}
function queue(){if(!pending){pending=true;requestAnimationFrame(update)}}
function invalidate(){geometry=null;lastHeroProgress=-1;queue()}
window.addEventListener('scroll',queue,{passive:true});
window.addEventListener('resize',invalidate,{passive:true});
window.addEventListener('pageshow',invalidate);
if(document.fonts?.ready)document.fonts.ready.then(invalidate);
update();

// A short inertial easing for desktop vertical wheel input. Touch, keyboard,
// scrollbars, zoom gestures, horizontal galleries and reduced-motion retain
// their native behavior. The hero remains tied to the actual scroll position.
if(!reduced&&matchMedia('(hover: hover) and (pointer: fine)').matches){
  let wheelFrame=0,wheelTarget=window.scrollY,wheelPosition=window.scrollY,lastTime=0;
  const maxScroll=()=>Math.max(0,document.documentElement.scrollHeight-innerHeight);
  const stopWheel=()=>{if(wheelFrame)cancelAnimationFrame(wheelFrame);wheelFrame=0;lastTime=0;wheelTarget=wheelPosition=window.scrollY};
  function tick(time){
    const dt=lastTime?Math.min(48,time-lastTime):16.7;
    lastTime=time;
    const difference=wheelTarget-wheelPosition;
    if(Math.abs(difference)<1){window.scrollTo({top:wheelTarget,behavior:'instant'});wheelFrame=0;lastTime=0;return}
    wheelPosition+=difference*(1-Math.exp(-dt/62));
    window.scrollTo({top:wheelPosition,behavior:'instant'});
    wheelFrame=requestAnimationFrame(tick);
  }
  window.addEventListener('wheel',e=>{
    if(e.defaultPrevented||!e.cancelable||e.ctrlKey||e.metaKey||e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.deltaY)return;
    for(const el of e.composedPath()){
      if(el===document||el===window||el===document.body||el===document.documentElement)break;
      if(el instanceof HTMLElement&&el.scrollHeight>el.clientHeight+3&&/auto|scroll/.test(getComputedStyle(el).overflowY))return;
    }
    e.preventDefault();
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
    const base=wheelFrame?wheelTarget:window.scrollY;
    wheelTarget=clamp(base+delta,0,maxScroll());
    if(!wheelFrame){lastTime=0;wheelPosition=window.scrollY;wheelFrame=requestAnimationFrame(tick)}
  },{passive:false});
  window.addEventListener('pointerdown',stopWheel,{passive:true,capture:true});
  window.addEventListener('touchstart',stopWheel,{passive:true,capture:true});
  window.addEventListener('keydown',stopWheel,{capture:true});
  window.addEventListener('resize',stopWheel,{passive:true});
}
if(reduced){for(const letter of [...thisLetters,...myLetters,...portfolioLetters]){letter.style.opacity='1';letter.style.transform='none'}}
// The market-inspired career line animates once, on arrival, without scroll scrubbing.
const careerChart=$('.career-chart');
if(careerChart&&!reduced&&'IntersectionObserver' in window){
  careerChart.classList.add('has-drawing');
  const careerObserver=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.40)){
      careerChart.classList.add('is-drawing');
      careerObserver.disconnect();
    }
  },{threshold:.40});
  careerObserver.observe(careerChart);
};

// Reveal the bio once, at a natural reading pace, after it enters the viewport.
// Word spans retain their final position in the layout from the beginning.
const bioCopy=$('.bio-copy');
if(bioCopy&&!reduced&&'IntersectionObserver' in window){
  const walker=document.createTreeWalker(bioCopy,NodeFilter.SHOW_TEXT);
  const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  let wordIndex=0;
  for(const node of nodes){
    const fragment=document.createDocumentFragment();
    for(const token of node.textContent.match(/\s+|\S+/g)||[]){
      if(/^\s+$/.test(token)){fragment.append(document.createTextNode(token));continue}
      const word=document.createElement('span');word.className='bio-word';word.textContent=token;
      word.style.setProperty('--word-delay',(wordIndex++*66)+'ms');fragment.append(word);
    }
    node.replaceWith(fragment);
  }
  bioCopy.classList.add('has-word-reveal');
  const readingObserver=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.45)){
      bioCopy.classList.add('is-reading');
      readingObserver.disconnect();
    }
  },{threshold:.45});
  readingObserver.observe(bioCopy);
}
// Use the non-moving outer card for pointer geometry, so tilt stays stable.
if(!reduced&&matchMedia('(hover: hover) and (pointer: fine)').matches){
  for(const card of $$('.culture-card')){
    const surface=$('.culture-card-inner',card);
    function tilt(event){
      const b=card.getBoundingClientRect();
      const x=clamp((event.clientX-b.left)/b.width),y=clamp((event.clientY-b.top)/b.height);
      surface.style.setProperty('--rx',((y-.5)*14).toFixed(2)+'deg');
      surface.style.setProperty('--ry',((.5-x)*16).toFixed(2)+'deg');
      surface.style.setProperty('--lift','6px');
      surface.style.setProperty('--shine-x',(x*100).toFixed(1)+'%');
      surface.style.setProperty('--shine-y',(y*100).toFixed(1)+'%');
      surface.style.setProperty('--shine','.68');
      card.classList.add('is-tilting');
    }
    function reset(){
      for(const key of ['--rx','--ry','--lift','--shine','--shine-x','--shine-y'])surface.style.removeProperty(key);
      card.classList.remove('is-tilting');
    }
    card.addEventListener('pointerenter',tilt);
    card.addEventListener('pointermove',tilt);
    card.addEventListener('pointerleave',reset);
    card.addEventListener('pointercancel',reset);
  }
}
// A one-time punchline reveal. The glint finishes at opacity zero and never loops.
// Smooth investment reveal, once on scroll

const investmentMessage =
  document.querySelector('#greatest-investment .investment-message');

if (
  investmentMessage &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  'IntersectionObserver' in window
) {
  investmentMessage.classList.add('has-investment-reveal');

  const investmentObserver = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      investmentMessage.classList.add('investment-reading');
      investmentObserver.disconnect();
    }
  }, { threshold: 0.45 });

  investmentObserver.observe(investmentMessage);
}
const revealObserver=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');revealObserver.unobserve(e.target)}}),{threshold:.08});
$$('.reveal').forEach(e=>revealObserver.observe(e));
// Exactly three practice filters. PhonePe belongs to both service and UX.
const holdingFilters=$$('.holding-filter'),holdings=$$('.project'),holdingCount=$('.holdings-count'),workGrid=$('#work-grid');
function selectHolding(kind){
  let count=0;
  holdingFilters.forEach(b=>{const current=b.dataset.filter===kind;b.classList.toggle('active',current);b.setAttribute('aria-pressed',String(current))});
  holdings.forEach(card=>{const show=card.dataset.kind.split(' ').includes(kind);card.hidden=!show;if(show){count++;const target=new URL(card.href,location.href);target.searchParams.set('from',kind);card.href=target.href}});
  workGrid.classList.toggle('is-single',count===1);
  holdingCount.textContent=count+' project'+(count===1?'':'s');
}
holdingFilters.forEach(filter=>filter.addEventListener('click',()=>selectHolding(filter.dataset.filter)));
const requestedFilter=new URLSearchParams(location.search).get('design');
selectHolding(['service','ux','sustainability'].includes(requestedFilter)?requestedFilter:'service');
// The spotlight follows the pointer over the photo; keyboard users get the same gentle brightening.
if(!reduced&&matchMedia('(hover: hover) and (pointer: fine)').matches){
  holdings.forEach(card=>{
    const cover=$('.work-cover',card);
    card.addEventListener('pointermove',e=>{
      const b=cover.getBoundingClientRect();
      cover.style.setProperty('--light-x',(clamp((e.clientX-b.left)/b.width)*100).toFixed(1)+'%');
      cover.style.setProperty('--light-y',(clamp((e.clientY-b.top)/b.height)*100).toFixed(1)+'%');
    });
    card.addEventListener('pointerleave',()=>{cover.style.removeProperty('--light-x');cover.style.removeProperty('--light-y')});
  });
}

// A very slow, seamless photo strip; it can always be paused, and stays still
// for visitors who prefer reduced motion.
const photoMarquee=$('.photo-marquee'),photoMotion=$('.photo-motion');
if(photoMarquee&&photoMotion&&!reduced){
  photoMotion.hidden=false;
  photoMarquee.classList.add('is-moving');
  let paused=false;
  photoMotion.addEventListener('click',()=>{
    paused=!paused;
    photoMarquee.classList.toggle('is-paused',paused);
    photoMotion.setAttribute('aria-pressed',String(paused));
    photoMotion.setAttribute('aria-label',paused?'Resume photo movement':'Pause photo movement');
    photoMotion.classList.toggle('is-paused',paused);
  });
  if('IntersectionObserver' in window){
    const photoObserver=new IntersectionObserver(entries=>{
      photoMarquee.classList.toggle('is-offscreen',!entries[0].isIntersecting);
    },{threshold:.03});
    photoObserver.observe(photoMarquee);
  }
}
