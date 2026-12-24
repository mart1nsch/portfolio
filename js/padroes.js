{
const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

// índice e botões de link, a partir do próprio conteúdo
const nav = $('#indice nav'), links = new Map();
for (const part of document.querySelectorAll('main section')) {
  const list = el('ul');
  for (const art of part.querySelectorAll('article')) {
    const name = art.querySelector('h3').textContent, a = el('a', { href: '#' + art.id, textContent: name });
    links.set(art, a); list.append(el('li', {}, a));
    const copy = el('button', { type: 'button', className: 'copy', textContent: 'Copiar link' });
    copy.setAttribute('aria-label', `Copiar link de ${name}`);
    copy.onclick = async () => {
      const url = location.href.split('#')[0] + '#' + art.id;
      try { await navigator.clipboard.writeText(url); copy.textContent = 'Link copiado'; }
      catch { location.hash = art.id; copy.textContent = 'Copie da barra de endereço'; }
      setTimeout(() => { copy.textContent = 'Copiar link'; }, 2000);
    };
    art.querySelector('.gist').after(copy);
  }
  nav.append(el('p', { textContent: part.querySelector('h2').textContent }), list);
}

// aberto na lateral; no celular vira um menu que fecha ao escolher
const box = $('#indice'), narrow = matchMedia('(max-width:900px)');
const shape = () => { box.open = !narrow.matches; };
narrow.addEventListener('change', shape); shape();
nav.addEventListener('click', e => { if (narrow.matches && e.target.closest('a')) box.open = false; });

// marca o padrão que está sendo lido
let current;
const spy = () => {
  const arts = [...links.keys()], end = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const now = end ? arts.at(-1) : arts.findLast(a => a.getBoundingClientRect().top < innerHeight * .35) ?? arts[0];
  if (now === current) return;
  if (current) links.get(current).removeAttribute('aria-current');
  current = now; links.get(now).setAttribute('aria-current', 'true');
  $('#aqui').textContent = links.get(now).textContent;
};
addEventListener('scroll', spy, { passive: true }); addEventListener('resize', spy); spy();

// buraco negro do topo
const canvas = $('.top canvas');
const place = (w, h) => w > 900 ? { x: w * .76, y: h * .47, r: h * .2 } : { x: w * .74, y: h * .3, r: Math.min(h * .15, w * .15) };
Scene.hole(canvas, place);

let came = false;
try { came = sessionStorage.getItem('tunel'); sessionStorage.removeItem('tunel'); } catch {}
if (came) {
  const p = place(canvas.parentElement.clientWidth, canvas.parentElement.clientHeight);
  if (scrollY < 10) Scene.emerge(p);
}
document.documentElement.classList.remove('entering');
}
