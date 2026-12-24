// Buraco negro com aura verde, calculado pixel a pixel em baixa resolução.
// O dithering de Bayer transforma o nível de luz em uma paleta curta.
const Scene = (() => {
  const RAMP = ['#030706','#07160f','#0f3320','#256339','#64b159','#c8f09c','#f3ffdc']
    .map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const B = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v => (v + .5) / 16);
  const hash = n => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const TAU = Math.PI * 2;

  function put(data, i, l, x, y) {
    const f = Math.max(0, Math.min(.999, l)) * 6, n = Math.floor(f);
    const k = f - n > B[(y & 3) * 4 + (x & 3)] ? n + 1 : n, c = RAMP[k];
    data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2];
    return k;
  }

  // aura: q é a distância em raios do buraco (1 = borda)
  function aura(q, a, t, boost) {
    if (q < 1) return q > .96 ? .25 : 0;
    const d = (q - 1) * .4;
    if (d > 2.4) return 0;
    const w = a + d * .7;
    const rays = Math.sin(w * 5 + t * .5 + Math.sin(d * 9 - t) * .9) * .5 + Math.sin(w * 11 - t * .8 + d * 14) * .3 + Math.sin(w * 23 + t * .3) * .16;
    return Math.exp(-d * (8 - rays * 3.4 - boost * 4)) * (.98 + rays * .1) + .15 * Math.exp(-d * 2.6) * (1 + rays * .5);
  }

  // ---------- cena de abertura ----------
  // linha do tempo, em segundos: matéria cai até 0.95, clarão, o buraco abre até 2.0
  const FLASH = .95, OPEN = 1.1, END = 2.8;
  let cv, ctx, img, dist, ang, W, H, g, dust = [], stars = [];
  let clock = END, time = 0, flare = 0;

  function build() {
    const box = cv.parentElement, w = box.clientWidth, h = box.clientHeight, small = w <= 1080;
    const P = w <= 760 ? 3 : Math.max(4, Math.round(w / 400));
    W = Math.ceil(w / P); H = Math.ceil(h / P);
    cv.width = W; cv.height = H; cv.style.width = W * P + 'px'; cv.style.height = H * P + 'px';
    ctx = cv.getContext('2d');
    // empilhado: o buraco fica no espaço entre o menu e o nome
    const floor = box.querySelector('.intro').offsetTop / P, top = 56 / P;
    g = {
      P, cx: small ? W * .5 : W * .72, cy: small ? top + (floor - top) * .5 : H * .45,
      R: small ? Math.min((floor - top) * .29, W * .25) : Math.min(H * .21, W * .13),
      free: small ? (x, y) => y < floor - 3 : x => x > W * .5
    };
    img = ctx.createImageData(W, H); dist = new Float32Array(W * H); ang = new Float32Array(W * H);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      dist[i] = Math.hypot(x + .5 - g.cx, y + .5 - g.cy); ang[i] = Math.atan2(y + .5 - g.cy, x + .5 - g.cx);
      img.data[i * 4 + 3] = 255;
    }
    stars = Array.from({ length: Math.round(W * H / 700) }, (_, i) => {
      // a gravidade empurra a luz das estrelas para fora
      let x = hash(i + 3) * W - g.cx, y = hash(i + 311) * H - g.cy;
      const d = Math.hypot(x, y) || 1, k = 1 + g.R * g.R * 1.3 / (d * d);
      x = Math.round(x * k + g.cx); y = Math.round(y * k + g.cy);
      return { x, y, p: hash(i + 77) * TAU, lit: g.free(x, y) };
    });
    dust = Array.from({ length: small ? 70 : 130 }, (_, i) => ({ q: 1.1 + hash(i + 1) * 3.4, a: hash(i + 50) * TAU, s: .6 + hash(i + 9) * .8 }));
    draw();
  }

  const dot = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };

  function draw() {
    const D = img.data;
    let R = g.R, boost = flare, flash = 0, wave = -1, wl = 0;
    if (clock < 0) R *= Math.max(0, 1 - ((clock + .6) / .6) ** 2);
    else if (clock < FLASH) R = 0;
    else if (clock < END) {
      const k = Math.min(1, Math.max(0, (clock - FLASH) / OPEN)), z = k - 1;
      R *= Math.max(0, 1 + 2.7 * z ** 3 + 1.7 * z ** 2);
      boost += 1.5 * (1 - k);
      flash = Math.max(0, 1 - (clock - FLASH) / .45);
      wave = (clock - FLASH) * W * .62; wl = .55 * Math.max(0, 1 - (clock - FLASH) / 1.6);
    }
    const seed = clock >= 0 && clock < FLASH ? (clock / FLASH) ** 3 : 0;
    const rays = R > .5;
    for (let i = 0, y = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const d = dist[i];
      let l = 0;
      if (rays) l = aura(d / R, ang[i], time, boost);
      if (seed) l += seed * Math.exp(-d / (1 + seed * 5));
      if (flash) l += flash * 1.3 * Math.exp(-d / (6 + flash * 40));
      if (wl) { const b = Math.abs(d - wave); if (b < 14) l += wl * Math.exp(-b / 3); }
      put(D, i * 4, l, x, y);
    }
    ctx.putImageData(img, 0, 0);

    for (const s of stars) {
      if (R > 1 && Math.hypot(s.x - g.cx, s.y - g.cy) < R * 1.5) continue;
      dot(s.x, s.y, s.lit && Math.sin(time * 1.4 + s.p) > .3 ? '#4c8259' : '#143425');
    }
    if (clock >= 0 && clock < FLASH) { // toda a matéria cai para um ponto
      const k = clock / FLASH;
      dust.forEach((p, i) => {
        const far = W * (.25 + hash(i + 200) * .75);
        for (let n = 0; n < 7; n++) {
          const e = 1 - Math.max(0, k * 1.08 - n * .012) ** 3; if (e <= 0) continue;
          const a = p.a + (1 - e) * 2.4;
          dot(g.cx + Math.cos(a) * far * e, g.cy + Math.sin(a) * far * e, n < 2 ? '#c8f09c' : n < 4 ? '#64b159' : '#256339');
        }
      });
    } else if (R > 1) for (const p of dust) { // poeira em espiral
      for (let n = 0; n < 4; n++) {
        const a = p.a - n * .035 / Math.sqrt(p.q), x = g.cx + Math.cos(a) * p.q * R, y = g.cy + Math.sin(a) * p.q * R;
        if (g.free(x, y)) dot(x, y, n ? '#256339' : p.q < 1.8 ? '#f3ffdc' : '#64b159');
      }
    }
  }

  function step(dt) {
    const wasIntro = clock < END;
    if (wasIntro) clock += dt;
    time += dt * (1 + flare * 3 + (wasIntro ? 1.5 : 0));
    flare = Math.max(0, flare - dt * .9);
    for (const p of dust) {
      p.a += dt * p.s * 1.5 / p.q ** 1.5;
      p.q -= dt * (.05 + .16 / p.q) * p.s * (1 + flare * 5);
      if (p.q < 1.02) { p.q = 3 + Math.random() * 1.6; p.a = Math.random() * TAU; }
    }
    draw();
  }

  // repete fn(dt) só enquanto o elemento está visível
  let held = false;
  function loop(node, gap, fn) {
    let seen = true, last = 0;
    const io = new IntersectionObserver(e => { seen = e[0].isIntersecting; }); io.observe(node);
    const frame = now => {
      requestAnimationFrame(frame);
      if (!seen || held) { last = now; return; } // parado fora da tela e durante a troca de slide
      if (now - last < (clock < END && node === cv ? 0 : gap) - 4) return;
      const dt = Math.min(.1, (now - last) / 1000); last = now; fn(dt);
    };
    requestAnimationFrame(frame);
  }

  function start(canvas) {
    cv = canvas;
    if (!still && !location.hash) clock = 0;
    build(); document.fonts?.ready.then(build);
    const box = cv.parentElement;
    let t, pw = box.clientWidth, ph = box.clientHeight;
    const ro = new ResizeObserver(() => {
      if (box.clientWidth === pw && box.clientHeight === ph) return;
      pw = box.clientWidth; ph = box.clientHeight; clearTimeout(t); t = setTimeout(build, 120);
    });
    ro.observe(box);
    if (still) return;
    loop(cv, 33, step);
  }

  // ---------- capas dos projetos e rodapé ----------
  function fill(canvas, w, h, fn) {
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const c = canvas.getContext('2d'), d = c.createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { put(d.data, i, fn(x, y), x, y); d.data[i + 3] = 255; }
    c.putImageData(d, 0, 0);
    return canvas;
  }
  const covers = {
    borda: (x, y, t) => { const dx = x - 118, dy = y - 104; return aura(Math.hypot(dx, dy) / 60, Math.atan2(dy, dx), t + 2, .25); },
    disco: (x, y, t) => {
      const X = x - 84, Y = y - 52, dx = X * .97 + Y * .24, dy = Y * .97 - X * .24, d = Math.hypot(dx, dy), q = Math.hypot(dx, dy / .2);
      const a = Math.atan2(dy / .2, dx), side = 1 - dx / 130;
      const disk = q > 33 && q < 92 ? Math.exp(-(q - 33) / 26) * (.86 + .16 * Math.sin(q * .55 + a * 2 - t * 2)) * side : 0;
      const halo = d > 23 ? Math.exp(-(d - 23) / 4.2) * .85 * side + .12 * Math.exp(-(d - 23) / 26) : 0;
      return dy > 0 && disk > .03 ? disk : d < 23 ? 0 : Math.max(disk, halo);
    },
    espiral: (x, y, t) => {
      const dx = x - 60, dy = (y - 48) * 1.35, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      if (d < 9) return 0;
      const arm = Math.sin(a * 2 + Math.log(d) * 4.6 + t * .6), fine = Math.sin(a * 5 + Math.log(d) * 11 + t * .4);
      return Math.exp(-(d - 9) / 9) + (.34 + arm * .3 + fine * .07) * Math.exp(-(d - 9) / 52);
    }
  };
  function cover(canvas, kind) {
    let t = 0;
    const paint = () => fill(canvas, 168, 105, (x, y) => covers[kind](x, y, t));
    paint();
    if (!still) loop(canvas, 33, dt => { t += dt; paint(); });
    return canvas;
  }
  function horizon(canvas) {
    let t = 0;
    const paint = () => {
      const w = Math.ceil(canvas.clientWidth / 4), mid = w * (w < 270 ? .5 : .72);
      fill(canvas, w, 140, (x, y) => {
        const q = (x - mid) / (w * .42), d = 98 + q * q * 24 - y;
        if (d < 0) return 0;
        const ray = 1 + .3 * Math.sin(x * .11 + t * .7 + Math.sin(x * .05 - t)) + .15 * Math.sin(x * .31 - t);
        return .95 * Math.exp(-d / (4.5 * ray)) * Math.exp(-q * q * 1.4) + (.1 * Math.exp(-d / 12) * ray + .2 * Math.exp(-d / 38)) * Math.exp(-q * q * .4) * Math.min(1, y / 70); // apaga antes do topo
      });
    };
    paint();
    if (!still) loop(canvas, 33, dt => { t += dt; paint(); });
    else addEventListener('resize', paint);
  }

  // buraco negro de fundo; place(largura, altura) devolve centro e raio em pixels da tela
  function hole(canvas, place) {
    const box = canvas.parentElement, c = canvas.getContext('2d');
    let w, h, im, x0, y0, r, t = 5;
    const paint = () => {
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
        const dx = x + .5 - x0, dy = y + .5 - y0;
        put(im.data, i, aura(Math.hypot(dx, dy) / r, Math.atan2(dy, dx), t, 0), x, y);
      }
      c.putImageData(im, 0, 0);
    };
    const setup = () => {
      const W = box.clientWidth, H = box.clientHeight, P = W <= 760 ? 3 : Math.max(4, Math.round(W / 400)), p = place(W, H);
      w = Math.ceil(W / P); h = Math.ceil(H / P); x0 = p.x / P; y0 = p.y / P; r = p.r / P;
      canvas.width = w; canvas.height = h; canvas.style.width = w * P + 'px'; canvas.style.height = h * P + 'px';
      im = c.createImageData(w, h); im.data.fill(255);
      paint();
    };
    setup();
    let timer;
    const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(setup, 120); });
    ro.observe(box);
    if (!still) loop(canvas, 33, dt => { t += dt; paint(); });
    return setup;
  }

  // aura que nasce da borda de uma caixa; acende quando o slide chega
  function glow(canvas, node) {
    const box = canvas.parentElement, c = canvas.getContext('2d'), C = 6; // C: raio dos cantos, em células
    let w, h, im, away, turn, fade, waves, t = 5, power = still ? 1 : 0;
    const paint = () => {
      for (let i = 0, y = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
        let l = 0;
        if (away[i] >= 1) {
          // cada trecho do contorno tem chamas de um tamanho, para o desenho não se repetir
          const a = turn[i] / waves, size = 1 + .3 * Math.sin(a * 2 + t * .22) + .22 * Math.sin(a * 5 - t * .31);
          l = aura(1 + (away[i] - 1) / size, turn[i] + .35 * Math.sin(a * 3 + 1), t, (1 - power) * 1.2) * power * fade[y];
        }
        put(im.data, i * 4, l, x, y);
      }
      c.putImageData(im, 0, 0);
    };
    const setup = () => {
      const W = box.clientWidth, H = box.clientHeight, P = W <= 760 ? 3 : Math.max(4, Math.round(W / 400));
      w = Math.ceil(W / P); h = Math.ceil(H / P);
      canvas.width = w; canvas.height = h; canvas.style.width = w * P + 'px'; canvas.style.height = h * P + 'px';
      im = c.createImageData(w, h); im.data.fill(255);
      const a = node.offsetWidth / P / 2, b = node.offsetHeight / P / 2, x0 = node.offsetLeft / P + a, y0 = node.offsetTop / P + b;
      const A = a - C, B2 = b - C, arc = C * Math.PI / 2, round = 4 * (A + B2 + arc);
      const unit = Math.min(44, Math.max(24, (h / 2 - b) * .8));
      waves = Math.max(1, Math.round(round / 300));
      away = new Float32Array(w * h); turn = new Float32Array(w * h);
      fade = Float32Array.from({ length: h }, (_, y) => Math.min(1, (Math.min(y, h - 1 - y) + 1) / 22)); // apaga antes da borda do slide
      for (let i = 0, y = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
        const dx = x + .5 - x0, dy = y + .5 - y0;
        const ex = dx - Math.max(-A, Math.min(A, dx)), ey = dy - Math.max(-B2, Math.min(B2, dy)), d = Math.hypot(ex, ey) - C;
        away[i] = d < 0 ? 0 : 1 + d / unit;
        // posição ao longo do contorno, para os raios saírem retos de cada lado
        let s;
        const k = Math.atan2(Math.abs(ey), Math.abs(ex)) / (Math.PI / 2) * arc;
        if (ex && ey) s = ex > 0 ? (ey > 0 ? B2 + k : -B2 - k) : ey > 0 ? B2 + arc * 2 + 2 * A - k : -B2 - arc * 2 - 2 * A + k;
        else if (ey) s = ey > 0 ? B2 + arc + A - dx : -B2 - arc - A + dx;
        else s = ex >= 0 ? dy : round / 2 - dy;
        turn[i] = s / round * TAU * waves;
      }
      paint();
    };
    setup();
    let timer;
    const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(setup, 120); });
    ro.observe(box); ro.observe(node);
    if (still) return;
    new MutationObserver(() => { if (!box.classList.contains('on') && power) { power = 0; paint(); } }).observe(box, { attributes: true, attributeFilter: ['class'] });
    loop(canvas, 33, dt => { t += dt; if (box.classList.contains('on')) power += (1 - power) * Math.min(1, dt * 2.6); paint(); });
  }

  // ---------- passagem entre páginas ----------
  // o buraco cresce até cobrir a tela (swallow) ou encolhe até o lugar dele (emerge)
  function tunnel(from, to, time, ease, done) {
    const W = innerWidth, H = innerHeight, P = W <= 760 ? 3 : Math.max(4, Math.round(W / 400));
    const w = Math.ceil(W / P), h = Math.ceil(H / P), node = document.createElement('canvas'), c = node.getContext('2d'), im = c.createImageData(w, h);
    node.width = w; node.height = h; node.setAttribute('aria-hidden', 'true');
    node.style.cssText = `position:fixed;left:0;top:0;z-index:20;width:${w * P}px;height:${h * P}px`;
    const mix = (k, key) => (from[key] + (to[key] - from[key]) * k) / P;
    const paint = (k, t) => {
      const x0 = mix(k, 'x'), y0 = mix(k, 'y'), r = Math.max(.5, mix(k, 'r'));
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
        const dx = x + .5 - x0, dy = y + .5 - y0, q = Math.hypot(dx, dy) / r;
        const lit = put(im.data, i, aura(q, Math.atan2(dy, dx), t, 0), x, y);
        im.data[i + 3] = q < 1 || lit ? 255 : 0; // fora da aura, a página continua visível
      }
      c.putImageData(im, 0, 0);
    };
    paint(0, 5); document.body.append(node); held = true;
    let t0;
    const frame = now => {
      t0 ??= now;
      const k = Math.min(1, (now - t0) / time);
      paint(ease(k), 5 + k * 1.5);
      if (k < 1) requestAnimationFrame(frame); else done(node);
    };
    requestAnimationFrame(frame);
  }
  const full = () => ({ x: innerWidth / 2, y: innerHeight / 2, r: Math.hypot(innerWidth, innerHeight) * .54 });
  let leaving = false;
  function swallow(url) {
    if (leaving) return;
    if (still) { location.href = url; return; }
    leaving = true;
    try { sessionStorage.setItem('tunel', '1'); } catch {}
    tunnel({ ...full(), r: 0 }, full(), 1000, k => k ** 3, node => {
      location.href = url;
      // quem volta pelo botão do navegador encontra a página como estava
      addEventListener('pageshow', () => { node.remove(); held = leaving = false; }, { once: true });
    });
  }
  function emerge(p) {
    if (!still) tunnel(full(), p, 1200, k => 1 - (1 - k) ** 3, node => { node.remove(); held = false; });
  }

  return {
    start, cover, horizon, hole, glow, swallow, emerge,
    hold: v => { held = v; },
    flare: () => { if (!still) flare = 1; },
    collapse: () => { if (!still) clock = -.6; }
  };
})();
