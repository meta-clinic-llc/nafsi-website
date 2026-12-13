// Progressive enhancement for the English article share control. This is
// deliberately scoped to the English article template, so navigating to an
// Arabic or news page does not attach a second handler to its share control.
(() => {
  if (window.__nafsiArticleShareInstalled) return;
  window.__nafsiArticleShareInstalled = true;
  const states = new WeakMap();

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest('[data-elementor-id="1802"] #share-button');
    if (!button) return;
    event.preventDefault();
    const label = button.querySelector('.elementor-button-text');
    if (!label || !navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') return;
    Promise.resolve().then(() => navigator.clipboard.writeText(window.location.href)).then(() => {
      let state = states.get(label);
      if (!state) {
        state = { original: label.textContent, timer: null };
        states.set(label, state);
      }
      clearTimeout(state.timer);
      label.textContent = 'Copied!';
      state.timer = setTimeout(() => {
        label.textContent = state.original;
        states.delete(label);
      }, 2000);
    }).catch(() => {
      // Keep the original label when clipboard access is unavailable.
    });
  });
})();
