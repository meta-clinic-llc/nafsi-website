(() => {
  function initialize(widget, index) {
    if (widget.dataset.nafsiRecommendations) return;
    const viewport = widget.querySelector('.swiper');
    const slides = Array.from(widget.querySelectorAll('.swiper-slide:not(.swiper-slide-duplicate)'));
    if (!viewport || slides.length < 2) return;
    widget.dataset.nafsiRecommendations = 'ready';
    const ar = viewport.getAttribute('dir') === 'rtl';
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const labels = ar
      ? { region: 'مقالات مقترحة', previous: 'المقال السابق', next: 'المقال التالي', pause: 'إيقاف التنقّل التلقائي', play: 'تشغيل التنقّل التلقائي' }
      : { region: 'Recommended articles', previous: 'Previous article', next: 'Next article', pause: 'Pause automatic sliding', play: 'Start automatic sliding' };
    viewport.id ||= `nafsi-recommendations-${index}`;
    widget.setAttribute('role', 'region');
    widget.setAttribute('aria-roledescription', ar ? 'عارض شرائح' : 'carousel');
    widget.setAttribute('aria-label', labels.region);
    const controls = document.createElement('div');
    controls.className = 'nafsi-recommendation-controls';
    controls.setAttribute('dir', ar ? 'rtl' : 'ltr');
    function button(label, symbol) {
      const control = document.createElement('button');
      control.type = 'button';
      control.setAttribute('aria-label', label);
      control.setAttribute('aria-controls', viewport.id);
      control.textContent = symbol;
      return control;
    }
    const previous = button(labels.previous, ar ? '→' : '←');
    const next = button(labels.next, ar ? '←' : '→');
    const toggle = button(labels.pause, 'Ⅱ');
    const count = document.createElement('span');
    count.className = 'nafsi-recommendation-count';
    count.setAttribute('aria-live', 'off');
    controls.append(previous, count, next, toggle);
    widget.append(controls);
    let slider, paused = reducedMotion.matches;

    function currentIndex() {
      const step = slides[0].getBoundingClientRect().width + 32;
      return slider ? slider.realIndex : Math.round(Math.abs(viewport.scrollLeft) / step);
    }
    function render() {
      count.textContent = `${currentIndex() + 1} / ${slides.length}`;
      toggle.hidden = !slider?.autoplay;
      const running = Boolean(slider?.autoplay?.running);
      toggle.setAttribute('aria-label', running ? labels.pause : labels.play);
      toggle.textContent = running ? 'Ⅱ' : '▷';
    }
    function stop() {
      paused = true;
      slider?.autoplay?.stop();
      render();
    }
    function move(direction) {
      stop();
      if (slider) {
        if (direction > 0) slider.slideNext(reducedMotion.matches ? 0 : 500);
        else slider.slidePrev(reducedMotion.matches ? 0 : 500);
      } else {
        const width = slides[0].getBoundingClientRect().width;
        const visible = Math.max(1, Math.round((viewport.clientWidth + 32) / (width + 32)));
        const last = Math.max(0, slides.length - visible);
        const position = (currentIndex() + direction + last + 1) % (last + 1);
        viewport.scrollTo({ left: (ar ? -1 : 1) * position * (width + 32), behavior: reducedMotion.matches ? 'instant' : 'smooth' });
      }
      render();
    }
    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    toggle.addEventListener('click', () => {
      if (!slider?.autoplay) return;
      if (slider.autoplay.running) stop();
      else { paused = false; slider.autoplay.start(); render(); }
    });
    viewport.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      move((event.key === 'ArrowRight' ? 1 : -1) * (ar ? -1 : 1));
    });
    viewport.addEventListener('focusin', stop);
    previous.addEventListener('focus', stop);
    next.addEventListener('focus', stop);
    viewport.addEventListener('scroll', render, { passive: true });
    reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) stop(); });

    function connect() {
      if (!viewport.swiper || slider === viewport.swiper) return;
      slider = viewport.swiper;
      slider.on('slideChange', render);
      slider.on('autoplayStart', () => { if (paused) slider.autoplay.stop(); render(); });
      slider.on('autoplayStop', render);
      if (paused) slider.autoplay?.stop();
      render();
    }
    const observer = new MutationObserver(connect);
    observer.observe(viewport, { attributes: true, attributeFilter: ['class'] });
    connect();
    render();
  }
  function start() {
    document.querySelectorAll(':is(.elementor-1802, .elementor-2384) .elementor-widget-loop-carousel').forEach(initialize);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
