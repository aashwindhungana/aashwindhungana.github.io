/* =========================================================
   Aashwin Dhungana — Portfolio
   Motion layer: Lenis smooth scroll, GSAP scroll reveals,
   loader intro, custom cursor, pointer trail.
   ========================================================= */
(() => {
  window.__siteReady = true;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = Boolean(window.gsap && window.ScrollTrigger);

  /* ---------------- date / clock ---------------- */
  document.getElementById('year').textContent = String(new Date().getFullYear());
  const timeEl = $('#ktmTime');
  const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kathmandu' });
  const tickTime = () => { timeEl.textContent = `${fmt.format(new Date())} NPT`; };
  tickTime();
  setInterval(tickTime, 15000);

  /* ---------------- text splitting ---------------- */
  const splitInto = (el) => {
    [...el.childNodes].forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        [...node.textContent.replace(/\s+/g, ' ').trim()].forEach((ch) => {
          const s = document.createElement('span');
          s.className = 'char';
          s.textContent = ch === ' ' ? '\u00A0' : ch;
          frag.appendChild(s);
        });
        node.replaceWith(frag);
      } else if (node.nodeType === Node.ELEMENT_NODE && !node.classList.contains('hl__bg')) {
        splitInto(node);
      }
    });
  };

  $$('[data-split]').forEach(splitInto);
  $$('[data-split-lines]').forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words
      .map((w) => `<span class="line" aria-hidden="true"><span class="char">${w}</span></span>`)
      .join(' ');
  });
  $$('[data-words]').forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w) => `<span class="word">${w}</span>`).join(' ');
  });

  /* ---------------- mobile menu ---------------- */
  const menu = $('#menu');
  const menuBtn = $('#menuBtn');
  const menuLabel = $('.nav__menu-label');
  const setMenu = (open) => {
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    menuBtn.setAttribute('aria-expanded', String(open));
    menuLabel.textContent = open ? 'Close' : 'Menu';
  };
  menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* ---------------- anchor scrolling ---------------- */
  $$('[data-scroll]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const target = $(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      setMenu(false);
      if (window.__lenis) window.__lenis.scrollTo(target, { duration: 1.6 });
      else target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  /* ---------------- motion gate ---------------- */
  const loader = $('#loader');
  const loaderCount = $('#loaderCount');
  const heroChars = $$('.hero__name .char');
  const heroFades = $$('.hero__top > *, .hero__bottom .fade-up');
  const hl = $('.hero__name .hl');
  const hlBg = $('.hero__name .hl__bg');
  const hlChars = $$('.hero__name .hl .char');

  const playIntro = () => {
    if (reduceMotion) { loader.style.display = 'none'; return; }

    gsap.set(heroChars, { yPercent: 115 });
    gsap.set(heroFades, { opacity: 0, y: 24 });
    gsap.set(hlBg, { scaleX: 0, transformOrigin: '0% 50%' });
    gsap.set(hlChars, { color: '#121212' });

    const counter = { v: 0 };
    const introTl = gsap.timeline();
    introTl
      .to(heroChars, { yPercent: 0, duration: 1.5, ease: 'expo.out', stagger: 0.04 })
      .to(heroFades, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08 }, '-=1.2')
      .to(hlBg, { scaleX: 1, duration: 0.9, ease: 'expo.inOut' }, 0.95)
      .to(hlChars, { color: '#f2f0ea', duration: 0.25, ease: 'none', stagger: 0.09 }, 1.15)
      .to(counter, { v: 100, duration: 2.8, ease: 'power2.inOut', onUpdate: () => { loaderCount.textContent = String(Math.round(counter.v)); } }, 0.2)
      .to(loader, { opacity: 0, duration: 0.7, ease: 'power2.inOut' }, 3.4)
      .add(() => {
        loader.style.visibility = 'hidden';
        loader.style.display = 'none';
        cancelAnimationFrame(emberRaf);
        fx.style.display = 'none';
        if (window.__lenis) window.__lenis.start();
      }, 3.5);
    introTl.play();
  };

  if (!hasGsap || reduceMotion) {
    loader.style.display = 'none';
  } else {
    playIntro();
  }

  /* ---------------- ember canvas (intro ambience) ---------------- */
  const fx = $('#fx');
  const ctx = fx.getContext('2d');
  const TAU = Math.PI * 2;
  let emberW = 0, emberH = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
  const resizeFx = () => {
    emberW = window.innerWidth; emberH = window.innerHeight;
    fx.width = Math.round(emberW * dpr); fx.height = Math.round(emberH * dpr);
    fx.style.width = `${emberW}px`; fx.style.height = `${emberH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resizeFx();
  window.addEventListener('resize', resizeFx);
  const rand = (a, b) => a + Math.random() * (b - a);
  const embers = [];
  let emberRaf = 0;
  const spawn = () => embers.push({ x: rand(0, emberW), y: rand(emberH * 0.2, emberH), vx: rand(-14, 14), vy: rand(-80, -30), size: rand(0.8, 2.4), life: 0, max: rand(1.4, 3), hot: Math.random() < 0.7 });
  const frameFx = (now) => {
    ctx.clearRect(0, 0, emberW, emberH);
    if (embers.length < 40) spawn();
    for (let i = embers.length - 1; i >= 0; i--) {
      const e = embers[i];
      e.life += 0.016;
      if (e.life > e.max) { embers.splice(i, 1); continue; }
      e.vx += Math.sin(now / 500 + i) * 8 * 0.016;
      e.x += e.vx; e.y += e.vy;
      const a = Math.sin((e.life / e.max) * Math.PI);
      ctx.fillStyle = e.hot ? `rgba(255, 110, 60, ${a * 0.9})` : `rgba(255, 236, 226, ${a * 0.6})`;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.size, 0, TAU); ctx.fill();
    }
    emberRaf = requestAnimationFrame(frameFx);
  };
  emberRaf = requestAnimationFrame(frameFx);

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  if (hasGsap) {
    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1 });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------------- nav hide on scroll ---------------- */
  const nav = $('#nav');
  let lastY = 0;
  const onScroll = (y) => {
    const down = y > lastY && y > 240;
    nav.classList.toggle('is-hidden', down && !menu.classList.contains('is-open'));
    lastY = y;
  };
  if (lenis) lenis.on('scroll', ({ scroll }) => onScroll(scroll));
  else window.addEventListener('scroll', () => onScroll(window.scrollY), { passive: true });

  /* ---------------- hero intro animations ---------------- */
  gsap.to('.hero__name', {
    yPercent: -18, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });

  $$('[data-words]').forEach((el) => {
    gsap.fromTo($$('.word', el), { color: '#6e685c' }, {
      color: '#121212', ease: 'none', stagger: 0.05,
      scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 50%', scrub: 0.6 },
    });
  });

  $$('[data-count]').forEach((el) => {
    const to = Number(el.dataset.count);
    const obj = { v: 0 };
    el.textContent = '0';
    ScrollTrigger.create({
      trigger: el, start: 'top 90%', once: true,
      onEnter: () => gsap.to(obj, { v: to, duration: 2, ease: 'expo.out', onUpdate: () => { el.textContent = String(Math.round(obj.v)); } }),
    });
  });

  $$('[data-split-lines]').forEach((el) => {
    gsap.from($$('.char', el), { yPercent: 110, duration: 1.4, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: el, start: 'top 88%' } });
  });

  $$('.contact__big .line').forEach((line, i) => {
    gsap.from($$('.char', line), { yPercent: 115, duration: 1.4, ease: 'expo.out', stagger: 0.025, delay: i * 0.1, scrollTrigger: { trigger: '.contact__big', start: 'top 85%' } });
  });

  $$('.fade-up').filter((el) => !el.closest('.hero')).forEach((el) => {
    gsap.from(el, { y: 36, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
  });

  /* ---------------- marquee ---------------- */
  const marquee = gsap.to('#marquee', { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
  if (lenis) {
    lenis.on('scroll', ({ velocity }) => {
      gsap.to(marquee, { timeScale: 1 + Math.min(Math.abs(velocity) / 6, 5), duration: 0.3, overwrite: true });
      gsap.to(marquee, { timeScale: 1, duration: 1.2, delay: 0.3 });
    });
  }

  /* ---------------- sticky work stack ---------------- */
  const cards = $$('.stack .card');
  cards.forEach((card, i) => card.style.setProperty('--i', i));
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', () => {
    const navH = $('#nav').offsetHeight;
    cards.forEach((card, i) => {
      const next = cards[i + 1];
      if (!next) return;
      gsap.to(card, { scale: 0.93, ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: `top ${navH + (i + 1) * 14}px`, scrub: true } });
    });
  });
  mm.add('(max-width: 900px)', () => {
    cards.forEach((card) => gsap.from(card, { y: 60, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: card, start: 'top 90%' } }));
  });

  $$('.stack .card__media').forEach((wrap) => {
    const img = $('img', wrap);
    if (!img) return;
    gsap.fromTo(wrap, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.out', scrollTrigger: { trigger: wrap, start: 'top 88%' } });
    gsap.fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: wrap, start: 'top 88%' } });
  });

  /* ---------------- journey rows ---------------- */
  $$('.row').forEach((row) => {
    const line = document.createElement('span');
    line.className = 'row__line';
    row.prepend(line);
    const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 90%' } });
    tl.from(line, { scaleX: 0, duration: 1.4, ease: 'expo.out' }).from($$('.row__n, h3, p', row), { y: 24, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.06 }, 0.1);
  });

  /* ---------------- magnetic elements ---------------- */
  if (finePointer && !reduceMotion) {
    $$('[data-magnetic]').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.35);
        yTo((e.clientY - r.top - r.height / 2) * 0.35);
      });
      el.addEventListener('mouseleave', () => { gsap.to(el, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, 0.4)' }); });
    });
  }

  /* ---------------- custom cursor ---------------- */
  if (finePointer && !reduceMotion) {
    const cursor = $('#cursor');
    const label = $('#cursorLabel');
    const cx = gsap.quickTo(cursor, 'x', { duration: 0.45, ease: 'power3.out' });
    const cy = gsap.quickTo(cursor, 'y', { duration: 0.45, ease: 'power3.out' });
    window.addEventListener('mousemove', (e) => { cx(e.clientX); cy(e.clientY); cursor.classList.remove('is-hidden'); });
    document.addEventListener('mouseleave', () => cursor.classList.add('is-hidden'));
    document.addEventListener('mouseover', (e) => {
      const t = e.target.closest('[data-cursor]');
      if (t) { label.textContent = t.dataset.cursor; cursor.classList.add('is-label'); }
      else cursor.classList.remove('is-label');
    });
  }

  /* ---------------- pointer trail ---------------- */
  if (finePointer && !reduceMotion) {
    const trailColors = ['#e2401c', '#d8f26b', '#f2f0ea', '#e2401c'];
    let lastTrail = 0;
    window.addEventListener('mousemove', (e) => {
      const now = performance.now();
      if (now - lastTrail < 40) return;
      lastTrail = now;
      const el = document.createElement('span');
      el.className = 'trail-dot';
      el.style.background = trailColors[Math.floor(Math.random() * trailColors.length)];
      el.style.left = `${e.clientX}px`;
      el.style.top = `${e.clientY}px`;
      document.body.appendChild(el);
      gsap.to(el, { x: (Math.random() - 0.5) * 34, y: (Math.random() - 0.5) * 34, opacity: 0, scale: 0.2, duration: 0.55, ease: 'power2.in', onComplete: () => el.remove() });
    }, { passive: true });
  }

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
