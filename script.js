/* Ultra Max 7 Pro - shared UI effects, no external dependencies. */
(() => {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const menu = $('#primaryNav');
  const menuBtn = $('#menuBtn');
  if (menu && menuBtn) {
    const setMenu = open => {
      menu.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
      document.body.classList.toggle('nav-open', open);
    };
    menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
    menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menu.classList.contains('open')) {setMenu(false);menuBtn.focus();}
    });
    document.addEventListener('pointerdown', e => {
      if (menu.classList.contains('open') && !menu.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false);
    });
    window.addEventListener('resize', () => {if (window.innerWidth >= 768) setMenu(false);});
  }

  const hero = $('.hero');
  if (hero) {
    const slides = $$('.hero-bg'); let index = 0; let timer = null;
    const label = $('#slideStatus');
    const slideTo = n => {
      index = (n + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('active', i === index));
      if (label) label.textContent = `${index + 1} / ${slides.length}`;
    };
    const stop = () => { if (timer) clearInterval(timer); timer = null; };
    const start = () => { stop(); if (!reduced && !document.hidden) timer = setInterval(() => slideTo(index + 1), 7200); };
    $('#prevSlide')?.addEventListener('click', () => { slideTo(index - 1); start(); });
    $('#nextSlide')?.addEventListener('click', () => { slideTo(index + 1); start(); });
    hero.addEventListener('mouseenter', stop);
    hero.addEventListener('mouseleave', start);
    hero.addEventListener('focusin', stop);
    hero.addEventListener('focusout', e => { if (!hero.contains(e.relatedTarget)) start(); });
    document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
    start();
  }

  /* Motion system v7.2: triggers every H1/H2 independently of the parent reveal.
     Do not wait for .section-head to reveal; previously headings inside it never typed. */
  const typeHeading = element => {
    if (reduced || element.dataset.typed === '1') return;
    const text = (element.dataset.text || element.textContent || '').trim();
    if (!text) return;
    element.dataset.typed = '1';
    const initialHeight = Math.ceil(element.getBoundingClientRect().height);
    if (initialHeight > 0) element.style.minHeight = `${initialHeight}px`;
    element.setAttribute('aria-label', text);
    element.textContent = '';
    element.classList.add('is-typing');
    let i = 0;
    const delay = Math.max(45, Math.min(115, Number(element.dataset.typingSpeed) || 73));
    const step = () => {
      if (!element.isConnected) return;
      if (i < text.length) {
        // Array.from supports emoji and other characters outside basic Latin.
        element.textContent += characters[i++];
        window.setTimeout(step, delay);
      } else {
        element.classList.remove('is-typing');
        element.classList.add('typewriter-complete');
      }
    };
    const characters = Array.from(text);
    step();
  };

  // Allow reuse on every page and on content dynamically added by premium.js.
  const observed = new WeakSet();
  const headingObserved = new WeakSet();
  const revealObserver = ('IntersectionObserver' in window && !reduced) ? new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('visible');
      // Support legacy nested reveal-title headings as well as new independent observers.
      entry.target.querySelectorAll?.('.reveal-title.typewriter').forEach(el => {
        if (!headingObserved.has(el)) typeHeading(el);
      });
      revealObserver.unobserve(entry.target);
    });
  }, {threshold: .07, rootMargin: '0px 0px -15px 0px'}) : null;
  const headingObserver = ('IntersectionObserver' in window && !reduced) ? new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      typeHeading(entry.target);
      headingObserver.unobserve(entry.target);
    });
  }, {threshold: .08, rootMargin: '0px 0px 10px 0px'}) : null;

  const refreshMotion = (root = document) => {
    // H1/H2 animation is universal: editors do not need to remember a class.
    root.querySelectorAll('main section h1, main section h2').forEach(h => {
      if (h.closest('[hidden],dialog') || headingObserved.has(h)) return;
      if (!h.querySelector('a,button,input,svg,img')) {
        h.classList.add('typewriter');
        headingObserved.add(h);
        if (headingObserver) headingObserver.observe(h);
      }
    });
    // Give supporting copy staggered scroll reveals (not typewriter).
    root.querySelectorAll('main section p').forEach((p,i) => {
      if (p.closest('[hidden],dialog,.flip-card,.chat-panel') || p.classList.contains('word-reveal')) return;
      if (!p.classList.contains('reveal') && !p.closest('.reveal')) {
        p.classList.add('reveal', i%2 ? 'slide-right' : 'slide-up', 'support-copy');
        p.style.setProperty('--delay', `${(i%3)*80}ms`);
      }
    });
    root.querySelectorAll('.reveal').forEach(item => {
      if (observed.has(item)) return;
      observed.add(item);
      if (revealObserver) { item.classList.add('ready'); revealObserver.observe(item); }
      else item.classList.add('visible');
    });
  };
  window.ULTRAMAX_MOTION_REFRESH = refreshMotion;
  refreshMotion();
  const description = $('.word-reveal');
  if (description && !reduced && description.dataset.wordAnimated !== '1') {
    description.dataset.wordAnimated = '1';
    const words = (description.dataset.words || description.textContent).trim().split(/\s+/);
    description.textContent = '';
    words.forEach((word, i) => {
      const span = document.createElement('span');
      span.textContent = word + '\u00a0';
      span.style.animationDelay = `${.55 + i * .085}s`;
      description.append(span);
    });
  }
  // When users prefer reduced motion, content is never hidden or retyped.
  if (reduced) $$('.reveal').forEach(item => item.classList.add('visible'));

  $$('.flip-card').forEach(card => {
    card.addEventListener('click', () => {
      const already = card.classList.contains('flipped');
      $$('.flip-card').forEach(c => { c.classList.remove('flipped'); c.setAttribute('aria-pressed', 'false'); });
      if (!already) { card.classList.add('flipped'); card.setAttribute('aria-pressed', 'true'); }
    });
  });

  const year = $('#year'); if (year) year.textContent = String(new Date().getFullYear());
  const dialog = $('#installDialog');
  // pwa.js is the sole owner of install controls (avoids duplicate showModal calls).
  // PWA registration and installation are handled by pwa.js.
})();
