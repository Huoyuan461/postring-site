'use strict';
(() => {
  const art = document.querySelector('.carson');
  if (!art) return;
  const link = art.parentElement;

  // Only the contact link waits until it scrolls into view.
  if (link.matches('.profile-link') && 'IntersectionObserver' in window &&
      matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        art.classList.replace('waiting', 'arrived');
        observer.disconnect();
      }
    }, {threshold: .25});
    art.classList.add('waiting');
    observer.observe(link);
  }

  // Touch browsers may defer :active until release. Leave scrolling and navigation native.
  link.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.pointerType !== 'mouse') link.classList.add('pressing');
  });
  const release = () => link.classList.remove('pressing');
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) {
    link.addEventListener(type, release);
  }
})();
