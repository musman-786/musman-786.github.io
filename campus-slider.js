/* Responsive campus carousel; automatic slides with manual controls. */
(() => {
  const carousel = document.querySelector('.wp-campus-slider');
  if (!carousel) return;
  const slides = [...carousel.querySelectorAll('.wp-campus-slide')];
  const dots = [...carousel.querySelectorAll('.wp-slide-dot')];
  const pause = carousel.querySelector('.wp-slide-play');
  const prev = carousel.querySelector('.wp-slide-prev');
  const next = carousel.querySelector('.wp-slide-next');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0, timer = null, paused = reduced.matches, hovering = false, focused = false, visible = true;
  const DELAY = 4500;
  function show(n) {
    index = ((n % slides.length) + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle('is-active', i === index);
      slide.setAttribute('aria-hidden', String(i !== index));
    });
    dots.forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === index)));
  }
  function stop() {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  }
  function schedule() {
    stop();
    if (paused || hovering || focused || !visible || document.hidden) return;
    timer = setTimeout(() => { show(index + 1); schedule(); }, DELAY);
  }
  function manual(n) { show(n); schedule(); }
  function updatePause() {
    pause.textContent = paused ? '▶' : 'Ⅱ';
    pause.setAttribute('aria-pressed', String(paused));
    pause.setAttribute('aria-label', paused ? 'Play campus slideshow' : 'Pause campus slideshow');
  }
  prev.addEventListener('click', () => manual(index - 1));
  next.addEventListener('click', () => manual(index + 1));
  dots.forEach((dot, i) => dot.addEventListener('click', () => manual(i)));
  pause.addEventListener('click', () => { paused = !paused; updatePause(); schedule(); });
  carousel.addEventListener('mouseenter', () => { hovering = true; stop(); });
  carousel.addEventListener('mouseleave', () => { hovering = false; schedule(); });
  carousel.addEventListener('focusin', () => { focused = true; stop(); });
  carousel.addEventListener('focusout', event => { if (!carousel.contains(event.relatedTarget)) { focused = false; schedule(); } });
  carousel.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault(); manual(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener?.('change', event => { if (event.matches) { paused = true; updatePause(); schedule(); } });
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting; schedule();
  }).observe(carousel);
  show(0); updatePause(); schedule();
})();
