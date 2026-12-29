'use strict';
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  for (const name of document.querySelectorAll('.alias')) {
    if (name.textContent !== 'Yuan Huo') continue;
    const given = document.createElement('span');
    given.className = 'given';
    given.textContent = 'Yuan';
    name.replaceChildren(given, ' Huo');

    const link = name.closest('a');
    const target = name.closest('.brand, #profile em') || name;
    const focusTarget = link || name;
    if (name.closest('#profile')) {
      name.tabIndex = 0;
      name.setAttribute('aria-description', 'Also known as Carson Huo');
    }
    let over = false, focused = false, touchTimer = 0;
    let desired = 'Yuan', fade, resize;

    function update() {
      const word = over || focused || touchTimer ? 'Carson' : 'Yuan';
      if (desired === word) return;
      desired = word;
      // Start a reversal where the previous transition actually stopped.
      const style = getComputedStyle(given);
      const from = style.width, opacity = style.opacity;
      if (fade) { fade.onfinish = null; fade.cancel(); }
      resize?.cancel();
      const previous = given.textContent;
      given.textContent = word;
      if (reduced.matches || document.body.classList.contains('paused') || !given.animate) return;

      const to = style.width;
      given.textContent = previous;
      const delay = word === 'Yuan' && previous !== word ? 70 : 0;
      const easing = 'cubic-bezier(.22,.8,.25,1)';
      resize = given.animate([{width: from}, {width: to}], {duration: 205, delay, easing, fill: 'backwards'});
      // Animate only the given name, leaving Huo as the same visible text node.
      if (word === previous) {
        fade = given.animate([{opacity}, {opacity: 1}], {duration: 95});
        return;
      }
      fade = given.animate([{opacity}, {opacity: 0}], {duration: 75, fill: 'forwards'});
      fade.onfinish = () => {
        fade.cancel();
        given.textContent = word;
        fade = given.animate([
          {opacity: 0, transform: 'translateY(.075em)'},
          {opacity: 1, transform: 'none'}
        ], {duration: 190, easing});
      };
    }
    target.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'touch') { over = true; update(); }
    });
    target.addEventListener('pointerleave', () => {
      if (over) { over = false; update(); }
    });
    focusTarget.addEventListener('focus', () => {
      focused = focusTarget.matches(':focus-visible');
      if (focused) update();
    });
    focusTarget.addEventListener('blur', () => {
      if (focused) { focused = false; update(); }
    });
    // A tap previews the alias without consuming the link or interfering with scrolling.
    target.addEventListener('pointerup', e => {
      if (e.pointerType !== 'touch' || !e.isPrimary) return;
      clearTimeout(touchTimer);
      touchTimer = setTimeout(() => { touchTimer = 0; update(); }, 1700);
      update();
    });
  }
})();
