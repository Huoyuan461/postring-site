'use strict';
(() => {
  const $ = s => document.querySelector(s);
  const root = $('#showcase'), gallery = $('.gallery'), buddy = $('.buddy');
  const slots = [...gallery.querySelectorAll('.slot')];
  const films = slots.map(slot => slot.querySelector('.film'));
  const clips = slots.map(slot => slot.querySelector('video'));
  const dots = [...root.querySelectorAll('[data-pick]')];
  const play = $('#currentPlay'), site = $('#currentSite'), motion = $('#motion');
  const dialog = $('#cinema'), screen = $('#screen'), product = $('#movieLink'), store = $('#movieStore');
  const reelPath = new URL('../reels/', document.currentScript.src);
  const en = document.documentElement.lang === 'en';
  const labels = en
    ? {website:'Official site', webapp:'Open web app', tool:'Open web tool'}
    : {website:'产品官网', webapp:'打开网页版', tool:'打开网页工具'};
  const short = en ? {website:'Website', webapp:'Web app', tool:'Open tool'}
                   : {website:'产品官网', webapp:'网页版', tool:'网页工具'};
  const compact = matchMedia('(max-width: 760px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const params = new URLSearchParams(location.search);
  const initial = slots.findIndex(el => el.dataset.movie === params.get('film'));
  const wrap = n => (n + slots.length) % slots.length;
  const radius = Math.floor(slots.length / 2);
  const offset = (i, middle) => wrap(i - middle + radius) - radius;

  // A hover changes the subject immediately after dwell. The fan stays put under the cursor.
  let active = initial < 0 ? slots.findIndex(s => s.dataset.pos === '0') : initial;
  let middle = active, frozen = reduced.matches || params.get('motion') === 'off';
  let visible = true, overControls = false, focusInside = false, watching = false;
  let advance, loadClip, dwell, candidate, frame, press, ignoreClick = false;
  let restoreFocus, tiltSlot;
  const blocked = () => frozen || watching || document.hidden || !visible || $('#preview').open;

  function setInfo() {
    const data = slots[active].dataset;
    root.dataset.film = data.movie;
    slots.forEach((slot, i) => {
      slot.toggleAttribute('data-selected', i === active);
      films[i].tabIndex = i === active ? 0 : -1;
      dots[i].setAttribute('aria-pressed', String(i === active));
    });
    const label = (en ? 'Play ' : '播放 ') + data.title;
    play.querySelector('span').textContent = compact.matches && en ? data.title : label;
    play.setAttribute('aria-label', label);
    site.href = data.site;
    site.querySelector('span').textContent = (compact.matches ? short : labels)[data.linkType];
    site.setAttribute('aria-label', labels[data.linkType] + ' · ' + data.title);
    dialog.style.setProperty('--accent', getComputedStyle(root).getPropertyValue('--accent'));
  }

  function positionCards() {
    middle = active;
    slots.forEach((slot, i) => {
      const next = offset(i, middle);
      // Only the outermost cards wrap. They must never travel across the foreground.
      if (Math.abs(Number(slot.dataset.pos) - next) > radius) {
        slot.classList.add('wraparound');
        requestAnimationFrame(() => requestAnimationFrame(() => slot.classList.remove('wraparound')));
      }
      slot.dataset.pos = next;
    });
  }

  function stopClip(i) {
    films[i].classList.remove('is-playing');
    clips[i].pause();
  }
  clips.forEach((clip, i) => {
    clip.addEventListener('playing', () => {
      if (i === active && !blocked() && !press?.dragging && !clip.paused) films[i].classList.add('is-playing');
      else stopClip(i);
    });
    clip.addEventListener('error', () => stopClip(i));
  });
  function refresh(delay = 150) {
    clearTimeout(advance);
    clearTimeout(loadClip);
    const idle = blocked() || press?.dragging;
    clips.forEach((_, i) => { if (idle || i !== active) stopClip(i); });
    if (idle || press) return;
    const clip = clips[active];
    if (clip.paused) {
      loadClip = setTimeout(() => {
        if (blocked() || press || clips[active] !== clip) return;
        if (!clip.hasAttribute('src')) clip.src = clip.dataset.src;
        clip.muted = true;
        clip.play().catch(() => { if (clip.paused) clip.closest('.film').classList.remove('is-playing'); });
      }, delay);
    }
    if (!overControls && !focusInside) {
      advance = setTimeout(() => choose(active + 1, {auto:true}), 9400);
    }
  }
  function forgetHover() {
    clearTimeout(dwell);
    candidate = null;
  }
  function clearTilt() {
    if (!tiltSlot) return;
    tiltSlot.style.removeProperty('--rx');
    tiltSlot.style.removeProperty('--ry');
    tiltSlot = null;
  }
  function choose(i, {hover = false, auto = false, delay = 170} = {}) {
    forgetHover();
    clearTilt();
    active = wrap(i);
    play.querySelector('span').setAttribute('aria-live', auto || hover ? 'off' : 'polite');
    setInfo();
    if (!hover) positionCards();
    refresh(delay);
  }

  function resetPointer() {
    cancelAnimationFrame(frame);
    frame = 0;
    clearTilt();
    for (const key of ['--x','--y','--look-x','--look-y']) root.style.removeProperty(key);
  }
  function pauseMotion(value) {
    frozen = value;
    if (frozen) {
      root.classList.add('entered');
      resetPointer();
      buddy.getAnimations().forEach(a => a.cancel());
    }
    document.body.classList.toggle('paused', frozen);
    motion.setAttribute('aria-pressed', String(frozen));
    motion.querySelector('span').textContent = frozen ? (en ? 'Resume motion' : '继续动效') : (en ? 'Pause motion' : '暂停动效');
    refresh();
  }
  motion.onclick = () => pauseMotion(!frozen);
  reduced.addEventListener('change', e => pauseMotion(e.matches));
  compact.addEventListener('change', () => {setInfo(); positionCards();});
  window.setTimeout(() => root.classList.add('entered'), 1650);

  function watch(i) {
    if (!watching) restoreFocus = document.activeElement;
    watching = true;
    choose(i);
    resetPointer();
    const data = slots[active].dataset;
    $('#filmTitle').textContent = data.title;
    product.href = data.site;
    product.querySelector('span').textContent = labels[data.linkType];
    store.hidden = !data.store;
    if (data.store) store.href = data.store;
    else store.removeAttribute('href');
    if (!dialog.open) dialog.showModal();
    screen.src = new URL(data.movie + '.mp4', reelPath).href;
    screen.muted = true;
    screen.play().catch(() => {}); // Native controls remain available if autoplay is blocked.
  }
  $('#closeFilm').onclick = () => dialog.close();
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    screen.pause();
    screen.removeAttribute('src');
    screen.load();
    // After a modal film change the old card may be off-screen.
    if (films.includes(restoreFocus)) films[active].focus({preventScroll:true});
    else if (!root.contains(document.activeElement)) play.focus({preventScroll:true});
    watching = false;
    focusInside = root.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
    overControls = !!root.querySelector(':is(.gallery,.rail,.reelBase):hover') && matchMedia('(hover:hover)').matches;
    visibility();
  });
  $('#prevFilm').onclick = () => watch(active - 1);
  $('#nextFilm').onclick = () => watch(active + 1);
  play.onclick = () => watch(active);
  dots.forEach((dot,i) => {dot.onclick = () => choose(i);});
  for (const arrow of root.querySelectorAll('[data-turn]')) arrow.onclick = () => choose(active + Number(arrow.dataset.turn));

  root.addEventListener('focusin', e => {
    if (watching) return;
    focusInside = e.target.matches(':focus-visible');
    if (focusInside) forgetHover();
    const i = films.indexOf(e.target);
    if (focusInside && i !== -1 && i !== active) choose(i);
    else refresh();
  });
  root.addEventListener('focusout', e => {
    if (!watching && !root.contains(e.relatedTarget)) {focusInside = false; refresh();}
  });
  root.addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || !['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
    if (!e.target.closest('.gallery,.rail,.ticks')) return;
    e.preventDefault();
    choose(({ArrowLeft:active - 1, ArrowRight:active + 1, Home:0, End:slots.length - 1})[e.key]);
    if (films.includes(e.target)) films[active].focus({preventScroll:true});
    if (dots.includes(e.target)) dots[active].focus({preventScroll:true});
  });

  // Use real pointer movement for intent. Moving cards cannot trigger another selection.
  for (const el of root.querySelectorAll('.gallery,.rail,.reelBase')) {
    el.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse' || watching) return;
      overControls = true;
      clearTimeout(advance);
    });
    el.addEventListener('pointerleave', e => {
      if (e.pointerType !== 'mouse') return;
      forgetHover();
      clearTilt();
      if (press || watching) return;
      overControls = false;
      if (middle !== active) positionCards();
      refresh();
    });
  }
  gallery.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || press || watching || e.buttons) return;
    if (focusInside && films.includes(document.activeElement)) return;
    const slot = e.target.closest('.slot');
    const i = slots.indexOf(slot);
    if (i < 0 || i === active) {forgetHover(); return;}
    // A diagonal trip from either edge to the action row can cross two other films.
    // Give the card dwell time only once the pointer settles or changes direction.
    const actions = play.parentElement.getBoundingClientRect();
    const towardActions = e.movementY > 0 && (e.clientX < actions.left ? e.movementX > 0 :
      e.clientX > actions.right ? e.movementX < 0 : true);
    const passingThrough = Math.abs(e.movementX) + Math.abs(e.movementY) > 6;
    if (candidate === i && !towardActions && !passingThrough) return;
    forgetHover();
    candidate = i;
    dwell = setTimeout(() => {
      candidate = null;
      if (!press && !watching && slot.matches(':hover')) choose(i, {hover:true, delay:50});
    }, towardActions ? 190 : 125);
  });
  root.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || blocked() || press || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (blocked() || press) return;
      const box = root.getBoundingClientRect(), face = buddy.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width - .5, y = (e.clientY - box.top) / box.height - .5;
      root.style.setProperty('--x', x * 30 + 'px');
      root.style.setProperty('--y', y * 18 + 'px');
      const dx = e.clientX - face.left - face.width / 2, dy = e.clientY - face.top - face.height / 2;
      const r = Math.hypot(dx,dy) || 1;
      root.style.setProperty('--look-x', (dx/r*5-2) + 'px');
      root.style.setProperty('--look-y', (dy/r*6-1.4) + 'px');
      const slot = e.target.closest('.slot');
      if (tiltSlot !== slot) clearTilt();
      if (slot && slot === slots[active]) {
        tiltSlot = slot;
        const rect = slot.getBoundingClientRect();
        slot.style.setProperty('--ry', ((e.clientX - rect.left) / rect.width - .5) * 10 + 'deg');
        slot.style.setProperty('--rx', (.5 - (e.clientY - rect.top) / rect.height) * 10 + 'deg');
      }
    });
  });
  root.addEventListener('pointerleave', resetPointer);
  buddy.addEventListener('pointerdown', () => {
    if (!blocked()) buddy.animate([{transform:'rotate(-5deg)'},{transform:'rotate(365deg) scale(1.22)'},{transform:'rotate(355deg)'}],{duration:650,easing:'cubic-bezier(.22,.68,.27,1)'});
  });

  // Cross the gesture threshold once per release. A vertical pan remains native scrolling.
  films.forEach((film, i) => film.addEventListener('click', e => {
    if (ignoreClick && e.detail) return;
    if (e.pointerType === 'touch' && i !== middle) choose(i);
    else watch(i);
  }));
  gallery.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary || press || watching) return;
    ignoreClick = false;
    forgetHover();
    clearTilt();
    press = {x:e.clientX, y:e.clientY, id:e.pointerId, origin:active,
             distance:slots[middle].offsetWidth * (compact.matches ? .756 : .812)};
    clearTimeout(advance);
  });
  function follow(e) {
    if (!press || e.pointerId !== press.id) return;
    const dx = e.clientX - press.x, dy = e.clientY - press.y;
    if (!press.dragging) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
      ignoreClick = true;
      if (Math.abs(dx) <= Math.abs(dy)) {press = null; refresh(); return;}
      press.dragging = true;
      gallery.setPointerCapture(e.pointerId);
      gallery.classList.add('drag');
      refresh();
    }
    const delta = Math.min(1, Math.max(-1, dx / press.distance));
    const closest = wrap(middle - Math.round(delta));
    if (closest !== active) {active = closest; setInfo();}
    if (frozen) return;
    slots.forEach((slot, i) => {
      const p = offset(i,middle) + delta;
      slot.style.setProperty('--p', p);
      slot.style.setProperty('--d', Math.abs(p));
      slot.style.opacity = Math.min(1, radius + 1 - Math.abs(p));
    });
  }
  function release(e) {
    if (!press || (e.pointerId != null && e.pointerId !== press.id)) return;
    const {x,origin,dragging} = press;
    press = null;
    overControls = e.pointerType === 'mouse' && gallery.matches(':hover');
    if (!dragging) {refresh(); return;}
    const dx = e.clientX - x;
    const commit = e.type === 'pointerup' && Math.abs(dx) >= (compact.matches ? 28 : 44);
    gallery.classList.remove('drag');
    slots.forEach(slot => {
      slot.style.removeProperty('--p');
      slot.style.removeProperty('--d');
      slot.style.removeProperty('opacity');
    });
    choose(commit ? middle - Math.sign(dx) : origin, {hover:!commit && overControls});
  }
  gallery.addEventListener('pointermove', follow);
  gallery.addEventListener('lostpointercapture', e => {if (e.target === gallery) release(e);});
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('blur', release);

  // Carry the film across language changes without changing section navigation.
  $('.lang').addEventListener('click', e => {
    const lang = e.currentTarget, url = new URL(lang.href);
    if (location.protocol === 'file:' && url.pathname.endsWith('/')) url.pathname += 'index.html';
    if (!url.hash && slots[active].dataset.movie !== 'pix') url.searchParams.set('film', slots[active].dataset.movie);
    else url.searchParams.delete('film');
    if (frozen && !reduced.matches) url.searchParams.set('motion','off');
    else url.searchParams.delete('motion');
    lang.href = url.href;
  });
  function visibility() {
    root.classList.toggle('sleeping', document.hidden || !visible || watching || $('#preview').open);
    if (!visible || document.hidden) {forgetHover(); resetPointer(); overControls = false;}
    refresh(400);
  }
  document.addEventListener('visibilitychange', visibility);
  const modalObserver = new MutationObserver(visibility);
  for (const modal of [dialog,$('#preview')]) modalObserver.observe(modal,{attributes:true,attributeFilter:['open']});
  new IntersectionObserver(([entry]) => {
    const wasVisible = visible;
    visible = entry.isIntersecting && entry.intersectionRatio >= .08;
    if (visible !== wasVisible) visibility();
  }, {threshold:[0,.08]}).observe(root);
  pauseMotion(frozen);
  choose(active, {auto:true, delay:1850});
})();
