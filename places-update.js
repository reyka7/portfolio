/* Rekha — independent flip/tilt behaviour. Does not touch app.js or the hero. */
(() => {
  'use strict';
  const init = () => {
    const cards = document.querySelectorAll('#places .rk-place-card');
    if (!cards.length) return;
    const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const clamp = (n) => Math.min(1, Math.max(0, n));

    cards.forEach(card => {
      const front = card.querySelector('.rk-place-front');
      const back = card.querySelector('.rk-place-back');
      const country = card.querySelector('.rk-place-name').textContent.trim();
      const description = card.querySelector('.rk-place-description').textContent.trim();
      let hoverActive = false;
      let tapOrKeyFlipped = false;
      let pointerType = '';

      function showBack(show) {
        card.classList.toggle('is-flipped', show);
        card.setAttribute('aria-pressed', String(show));
        front.setAttribute('aria-hidden', String(show));
        back.setAttribute('aria-hidden', String(!show));
        card.setAttribute('aria-label', show
          ? country + ' — ' + description + ' — show photo'
          : country + ' — show my story');
      }

      function isHoverPointer(event) {
        return fineHover.matches && (event.pointerType === 'mouse' || event.pointerType === 'pen');
      }

      function tilt(event) {
        if (!isHoverPointer(event) || reduced.matches) return;
        const bounds = card.getBoundingClientRect();
        const x = clamp((event.clientX - bounds.left) / bounds.width);
        const y = clamp((event.clientY - bounds.top) / bounds.height);
        card.style.setProperty('--rk-rx', ((y - 0.5) * 13).toFixed(2) + 'deg');
        card.style.setProperty('--rk-ry', ((0.5 - x) * 15).toFixed(2) + 'deg');
        card.style.setProperty('--rk-lift', '5px');
        card.classList.add('is-tilting');
      }

      function resetTilt() {
        ['--rk-rx', '--rk-ry', '--rk-lift'].forEach(key => card.style.removeProperty(key));
        card.classList.remove('is-tilting');
      }

      card.addEventListener('pointerenter', event => {
        if (!isHoverPointer(event)) return;
        hoverActive = true;
        tapOrKeyFlipped = false;
        showBack(true);
        tilt(event);
      });

      card.addEventListener('pointermove', event => {
        if (!isHoverPointer(event)) return;
        if (!hoverActive) {
          hoverActive = true;
          tapOrKeyFlipped = false;
          showBack(true);
        }
        tilt(event);
      });

      function leave(event) {
        if (!hoverActive || event.pointerType === 'touch') return;
        hoverActive = false;
        tapOrKeyFlipped = false;
        resetTilt();
        showBack(false);
      }

      card.addEventListener('pointerleave', leave);
      card.addEventListener('pointercancel', leave);
      card.addEventListener('pointerdown', event => { pointerType = event.pointerType; });

      card.addEventListener('click', event => {
        const keyboard = event.detail === 0;
        const touch = pointerType === 'touch';
        // A true mouse hover already controls the flip; keyboard and touch can toggle.
        if (!keyboard && !touch && fineHover.matches) return;
        hoverActive = false;
        resetTilt();
        tapOrKeyFlipped = !card.classList.contains('is-flipped');
        showBack(tapOrKeyFlipped);
      });

      card.addEventListener('blur', () => {
        if (hoverActive || pointerType === 'touch') return;
        if (fineHover.matches) {
          tapOrKeyFlipped = false;
          showBack(false);
        }
      });

      const reset = () => {
        hoverActive = false;
        tapOrKeyFlipped = false;
        pointerType = '';
        resetTilt();
        showBack(false);
      };
      if (fineHover.addEventListener) fineHover.addEventListener('change', reset);
      else if (fineHover.addListener) fineHover.addListener(reset);
      showBack(false);
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
