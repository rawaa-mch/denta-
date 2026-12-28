'use strict';

// Animation carrousel infini pour la section Spécialités
(function () {
  function initMarquee() {
    const track = document.getElementById('marquee-track');
    const originalGroup = document.getElementById('marquee-original');
    if (!track || !originalGroup) return;

    let clone = null;
    let timer = null;
    let position = 0;
    let paused = false;
    const speed = 1;

    function start() {
      stop();
      clone = originalGroup.cloneNode(true);
      clone.removeAttribute('id');
      track.appendChild(clone);
      window.DentaI18n.applyTranslations(clone);
      position = 0;

      timer = setInterval(() => {
        if (paused) return;
        position -= speed;
        if (Math.abs(position) >= originalGroup.offsetWidth && originalGroup.offsetWidth > 0) {
          position = 0;
        }
        track.style.transform = `translateX(${position}px)`;
      }, 16);
    }

    function stop() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      if (clone) {
        clone.remove();
        clone = null;
      }
    }

    track.addEventListener('mouseover', (event) => {
      if (event.target instanceof Element && event.target.closest('.specialty-card')) {
        paused = true;
      }
    });

    track.addEventListener('mouseout', (event) => {
      if (!(event.relatedTarget instanceof Element) || !event.relatedTarget.closest('.specialty-card')) {
        paused = false;
      }
    });

    window.DentaI18n.onLangChange(() => {
      start();
    });

    start();
  }

  document.addEventListener('DOMContentLoaded', initMarquee);
})();
