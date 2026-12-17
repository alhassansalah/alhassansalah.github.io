/* Alhassan Salah · Portfolio interactions
   Rules (docs/DESIGN-SYSTEM.md): reveals run once, only scrubbed effects reverse,
   one pin per page, transform/opacity only, mouse effects on fine pointers only. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const isHome = document.body.dataset.page === 'home';
  if (reduce) root.classList.add('reduced');

  /* ---------- things that work without GSAP ---------- */
  const mail = $('#mail');
  if (mail) mail.addEventListener('click', () => {
    const t = $('.tag', mail), addr = mail.dataset.email;
    (navigator.clipboard ? navigator.clipboard.writeText(addr) : Promise.reject()).then(() => { t.textContent = 'Copied ✓'; }, () => { location.href = 'mailto:' + addr; });
    setTimeout(() => { t.textContent = 'Copy'; }, 1800);
  });

  const panels = $$('.panel');
  panels.forEach(p => {
    const on = () => panels.forEach(x => { x.classList.toggle('on', x === p); x.setAttribute('aria-expanded', x === p); });
    p.addEventListener('mouseenter', on); p.addEventListener('focus', on); p.addEventListener('click', on);
  });

  if (!window.gsap) { root.classList.remove('js'); return; }
  gsap.registerPlugin(ScrollTrigger, SplitText);
  gsap.defaults({ ease: 'expo.out', duration: 1 });

  /* ---------- page transitions ---------- */
  const veil = $('.veil');
  const leaveTo = (href, color) => {
    if (reduce) { location.href = href; return; }
    gsap.set(veil, { visibility: 'visible', backgroundColor: color || '#0E0E0E', clipPath: 'inset(100% 0 0 0)' });
    gsap.to(veil, { clipPath: 'inset(0% 0 0 0)', duration: 0.7, ease: 'expo.inOut', onComplete: () => { location.href = href; } });
  };
  const arrive = () => {
    const color = sessionStorage.getItem('pt');
    sessionStorage.removeItem('pt');
    if (reduce || !color) return false;
    gsap.set(veil, { visibility: 'visible', backgroundColor: color, clipPath: 'inset(0 0 0% 0)' });
    gsap.to(veil, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'expo.inOut', delay: 0.1, onComplete: () => gsap.set(veil, { visibility: 'hidden' }) });
    return true;
  };
  addEventListener('pageshow', e => { if (e.persisted) gsap.set(veil, { visibility: 'hidden' }); });
  $$('a[data-go]').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); sessionStorage.setItem('pt', '#0E0E0E'); leaveTo(a.href, '#0E0E0E');
  }));

  /* card -> full screen -> case study */
  const xp = $('.xp');
  $$('a.card, a.next').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || reduce) return;
    e.preventDefault();
    const color = a.dataset.color, r = a.getBoundingClientRect();
    sessionStorage.setItem('pt', color);
    if (a.classList.contains('next')) { leaveTo(a.href, color); return; }
    gsap.set(xp, { display: 'block', backgroundColor: color, left: r.left, top: r.top, width: r.width, height: r.height, borderRadius: 28 });
    gsap.to(xp, { left: 0, top: 0, width: innerWidth, height: innerHeight, borderRadius: 0, duration: 0.85, ease: 'expo.inOut', onComplete: () => { location.href = a.href; } });
  }));
  addEventListener('pageshow', e => { if (e.persisted && xp) gsap.set(xp, { display: 'none' }); });

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const t = $(id); if (!t) return; e.preventDefault();
    lenis ? lenis.scrollTo(t, { duration: 1.4, easing: x => 1 - Math.pow(1 - x, 4) }) : t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* ---------- dock: hide on the way down, show on the way up ---------- */
  const dock = $('.dock');
  if (dock) {
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => {
      const y = s.scroll();
      if (y < 400) dock.classList.remove('hide');
      else if (s.direction === 1 && Math.abs(s.getVelocity()) > 20) dock.classList.add('hide');
      else if (s.direction === -1) dock.classList.remove('hide');
    } });
    $$('.dock a.l[href^="#"]').forEach(a => { const t = $(a.getAttribute('href')); if (!t) return;
      ScrollTrigger.create({ trigger: t, start: 'top 55%', end: 'bottom 55%', onToggle: s => a.classList.toggle('on', s.isActive) }); });
  }
  const bar = $('.progress');
  if (bar) gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

  /* ---------- wait for fonts so text splits on the right lines ---------- */
  const ready = (document.fonts && document.fonts.ready) ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();
  ready.then(init);

  function init() {
    const arrived = arrive();

    /* reveals: once, never reversed */
    if (!reduce) {
      ScrollTrigger.batch('[data-reveal]', { start: 'top 90%', end: 'max', once: true,
        onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: 1.1, stagger: 0.08, overwrite: true }) });
      $$('[data-split]').forEach(h => {
        const s = new SplitText(h, { type: 'lines', mask: 'lines', linesClass: 'ln' });
        gsap.from(s.lines, { yPercent: 105, duration: 1.1, stagger: 0.08, scrollTrigger: { trigger: h, start: 'top 88%', end: 'max', once: true } });
      });
    }

    /* counters (once) */
    $$('[data-count]').forEach(el => {
      if (reduce) return;
      const end = +el.dataset.count, o = { v: 0 };
      el.textContent = '0';
      ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true,
        onEnter: () => gsap.to(o, { v: end, duration: 1.8, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); } }) });
    });

    if (isHome) home(arrived); else caseStudy();
    if (fine && !reduce) pointer();

    /* re-measure once images settle; avoids wrong pin starts after scrolling up/down */
    const refresh = () => ScrollTrigger.refresh();
    if (document.readyState === 'complete') refresh(); else addEventListener('load', refresh);
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(refresh, 200); });
  }


  /* hero card: groups of screens take turns coming out from behind the photo, each with its own motion */
  function orbit() {
    const me = $('.me'); if (!me) return;
    const all = $$('.me .float'); if (!all.length) return;
    const pulse = $('.me .pulse');
    const W = () => me.offsetWidth, H = () => me.offsetHeight, k = () => (innerWidth < 700 ? 0.72 : 1);
    const px = v => () => v * W() * k(), py = v => () => v * H();
    gsap.set(all, { xPercent: -50, yPercent: -50 });
    /* each group: where it hides, where each item rests [x, y, rotation], and how it moves */
    const G = [
      { sel: '.ga', hide: { x: 0, y: py(0.2), scale: 0.42, rotation: 0 }, at: [[-0.47, 0.14, -8], [0.44, -0.26, 7], [0.45, 0.28, -4]], ease: 'expo.out', dur: 1.5, gap: 0.14 },
      /* web pages slide out sideways like drawers */
      { sel: '.gb', hide: { x: 0, y: py(0.05), scale: 0.6, rotation: 0 }, at: [[-0.4, -0.2, -5], [0.4, 0.22, 4]], ease: 'power4.out', dur: 1.6, gap: 0.2 },
      /* a deck rises from below, then fans out like cards in a hand */
      { sel: '.gc', hide: { x: px(0.1), y: py(0.3), scale: 0.5, rotation: 0 }, at: [[0.36, 0.1, -6], [0.45, 0.02, 6], [0.54, -0.06, 18]], ease: 'back.out(1.4)', dur: 1.4, gap: 0.12, fan: true },
      /* screens orbit around the head on a curve */
      { sel: '.gd', hide: { x: 0, y: py(0.15), scale: 0.4, rotation: -20 }, at: [[-0.46, -0.16, -10], [0.47, -0.2, 9], [-0.42, 0.3, -3]], ease: 'expo.out', dur: 1.7, gap: 0.16, curve: true },
      /* skill tags pop out around the photo */
      { sel: '.ge', hide: { x: 0, y: py(-0.05), scale: 0, rotation: 0 }, at: [[-0.4, -0.32, -4], [0.4, -0.38, 3], [-0.44, 0.24, 3], [0.4, 0.34, -3]], ease: 'back.out(2)', dur: 0.9, gap: 0.12 },
    ].filter(g => $$(g.sel, me).length);
    G.forEach(g => gsap.set($$(g.sel, me), { ...g.hide, opacity: 0 }));
    if (reduce) {
      $$('.ga', me).forEach((f, i) => { const s = G[0].at[i]; gsap.set(f, { x: px(s[0])(), y: py(s[1])(), rotation: s[2], scale: 1, opacity: 1 }); });
      return;
    }
    const tl = gsap.timeline({ repeat: -1 });
    const HOLD = 2.6;
    let at = 0;
    G.forEach(g => {
      const items = $$(g.sel, me);
      tl.addLabel(g.sel, at);
      if (pulse) tl.fromTo(pulse, { scale: 0.25, opacity: 0.9 }, { scale: 1.8, opacity: 0, duration: 1.6, ease: 'power2.out' }, at);
      items.forEach((f, i) => {
        const s = g.at[i % g.at.length], t = at + i * g.gap;
        const to = { x: px(s[0]), y: py(s[1]), rotation: s[2], scale: 1, duration: g.dur, ease: g.ease };
        tl.to(f, { opacity: 1, duration: 0.2, ease: 'none' }, t);
        if (g.fan) {
          /* rise together as a stack first, then spread */
          tl.to(f, { x: px(0.45), y: py(0.04), rotation: 0, scale: 1, duration: 0.7, ease: 'power3.out' }, at)
            .to(f, { ...to, duration: 0.9, delay: 0 }, at + 0.65 + i * 0.08);
        } else if (g.curve) {
          /* travel on an arc: x and y use different easing so the path bends */
          tl.to(f, { x: to.x, rotation: s[2], scale: 1, duration: g.dur, ease: 'power2.out' }, t)
            .to(f, { y: () => py(s[1])() - H() * 0.18, duration: g.dur * 0.5, ease: 'power2.out' }, t)
            .to(f, { y: to.y, duration: g.dur * 0.5, ease: 'power2.inOut' }, t + g.dur * 0.5);
        } else {
          tl.to(f, to, t);
        }
      });
      const back = at + g.dur + (g.fan ? 0.6 : 0) + HOLD;
      items.forEach((f, i) => {
        tl.to(f, { ...g.hide, duration: 1.1, ease: 'power3.inOut' }, back + i * 0.07)
          .set(f, { opacity: 0 }, back + 1.1 + i * 0.07);
      });
      at = back + 0.75; /* next group starts while this one is going back in */
    });
    /* look closer: hovering a screen holds the loop */
    let held = false, away = false;
    const sync = () => (held || away ? tl.pause() : tl.resume());
    all.forEach(f => {
      f.addEventListener('mouseenter', () => { held = true; sync(); });
      f.addEventListener('mouseleave', () => { held = false; sync(); });
    });
    /* click the photo: jump to the next group */
    const labels = G.map(g => tl.labels[g.sel]);
    me.addEventListener('click', e => {
      if (e.target.closest('.float')) return;
      const now = tl.time(), next = labels.find(l => l > now + 0.3);
      tl.seek(next === undefined ? 0 : next - 0.01);
    });
    /* save battery when the hero is off screen */
    ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', onLeave: () => { away = true; sync(); }, onEnterBack: () => { away = false; sync(); } });
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => tl.invalidate(), 200); });
  }


  /* process portrait: the photo is designed live, the way a product is.
     01 Sketch -> 02 Structure -> 03 Final, each stage drawn in by a scan line inside a design-tool selection frame.
     On the final photo the mouse becomes a lens that shows the structure underneath; the size badge turns into
     live X/Y coordinates. Tapping the photo replays the build; the switcher jumps to any stage. */
  function processPortrait() {
    const fg = $('.me .card.fg'); if (!fg || fg.dataset.pp) return;
    fg.dataset.pp = '1';
    const L = [$('.st-sketch', fg), $('.st-lines', fg), $('img.pic', fg)];
    if (L.some(x => !x)) return;
    const btns = $$('.steps button', fg), bar = $('.steps-bar', fg), scan = $('.scan', fg), size = { textContent: '' }, lens = $('.lens', fg);
    const SHOW = 'inset(0% 0% 0% 0%)', HIDE = 'inset(0% 0% 100% 0%)';
    const vis = [false, false, false];
    let stage = -1, tl = null, timers = [], hovering = false, inView = true;

    const sizeText = () => Math.round(fg.offsetWidth) + ' × ' + Math.round(fg.offsetHeight);
    size.textContent = sizeText();
    addEventListener('resize', () => { if (!hovering) size.textContent = sizeText(); });

    const mark = s => {
      stage = s; fg.dataset.stage = s;
      btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === s)));
      gsap.to(bar, { xPercent: s * 100, duration: reduce ? 0 : 0.6, ease: 'expo.out' });
      if (s !== 2) closeLens();
    };

    /* show stage s: layers above it fold away upward, the stage itself is drawn in by the scan line */
    const go = s => {
      if (tl) tl.kill();
      mark(s);
      if (reduce) { L.forEach((x, i) => { x.style.clipPath = i <= s ? SHOW : HIDE; vis[i] = i <= s; }); return gsap.timeline(); }
      tl = gsap.timeline();
      L.forEach((x, i) => {
        if (i > s && vis[i]) { tl.to(x, { clipPath: HIDE, duration: 0.55, ease: 'power3.inOut' }, 0); vis[i] = false; }
        if (i < s && !vis[i]) { gsap.set(x, { clipPath: SHOW }); vis[i] = true; }
      });
      if (!vis[s]) {
        vis[s] = true;
        const at = tl.duration() ? 0.25 : 0, H = fg.offsetHeight;
        tl.fromTo(L[s], { clipPath: HIDE }, { clipPath: SHOW, duration: 1.15, ease: 'power2.inOut' }, at)
          .fromTo(scan, { y: 0, opacity: 1 }, { y: H, duration: 1.15, ease: 'power2.inOut' }, at)
          .to(scan, { opacity: 0, duration: 0.25 }, at + 1.0);
      }
      return tl;
    };

    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    /* the full build: sketch, structure, final; it replays on its own while nobody is touching it */
    const play = () => {
      clear();
      go(0);
      later(() => go(1), 1700);
      later(() => { go(2); later(idleReplay, 18000); }, 3400);
    };
    const idleReplay = () => { if (!hovering && inView && stage === 2) play(); else later(idleReplay, 6000); };

    btns.forEach(b => b.addEventListener('click', e => {
      e.stopPropagation(); clear();
      go(+b.dataset.s);
      later(() => { if (stage !== 2) go(2); later(idleReplay, 18000); }, 9000);
    }));
    fg.addEventListener('click', e => { if (!e.target.closest('.steps')) play(); });

    /* lens + live coordinates (mouse only) */
    const lensR = { r: 0 };
    const pic = L[2];
    const lx = gsap.quickTo(lens, 'x', { duration: 0.35, ease: 'power3' }), ly = gsap.quickTo(lens, 'y', { duration: 0.35, ease: 'power3' });
    const paint = () => { pic.style.setProperty('--r', lensR.r + 'px'); };
    function closeLens() { gsap.to(lensR, { r: 0, duration: 0.4, ease: 'power3.in', overwrite: true, onUpdate: paint }); gsap.to(lens, { opacity: 0, scale: 0.3, duration: 0.35, overwrite: 'auto' }); }
    const openLens = () => { gsap.to(lensR, { r: 90, duration: 0.6, ease: 'expo.out', overwrite: true, onUpdate: paint }); gsap.to(lens, { opacity: 1, scale: 1, duration: 0.5, ease: 'expo.out', overwrite: 'auto' }); };
    if (fine && !reduce) {
      fg.addEventListener('pointerenter', () => { hovering = true; if (stage === 2) openLens(); });
      fg.addEventListener('pointermove', e => {
        const r = fg.getBoundingClientRect(), x = (e.clientX - r.left) * (fg.offsetWidth / r.width), y = (e.clientY - r.top) * (fg.offsetHeight / r.height);
        pic.style.setProperty('--mx', x + 'px'); pic.style.setProperty('--my', y + 'px');
        lx(x); ly(y);
        size.textContent = 'X ' + Math.round(x) + '  Y ' + Math.round(y);
        if (stage === 2 && lensR.r < 1 && !gsap.isTweening(lensR)) openLens();
      });
      fg.addEventListener('pointerleave', () => { hovering = false; closeLens(); size.textContent = sizeText(); });
    } else { hovering = false; }

    new IntersectionObserver(es => { inView = es[0].isIntersecting; }).observe(fg);
    fg.classList.add('ready');
    if (reduce) go(2); else play();
  }

  /* ================= HOME ================= */
  function home(arrived) {
    const intro = $('.intro');
    const heroIn = () => {
      if (reduce) { orbit(); processPortrait(); return; }
      const name = new SplitText('.hero .display', { type: 'chars', charsClass: 'char' });
      const tl = gsap.timeline();
      tl.from(name.chars, { yPercent: 110, rotate: 6, duration: 1.2, stagger: 0.035 }, 0)
        .from('.hero .kicker > *', { y: 16, opacity: 0, duration: 0.9, stagger: 0.06 }, 0.1)
        .from('.hero .role, .hero .lead, .hero .ctas', { y: 24, opacity: 0, duration: 1, stagger: 0.08 }, 0.45)
        .from('.me .card', { clipPath: 'inset(100% 0 0 0 round 36px)', duration: 1.4, ease: 'expo.inOut' }, 0)
        .from('.me .card.fg img', { scale: 1.2, duration: 1.8 }, 0.2)
        .add(() => processPortrait(), 0.15)
        .add(() => orbit(), 0.9)
        .from('.me .tag', { scale: 0.6, opacity: 0, duration: 1, stagger: 0.1, ease: 'back.out(1.6)' }, 0.9);
      $('.hero .display').setAttribute('aria-label', 'Alhassan Salah');
    };
    const seen = sessionStorage.getItem('intro');
    if (intro && !reduce && !seen && !arrived) {
      sessionStorage.setItem('intro', '1');
      intro.classList.add('run');
      lenis && lenis.stop();
      const c = $('.count', intro), o = { v: 0 };
      gsap.timeline({ onComplete: () => { intro.remove(); lenis && lenis.start(); } })
        .from('.intro .h2 span', { yPercent: 110, duration: 0.8 })
        .to(o, { v: 100, duration: 1.1, ease: 'power2.inOut', onUpdate: () => { c.textContent = Math.round(o.v); } }, 0)
        .to(intro, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'expo.inOut' }, 1.25)
        .add(heroIn, 1.55);
    } else { intro && intro.remove(); heroIn(); }

    /* portrait parallax while scrolling */
    if (!reduce) gsap.to('.me', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    /* screen strips: move on their own, speed up with scroll, reverse direction per row */
    $$('.strip .row').forEach((row, i) => {
      if (reduce) return;
      row.innerHTML += row.innerHTML;
      const dir = i % 2 ? 1 : -1; let x = dir === 1 ? -row.scrollWidth / 2 : 0, boost = 0;
      gsap.ticker.add(() => {
        const half = row.scrollWidth / 2; x += dir * (0.5 + boost); boost *= 0.93;
        if (x <= -half) x += half; if (x > 0) x -= half;
        row.style.transform = `translate3d(${x}px,0,0)`;
      });
      if (lenis) lenis.on('scroll', e => { boost = Math.min(Math.abs(e.velocity) * 0.5, 14); });
    });

    /* statement lights up word by word (scrubbed, so it follows your scroll both ways) */
    const st = $('#statement');
    if (st && !reduce) {
      const words = [];
      [...st.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const f = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) f.append(w); else { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; words.push(s); f.append(s); } });
          n.replaceWith(f);
        } else { n.classList.add('w'); words.push(n); }
      });
      gsap.fromTo(words, { opacity: 0.13 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: st, start: 'top 82%', end: 'bottom 52%', scrub: true } });
    }
  }

  /* ================= CASE STUDY ================= */
  function caseStudy() {
    if (!reduce) {
      const tl = gsap.timeline({ delay: sessionStorage.getItem('pt') ? 0 : 0.1 });
      const h = new SplitText('.cs-hero .h1', { type: 'lines', mask: 'lines' });
      tl.from('.cs-hero .back, .cs-hero .label', { y: 16, opacity: 0, duration: 0.8, stagger: 0.06 }, 0.35)
        .from(h.lines, { yPercent: 105, duration: 1.2, stagger: 0.08 }, 0.4)
        .from('.cs-hero .lead', { y: 20, opacity: 0, duration: 1 }, 0.7)
        .from('.cs-hero .stage > *', { y: 160, opacity: 0, duration: 1.6, stagger: 0.1 }, 0.55);
      if (matchMedia('(min-width: 761px)').matches) gsap.to('.cs-hero .stage', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.cs-hero', start: 'top top', end: 'bottom top', scrub: true } });
    }

    /* scrollytelling: the device swaps its screen as each decision becomes active */
    const chapters = $$('.chapter'), imgs = $$('.device-col .scr img'), ticks = $$('.device-col .ticks i');
    if (chapters.length && imgs.length) {
      let cur = 0;
      const frame = $('.device-col .scr');
      const place = img => { // browser frames can show a lower part of a long page
        const y = parseFloat(img.dataset.y || 0); if (!y || !frame) return;
        const fit = () => { const max = img.offsetHeight - frame.offsetHeight; gsap.set(img, { y: -Math.max(0, Math.min(max, img.offsetHeight * y)) }); };
        img.complete ? fit() : img.addEventListener('load', fit, { once: true });
        addEventListener('resize', fit);
      };
      imgs.forEach(place);
      const set = i => {
        if (i === cur) return;
        imgs.forEach((im, k) => { im.classList.toggle('was', k === cur); im.classList.toggle('on', k === i); });
        chapters.forEach((c, k) => c.classList.toggle('on', k === i));
        ticks.forEach((t, k) => t.classList.toggle('on', k === i));
        cur = i;
      };
      chapters[0].classList.add('on');
      chapters.forEach((c, i) => ScrollTrigger.create({ trigger: c, start: 'top 55%', end: 'bottom 55%', onToggle: s => { if (s.isActive) set(i); } }));
    }

    /* long page scrolls inside its browser frame (scrubbed) */
    $$('.longpage').forEach(sec => {
      const scr = $('.scr', sec), img = $('img', scr);
      const dist = () => Math.max(0, img.offsetHeight - scr.offsetHeight);
      gsap.to(img, { y: () => -dist(), ease: 'none', scrollTrigger: { trigger: sec, start: 'top 12%', end: () => '+=' + Math.max(600, dist() * 0.9), scrub: 0.6, pin: matchMedia('(min-width: 901px)').matches ? sec : false, invalidateOnRefresh: true } });
    });

    /* horizontal flow, pinned on desktop only */
    gsap.matchMedia().add('(min-width: 901px)', () => {
      const flow = $('.flow'); if (!flow || $('.longpage')) return;
      const row = $('.row', flow), cnt = $('.count', flow), n = $$('.item', row).length;
      const dist = () => Math.max(0, row.scrollWidth - innerWidth);
      gsap.to(row, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: flow, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.8, invalidateOnRefresh: true,
        onUpdate: s => { if (cnt) cnt.textContent = String(Math.min(n, 1 + Math.floor(s.progress * (n - 0.01)))).padStart(2, '0'); } } });
    });
  }

  /* ================= MOUSE ================= */
  function pointer() {
    root.classList.add('has-cursor');
    const dot = document.createElement('div'), ring = document.createElement('div');
    dot.className = 'cur'; ring.className = 'ring'; ring.innerHTML = '<b></b>';
    document.body.append(ring, dot);
    const dx = gsap.quickTo(dot, 'x', { duration: 0.1, ease: 'power3' }), dy = gsap.quickTo(dot, 'y', { duration: 0.1, ease: 'power3' });
    const rx = gsap.quickTo(ring, 'x', { duration: 0.5, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: 0.5, ease: 'power3' });
    addEventListener('mousemove', e => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); }, { passive: true });
    document.addEventListener('mouseover', e => {
      const big = e.target.closest('[data-cursor]'), link = e.target.closest('a, button');
      ring.classList.toggle('big', !!big); ring.classList.toggle('link', !big && !!link);
      $('b', ring).textContent = big ? big.dataset.cursor : '';
      dot.style.opacity = big ? 0 : 1;
    });
    document.addEventListener('mouseleave', () => { ring.classList.add('hide'); dot.style.opacity = 0; });
    document.addEventListener('mouseenter', () => { ring.classList.remove('hide'); dot.style.opacity = 1; });

    /* magnetic buttons */
    $$('.mag').forEach(b => {
      const x = gsap.quickTo(b, 'x', { duration: 0.8, ease: 'elastic.out(1,0.45)' }), y = gsap.quickTo(b, 'y', { duration: 0.8, ease: 'elastic.out(1,0.45)' });
      b.addEventListener('mousemove', e => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.28); y((e.clientY - r.top - r.height / 2) * 0.38); });
      b.addEventListener('mouseleave', () => { x(0); y(0); });
    });

    /* hero card: tilts toward the mouse, light follows it, layers move at different depths */
    const me = $('.me');
    if (me) {
      const inn = $('.me-in', me), g3 = $('.g3', me);
      const rx = gsap.quickTo(inn, 'rotationY', { duration: 1, ease: 'power3' }), ry = gsap.quickTo(inn, 'rotationX', { duration: 1, ease: 'power3' });
      const gx = gsap.quickTo(g3, 'x', { duration: 0.7, ease: 'power3' }), gy = gsap.quickTo(g3, 'y', { duration: 0.7, ease: 'power3' });
      const par = [['.orbit', 34], ['.tag', 22]].map(([s, d]) => { const el = $(s, me); return { d, x: gsap.quickTo(el, 'x', { duration: 1.2, ease: 'power3' }), y: gsap.quickTo(el, 'y', { duration: 1.2, ease: 'power3' }) }; });
      $('.hero').addEventListener('mousemove', e => { const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5; par.forEach(p => { p.x(nx * p.d); p.y(ny * p.d); }); });
      me.addEventListener('mousemove', e => {
        const r = me.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        rx((px - 0.5) * 12); ry(-(py - 0.5) * 9);
        gx(px * r.width - g3.offsetWidth / 2); gy(py * r.height - g3.offsetHeight / 2);
        me.classList.add('lit');
      });
      me.addEventListener('mouseleave', () => { rx(0); ry(0); me.classList.remove('lit'); });
    }

    /* cards tilt toward the mouse */
    $$('.card').forEach(c => {
      const s = $('.stage', c); if (!s) return;
      const tx = gsap.quickTo(s, 'rotationY', { duration: 0.9, ease: 'power3' }), ty = gsap.quickTo(s, 'rotationX', { duration: 0.9, ease: 'power3' });
      c.addEventListener('mousemove', e => { const r = c.getBoundingClientRect(); tx(((e.clientX - r.left) / r.width - 0.5) * 10); ty(-((e.clientY - r.top) / r.height - 0.5) * 8); });
      c.addEventListener('mouseleave', () => { tx(0); ty(0); });
    });

    /* project list: preview follows the mouse and leans with its speed */
    const peek = $('.peek');
    if (peek) {
      const pi = $$('img', peek);
      const kx = gsap.quickTo(peek, 'x', { duration: 0.6, ease: 'power3' }), ky = gsap.quickTo(peek, 'y', { duration: 0.6, ease: 'power3' }), kr = gsap.quickTo(peek, 'rotation', { duration: 0.6, ease: 'power3' });
      let px = 0, shown = false;
      addEventListener('mousemove', e => { kx(e.clientX - 170); ky(e.clientY - 128); kr(gsap.utils.clamp(-8, 8, (e.clientX - px) * 0.5)); px = e.clientX; }, { passive: true });
      const hide = () => { if (!shown) return; shown = false; gsap.to(peek, { opacity: 0, scale: 0.6, duration: 0.3, overwrite: true }); };
      $$('[data-peek]').forEach(a => {
        a.addEventListener('mouseenter', () => { pi.forEach((im, k) => im.classList.toggle('on', k === +a.dataset.peek)); shown = true; gsap.to(peek, { opacity: 1, scale: 1, duration: 0.5, overwrite: true }); });
        a.addEventListener('mouseleave', hide);
      });
      /* scrolling away with the mouse still: hide it, so it never floats over other sections */
      ScrollTrigger.create({ trigger: '.list', start: 'top bottom', end: 'bottom top', onLeave: hide, onLeaveBack: hide });
      if (lenis) lenis.on('scroll', () => { if (shown && !$('.list').matches(':hover')) hide(); });
    }
  }
})();
