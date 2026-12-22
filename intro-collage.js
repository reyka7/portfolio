/* Intro-only enhancements. Load after your existing app.js. */
(() => {
  'use strict';
  const portrait = document.querySelector('.portrait-collage');
  const pin = document.querySelector('.hero-pin');
  if (!portrait || !pin) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const active = () => motion.matches || pin.classList.contains('portrait-active')
    || !document.documentElement.classList.contains('js');
  let tapped = false;
  const reveal = (show) => {
    tapped = show;
    portrait.classList.toggle('is-revealed', show);
    portrait.setAttribute('aria-pressed', String(show));
  };
  portrait.addEventListener('click', (event) => {
    if (active() && (!finePointer.matches || event.detail === 0)) reveal(!tapped);
  });
  portrait.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (active()) reveal(!tapped);
    }
    if (event.key === 'Escape') {
      reveal(false);
      portrait.blur();
    }
  });
  portrait.addEventListener('pointermove', (event) => {
    if (motion.matches || event.pointerType === 'touch' || !active()) return;
    const rect = portrait.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    portrait.style.setProperty('--collage-x', ((event.clientX - rect.left) / rect.width - .5) * 12 + 'px');
    portrait.style.setProperty('--collage-y', ((event.clientY - rect.top) / rect.height - .5) * 12 + 'px');
  });
  portrait.addEventListener('pointerleave', () => {
    portrait.style.setProperty('--collage-x', '0px');
    portrait.style.setProperty('--collage-y', '0px');
    if (finePointer.matches) reveal(false);
  });
  new MutationObserver(() => {
    if (!active() && tapped) reveal(false);
  }).observe(pin, { attributes: true, attributeFilter: ['class'] });
})();
/* Wave once on page arrival */
(() => {
  const hand = document.querySelector('.hello-text .wave');

  if (hand && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    hand.animate([
      { transform: 'rotate(0deg)', offset: 0 },
      { transform: 'rotate(17deg)', offset: 0.44 },
      { transform: 'rotate(7deg)', offset: 0.7 },
      { transform: 'rotate(0deg)', offset: 1 }
    ], {
      duration: 580,
      delay: 350,
      easing: 'ease-in-out',
      iterations: 1
    });
  }
})();
