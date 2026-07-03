/* Horizontal-scroll-on-vertical-scroll for each [data-hsection].
   Each section is made tall; as you scroll through it, the inner
   track translates on X so the cards sweep across the viewport.
   On small screens (<=820px) this is disabled in favour of native swipe. */

(function () {
  const MOBILE = () => window.matchMedia('(max-width: 820px)').matches;
  const sections = Array.from(document.querySelectorAll('[data-hsection]'));

  const state = sections.map((section) => ({
    section,
    sticky: section.querySelector('.h-sticky'),
    track: section.querySelector('.h-track'),
    extra: 0,
  }));

  function measure() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    state.forEach((s) => {
      if (MOBILE()) {
        s.section.style.height = '';
        s.track.style.transform = '';
        s.extra = 0;
        return;
      }
      // total horizontal distance the track must travel
      const extra = Math.max(0, s.track.scrollWidth - vw);
      s.extra = extra;
      // section height = one viewport (the pinned view) + travel distance
      s.section.style.height = vh + extra + 'px';
    });
    update();
  }

  function update() {
    if (MOBILE()) return;
    const scrollY = window.scrollY || window.pageYOffset;

    state.forEach((s) => {
      if (s.extra <= 0) {
        s.track.style.transform = 'translate3d(0,0,0)';
        return;
      }
      const start = s.section.offsetTop;
      const progress = (scrollY - start) / s.extra;
      const clamped = Math.min(1, Math.max(0, progress));
      const x = -clamped * s.extra;
      s.track.style.transform = 'translate3d(' + x + 'px,0,0)';
    });
  }

  // rAF-throttled scroll
  let ticking = false;
  function onScroll() {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        update();
        ticking = false;
      });
      ticking = true;
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);

  // fonts can change track width once loaded
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measure);
  }

  measure();
})();


/* ---------------------------------------------------------------
   Flip cards: click a project to flip it and reveal copy + actions.
   - Section "Productos propios" (#products): two buttons → Web / GitHub
   - Every other section: one button → Ver más
   Back copy is lorem ipsum placeholder for now.
----------------------------------------------------------------*/
(function () {
  const LOREM =
    'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do ' +
    'eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ' +
    'ad minim veniam, quis nostrud exercitation ullamco laboris.';

  const cards = document.querySelectorAll('.card, .brand-card');

  cards.forEach((card) => {
    const inProducts = !!card.closest('#products');
    const nameEl = card.querySelector('.card__name, h3');
    const name = nameEl ? nameEl.innerHTML : '';

    // wrap the existing (front) content
    const inner = document.createElement('div');
    inner.className = 'flip-inner';

    const front = document.createElement('div');
    front.className = 'flip-face flip-front';
    while (card.firstChild) front.appendChild(card.firstChild);

    const hint = document.createElement('span');
    hint.className = 'flip-hint';
    hint.textContent = 'click ↺';
    front.appendChild(hint);

    // per-card content + links come from data-* attributes
    const desc = card.dataset.desc || LOREM;
    const web = card.dataset.web;
    const gh = card.dataset.github;
    const soon = card.dataset.soon !== undefined;
    const LINK = 'target="_blank" rel="noopener noreferrer"';

    let buttons;
    let btnsClass = 'card__btns';
    if (soon) {
      // no link yet → non-clickable "Próximamente"
      buttons = '<span class="btn btn--soon">Próximamente</span>';
      btnsClass += ' card__btns--single';
    } else if (inProducts && web && gh && web !== gh) {
      // own product with both links → Web (primary) + GitHub (secondary)
      buttons =
        '<a class="btn btn--primary" href="' + web + '" ' + LINK + '>Web <span>↗</span></a>' +
        '<a class="btn btn--ghost" href="' + gh + '" ' + LINK + '>GitHub</a>';
    } else {
      // single link (or same web/github) → one "Ver más" button
      const url = web || gh;
      buttons = url
        ? '<a class="btn" href="' + url + '" ' + LINK + '>Ver más <span>↗</span></a>'
        : '<span class="btn btn--soon">Ver más</span>';   // placeholder, no link yet
      btnsClass += ' card__btns--single';
    }

    const back = document.createElement('div');
    back.className = 'flip-face flip-back';
    back.innerHTML =
      '<span class="flip-back-title">' + name + '</span>' +
      '<p class="flip-copy">' + desc + '</p>' +
      '<div class="' + btnsClass + '">' + buttons + '</div>';

    inner.appendChild(front);
    inner.appendChild(back);
    card.appendChild(inner);

    // flip on click; any previously-flipped card returns to its front
    card.addEventListener('click', (e) => {
      if (e.target.closest('.btn')) return;
      cards.forEach((c) => { if (c !== card) c.classList.remove('is-flipped'); });
      card.classList.toggle('is-flipped');
    });

    // buttons: never flip the card; real links open in a new tab, the rest do nothing
    back.querySelectorAll('.btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!btn.getAttribute('href')) e.preventDefault();
      });
    });
  });
})();


/* ---------------------------------------------------------------
   Splash screen (pulsing sticker) + scroll-reveal.
   Content is hidden (.pre-reveal) up front, then revealed with an
   IntersectionObserver as each block scrolls into view. Reveal only
   starts once the splash begins to fade, so the hero animates in.
----------------------------------------------------------------*/
(function () {
  const splash = document.getElementById('splash');
  document.body.classList.add('no-scroll');

  // 1) mark what should animate in
  const markReveal = (el, delay) => {
    if (!el) return;
    el.classList.add('js-reveal', 'pre-reveal');
    if (delay) el.style.transitionDelay = delay + 's';
  };
  // hero cascade
  ['.hero__topline', '.hero__headline', '.hero__intro', '.hero__photo']
    .forEach((s, i) => markReveal(document.querySelector(s), i * 0.08));
  // section intros
  document.querySelectorAll('.h-intro').forEach((el) => markReveal(el, 0));
  // teaching
  markReveal(document.querySelector('.teach__head'), 0);
  document.querySelectorAll('.teach__list li').forEach((el, i) => markReveal(el, i * 0.08));
  document.querySelectorAll('.teach__stat').forEach((el, i) => markReveal(el, i * 0.1));
  // contact + footer
  ['.contact__photo', '.contact__body', '.foot']
    .forEach((s, i) => markReveal(document.querySelector(s), i * 0.06));
  // cards & brand cards → fade only (translate would fight hover/flip)
  document.querySelectorAll('.card, .brand-card').forEach((el) => el.classList.add('pre-reveal'));

  // 2) observer reveals each element once
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.remove('pre-reveal');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

  const startReveal = () =>
    document.querySelectorAll('.pre-reveal').forEach((el) => io.observe(el));

  // 3) hide splash → unlock scroll → start revealing
  let done = false;
  const hideSplash = () => {
    if (done) return;
    done = true;
    document.body.classList.remove('no-scroll');
    startReveal();
    if (splash) {
      splash.classList.add('hide');
      setTimeout(() => splash.remove(), 700);
    }
  };

  const MIN_MS = 1300;                 // keep the splash up at least this long
  const t0 = performance.now();
  const scheduleHide = () =>
    setTimeout(hideSplash, Math.max(0, MIN_MS - (performance.now() - t0)));

  if (document.readyState === 'complete') scheduleHide();
  else window.addEventListener('load', scheduleHide);
  setTimeout(hideSplash, 4000);        // hard fallback so it never gets stuck
})();
