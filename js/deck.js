// Rolagem em slides: cada gesto de rolagem (ou tecla) avança um slide.
// No toque quem encaixa é o scroll-snap do CSS. Se algum slide não couber na tela,
// a classe "deck" sai e a página volta à rolagem comum.
const Deck = (() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const TIME = 800;
  let slides = [], dots = [], now = 0, moving = false, on = false;

  const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  const jump = y => scrollTo({ top: y, behavior: 'instant' });
  const nearest = () => slides.reduce((b, s, i) => Math.abs(s.offsetTop - scrollY) < Math.abs(slides[b].offsetTop - scrollY) ? i : b, 0);

  // quem sai só apaga depois de sair da tela
  const clean = () => slides.forEach((s, n) => { if (n !== now) s.classList.remove('on'); });

  // mostra os marcadores e esconde um pouco depois de a rolagem parar
  let hide;
  function peek() {
    dots[0].parentElement.classList.add('show');
    clearTimeout(hide); hide = setTimeout(() => dots[0].parentElement.classList.remove('show'), 900);
  }

  function mark(i) {
    now = i;
    slides[i].classList.add('on');
    dots.forEach((d, n) => n === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'));
  }

  // a abertura fica sem hash para a animação tocar ao recarregar
  function settle() {
    clean();
    history.replaceState(null, '', now ? '#' + slides[now].id : location.pathname + location.search);
  }

  function to(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (moving) return;
    const from = scrollY, dist = slides[i].offsetTop - from;
    if (Math.abs(dist) < 2 || still) { jump(slides[i].offsetTop); mark(i); return settle(); }
    moving = true; Scene.hold(true); mark(i);
    root.style.scrollSnapType = 'none'; // o snap brigaria com a animação
    const time = TIME + Math.min(500, Math.max(0, Math.abs(dist) / innerHeight - 1) * 130);
    let t0;
    const frame = t => {
      t0 ??= t;
      const k = Math.min(1, (t - t0) / time);
      jump(from + dist * ease(k));
      if (k < 1) return requestAnimationFrame(frame);
      jump(slides[i].offsetTop);
      root.style.scrollSnapType = ''; moving = false;
      Scene.hold(false); settle();
    };
    requestAnimationFrame(frame);
  }

  const find = sel => {
    const el = document.querySelector(sel), s = el && (el.closest('.slide') || el.querySelector('.slide'));
    return slides.indexOf(s);
  };
  const go = sel => { const i = find(sel); if (i >= 0) to(i); };

  // Um gesto, um slide: a inércia do trackpad só perde força, então é ignorada.
  let last = 0, prev = 0, avg = 0;
  function wheel(e) {
    if (!on || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    const t = performance.now(), mag = Math.abs(e.deltaY) * (e.deltaMode ? 40 : 1), pause = t - last > 160;
    const notch = mag >= 60 && mag === prev;
    const push = pause || notch || mag > avg * 1.35 + 6;
    avg = pause ? mag : avg * .75 + mag * .25; last = t; prev = mag;
    if (!moving && push && mag >= 4) to(now + Math.sign(e.deltaY));
  }

  function key(e) {
    if (!on || e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input,textarea,select')) return;
    const press = e.key === ' ' && e.target.closest('a,button');
    const step = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': e.shiftKey ? -1 : 1 }[e.key];
    if (press || (!step && e.key !== 'Home' && e.key !== 'End')) return;
    e.preventDefault();
    to(e.key === 'Home' ? 0 : e.key === 'End' ? slides.length - 1 : now + step);
  }

  function fit() {
    if (!slides.length || moving) return;
    on = slides.every(s => s.offsetHeight <= innerHeight + 2);
    root.classList.toggle('deck', on);
  }

  function start(bar) {
    slides = [...document.querySelectorAll('.slide')];
    dots = slides.map((s, i) => {
      const b = document.createElement('button'), n = document.createElement('span');
      b.type = 'button'; n.textContent = s.dataset.name; b.append(n);
      b.addEventListener('click', () => to(i));
      bar.append(b);
      return b;
    });
    fit();
    const i = location.hash ? find(location.hash) : -1;
    if (i > 0) { jump(slides[i].offsetTop); mark(i); } else mark(nearest());
    document.fonts.ready.then(fit);
    let t, rest;
    addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { const keep = now; fit(); if (on && !moving) jump(slides[keep].offsetTop); }, 120); });
    addEventListener('scroll', () => {
      peek();
      if (moving) return;
      const n = nearest(); if (n !== now) mark(n);
      clearTimeout(rest); rest = setTimeout(settle, 160);
    }, { passive: true });
    if (!still) addEventListener('wheel', wheel, { passive: false });
    addEventListener('keydown', key);
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]'); if (!a) return;
      const n = find(a.hash); if (n < 0) return;
      e.preventDefault(); to(n);
      if (a.classList.contains('skip')) { slides[n].tabIndex = -1; slides[n].focus({ preventScroll: true }); }
    });
  }
  return { start, go, fit };
})();
