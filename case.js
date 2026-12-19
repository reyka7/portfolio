'use strict';
// Returning from a case study restores the category the visitor browsed.
const category=new URLSearchParams(window.location.search).get('from');
const defaultCategory=document.body.dataset.defaultFilter||'service';
const selected=['service','ux','sustainability'].includes(category)?category:defaultCategory;
document.querySelectorAll('[data-back-to-work]').forEach(link=>{
  link.href='../index.html?design='+encodeURIComponent(selected)+'#work';
});

// Pending Behance URLs are intentionally inactive until the portfolio owner supplies them.
document.querySelectorAll('[data-behance-url]').forEach(link=>{
  const url=link.dataset.behanceUrl;
  if(!url) return;
  try{
    const parsed=new URL(url);
    if(parsed.protocol==='https:'&&(parsed.hostname==='behance.net'||parsed.hostname.endsWith('.behance.net'))){
      link.href=parsed.href;link.target='_blank';link.rel='noopener noreferrer';
      link.removeAttribute('aria-disabled');link.removeAttribute('title');
    }
  }catch{}
});

const rrScene=document.querySelector('.rr-scene');
if(rrScene){
  const stages=[...rrScene.querySelectorAll('.rr-stage')];
  const sticky=rrScene.querySelector('.rr-sticky');
  const motion=matchMedia('(width:0px)');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const clamp=n=>Math.min(1,Math.max(0,n));
  let raf=0,observer;
  function setStage(stage,value){
    const smooth=value*value*(3-2*value);
    stage.style.setProperty('--rr-opacity',String(smooth));
    stage.style.setProperty('--rr-offset',((1-smooth)*24)+'px');
  }
  function render(){
    raf=0;
    if(!motion.matches) return;
    const rect=rrScene.getBoundingClientRect();
    const distance=Math.max(1,rrScene.offsetHeight-sticky.offsetHeight);
    const progress=(76-rect.top)/distance;
    const starts=[-.18,.12,.36,.60];
    stages.forEach((stage,i)=>setStage(stage,clamp((progress-starts[i])/.18)));
  }
  function schedule(){if(!raf) raf=requestAnimationFrame(render);}
  function configure(){
    observer?.disconnect();
    rrScene.classList.toggle('is-animated',motion.matches);
    if(motion.matches){render();return;}
    stages.forEach(stage=>setStage(stage,1));
    if(reduced.matches||!('IntersectionObserver' in window))return;
    observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(entry.isIntersecting){setStage(entry.target,1);observer.unobserve(entry.target);}
      }
    },{threshold:.12});
    stages.forEach(stage=>{
      if(stage.getBoundingClientRect().top>window.innerHeight){setStage(stage,0);observer.observe(stage);}
    });
  }
  configure();
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  motion.addEventListener('change',configure);
  reduced.addEventListener('change',configure);
}

// PhonePe: accessible hover/tap captions and an illustrative before/after comparison.
document.querySelectorAll('.pp-photo').forEach(button=>{
  button.addEventListener('click',()=>{
    button.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')!=='true'));
  });
  button.addEventListener('keydown',event=>{
    if(event.key==='Escape')button.setAttribute('aria-expanded','false');
  });
});
const ppCompare=document.querySelector('[data-pp-compare]');
if(ppCompare){
  const controls=ppCompare.querySelector('.pp-switch');
  const buttons=[...controls.querySelectorAll('[data-pp-view]')];
  const panels=[...ppCompare.querySelectorAll('[data-pp-panel]')];
  const select=(view,animate=true)=>{
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ppView===view)));
    panels.forEach(panel=>{
      const active=panel.dataset.ppPanel===view;
      panel.hidden=!active;
      panel.classList.remove('is-entering');
      if(active&&animate){void panel.offsetWidth;panel.classList.add('is-entering');}
    });
  };
  controls.hidden=false;
  select('before',false);
  buttons.forEach(b=>b.addEventListener('click',()=>select(b.dataset.ppView)));
}
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
  const entries=document.querySelectorAll('[data-pp-reveal]');
  if(entries.length){
    const observer=new IntersectionObserver(items=>{
      items.forEach(item=>{if(item.isIntersecting){item.target.classList.remove('is-waiting');observer.unobserve(item.target);}});
    },{threshold:.12});
    entries.forEach(entry=>{if(entry.getBoundingClientRect().top>innerHeight){entry.classList.add('is-waiting');observer.observe(entry);}});
  }
}

// Circular materials — reveal the proposed pathway as it enters view.
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
  const pathway=document.querySelector('[data-circular-reveal]');
  if(pathway&&pathway.getBoundingClientRect().top>innerHeight){
    pathway.classList.add('is-waiting');
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){
        pathway.classList.remove('is-waiting');
        observer.disconnect();
      }
    },{threshold:.12});
    observer.observe(pathway);
  }
}

const approval=document.querySelector('.pp-approved');
if(approval && 'IntersectionObserver' in window){
 const sparkObserver=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting){approval.classList.add('approval-visible');sparkObserver.disconnect()}}},{threshold:.4});
 sparkObserver.observe(approval);
}

// Reveal the aligned ReReach illustrations together, without shifting their positions.
const rrLinear=document.querySelector('.rr-linear');
if(rrLinear && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion:reduce)').matches){
  const rrObserver=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)){
      rrLinear.classList.add('is-revealing');
      rrObserver.disconnect();
    }
  },{threshold:.15});
  rrObserver.observe(rrLinear);
}
