// Pixela os títulos: cada palavra é desenhada em baixa resolução por cima do texto real,
// que continua na página para busca, seleção e leitores de tela.
const Titles = (() => {
  const FONT = '600 1px "Texturina"', LIMIT = 115;
  let ready = false;

  function draw(word, fs, cell, color, line) {
    const cv = word.lastChild, c = cv.getContext('2d', { willReadFrequently: true });
    const font = FONT.replace('1px', fs / cell + 'px');
    c.font = font;
    const text = word.dataset.text, m = c.measureText(text), pad = 3;
    const up = Math.ceil(m.fontBoundingBoxAscent), down = Math.ceil(m.fontBoundingBoxDescent);
    const w = Math.ceil(m.width) + pad * 2, h = up + down;
    cv.width = w; cv.height = h;
    c.font = font; c.fillStyle = color; c.fillText(text, pad, up);
    const im = c.getImageData(0, 0, w, h), d = im.data;
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] > LIMIT ? 255 : 0;
    c.putImageData(im, 0, 0);
    // mesma linha de base do texto real
    const base = (line - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) * cell) / 2 + m.fontBoundingBoxAscent * cell;
    cv.style.cssText = `width:${w * cell}px;height:${h * cell}px;left:${-pad * cell}px;top:${Math.round(base - up * cell)}px`;
  }

  function paint() {
    if (!ready) return;
    // o h1 usa o mesmo pixel dos h3: com pixel maior as curvas somem e parece outra fonte
    const size = fs => fs > 88 ? 4 : fs > 54 ? 3 : 2, h3 = document.querySelector('h3');
    const fine = h3 ? size(parseFloat(getComputedStyle(h3).fontSize)) : 2;
    for (const t of document.querySelectorAll('h1,h2:not(.sr),h3')) {
      if (!t.querySelector('.px')) {
        const words = t.textContent.trim().split(/\s+/);
        t.replaceChildren(...words.flatMap((text, i) => {
          const s = document.createElement('span'), cv = document.createElement('canvas');
          s.className = 'px'; s.dataset.text = text; cv.setAttribute('aria-hidden', 'true');
          s.append(text, cv);
          return i ? [' ', s] : [s];
        }));
      }
      const css = getComputedStyle(t), fs = parseFloat(css.fontSize);
      const cell = t.tagName === 'H1' ? fine : size(fs);
      for (const s of t.querySelectorAll('.px')) draw(s, fs, cell, css.color, parseFloat(css.lineHeight));
    }
  }

  document.fonts.load(FONT.replace('1px', '40px')).then(f => { ready = f.length > 0; paint(); });
  let timer;
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(paint, 100); });
  return { paint };
})();
