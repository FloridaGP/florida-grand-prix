(() => {
  const track = document.querySelector('.scroll-runner-track');
  const runner = track.querySelector('.scroll-runner');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const page = document.documentElement;
  let previousScroll = window.scrollY;
  let frame = 0;
  let stopTimer;

  function positionRunner() {
    frame = 0;
    const scroll = window.scrollY;
    if (reducedMotion.matches) {
      previousScroll = scroll;
      return;
    }

    const scrollRange = Math.max(1, page.scrollHeight - page.clientHeight);
    const progress = Math.max(0, Math.min(1, scroll / scrollRange));
    const travel = Math.max(0, track.clientWidth - runner.offsetWidth);
    runner.style.setProperty('--runner-x', `${progress * travel}px`);

    if (scroll !== previousScroll) {
      runner.style.setProperty('--runner-facing', scroll > previousScroll ? '-1' : '1');
      runner.classList.add('is-running');
      clearTimeout(stopTimer);
      stopTimer = setTimeout(() => runner.classList.remove('is-running'), 220);
    }

    previousScroll = scroll;
  }

  function queuePosition() {
    if (!frame) frame = requestAnimationFrame(positionRunner);
  }

  window.addEventListener('scroll', queuePosition, { passive: true });
  window.addEventListener('resize', queuePosition);
  window.addEventListener('pageshow', queuePosition);
  queuePosition();
})();
