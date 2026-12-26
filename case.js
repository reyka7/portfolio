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

/* Recommended projects and shared contact footer */
(() => {
  const main = document.querySelector('.case-main');
  if (!main) return;

  const projects = [
    {
      page: 'ang-chin-moh.html',
      name: 'Ang Chin Moh',
      location: 'Singapore',
      image: 'duoora/cards.webp'
    },
    {
      page: 'carousell.html',
      name: 'Carousell',
      location: 'Singapore',
      image: 'rereach/field-testing.webp'
    },
    {
      page: 'phonepe.html',
      name: 'PhonePe',
      location: 'India',
      image: 'phonepe/colleagues.webp'
    },
    {
      page: 'sustainability.html',
      name: 'Sustainable innovation design',
      location: 'Singapore',
      image: 'circular/sustainability-cover.jpg'
    }
  ];

  const currentPage = window.location.pathname.split('/').pop();
  const currentIndex = projects.findIndex(p => p.page === currentPage);

  if (currentIndex === -1) return;

  const nextProjects = [
    projects[(currentIndex + 1) % projects.length],
    projects[(currentIndex + 2) % projects.length]
  ];

  main.insertAdjacentHTML('beforeend', `
    <section class="related-projects">
      <h2>Explore more projects</h2>
      <div class="related-grid">
        ${nextProjects.map(p => `
          <a class="project" href="${p.page}" aria-label="View ${p.name}">
            <div class="work-cover">
              <img
                class="project-photo"
                src="../images/projects/${p.image}"
                alt="${p.name}"
                loading="lazy"
              >
              <span class="project-location">${p.location}</span>
              <span class="project-company">${p.name}</span>
            </div>
          </a>
        `).join('')}
      </div>
    </section>
  `);

  main.insertAdjacentHTML('afterend', `
    <footer class="contact-section" id="contact">
      <div class="contact-inner">
        <h2>Let's connect!</h2>
        <div class="contact-links">
          <a class="contact-icon-link linkedin-link"
             href="https://www.linkedin.com/in/rekha-mathew7/"
             aria-label="LinkedIn"
             title="LinkedIn"
             target="_blank"
             rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
              <rect x="2" y="2" width="20" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="1.3"/>
              <circle cx="7.4" cy="8" r="1.25"/>
              <rect x="6.15" y="10.2" width="2.5" height="7.65" rx=".35"/>
              <path d="M10.5 10.2h2.45v1.05c.55-.82 1.3-1.25 2.58-1.25 2.25 0 3.27 1.45 3.27 3.78v4.07h-2.5v-3.88c0-1.22-.43-1.87-1.42-1.87-1.16 0-1.9.8-1.9 2.1v3.65h-2.48Z"/>
            </svg>
            <span>LinkedIn</span>
          </a>

          <a class="contact-icon-link email-link"
             href="mailto:rekhamathew0707@gmail.com"
             aria-label="Email Rekha">
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="4.5" width="20" height="15" rx="2.5"/>
              <path d="m3 6 9 7 9-7"/>
            </svg>
            <span>rekhamathew0707@gmail.com</span>
          </a>
        </div>
      </div>
    </footer>
  `);
  const footerFitScript = document.createElement('script');
footerFitScript.src = '../footer-fit.js';
document.body.appendChild(footerFitScript);
})();
