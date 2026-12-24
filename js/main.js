{
const $ = s => document.querySelector(s);

// ---------- conteúdo de exemplo: troque pelos dados reais ----------
const projects = [
  { name: 'Primeiro projeto', text: 'Uma frase sobre o problema e outra sobre o que mudou depois da entrega.', tech: 'Tecnologias usadas', cover: 'borda', url: '' },
  { name: 'Segundo projeto', text: 'O trabalho que melhor mostra como você pensa. Conte a decisão mais difícil.', tech: 'Tecnologias usadas', cover: 'disco', url: '' },
  { name: 'Terceiro projeto', text: 'Pode ser algo pessoal, feito só porque você quis que existisse.', tech: 'Tecnologias usadas', cover: 'espiral', url: '' }
];
const stack = [
  { name: 'Front-end', list: ['Linguagens e frameworks de interface', 'CSS e animação'] },
  { name: 'Back-end', list: ['Linguagens de servidor', 'APIs e integrações'] },
  { name: 'Dados', list: ['Bancos de dados', 'Modelagem e consultas'] },
  { name: 'Deploy', list: ['Integração contínua', 'Nuvem e contêineres'] },
  { name: 'Testes', list: ['Testes automatizados', 'Revisão de código'] },
  { name: 'IA', list: ['Ferramentas de IA', 'Automação'] }
];
const commands = {
  '/projetos': () => go('#projetos', 'Abrindo os projetos.'),
  '/stack': () => go('#stack', 'Abrindo a stack.'),
  '/padroes': () => { setTimeout(() => Scene.swallow('padroes/'), 420); return 'Indo para o outro lado.'; },
  '/contato': () => go('#contato', 'Pode falar.'),
  '/colapso': () => { Scene.collapse(); return 'Lá vai tudo de novo.'; }
};
// -------------------------------------------------------------------

const go = (id, msg) => { setTimeout(() => Deck.go(id), 420); return msg; };
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

Scene.start($('#scene'));

// projetos: um slide para cada; sem url, o cartão não vira link
projects.forEach((p, i) => {
  const work = el(p.url ? 'a' : 'div', { className: 'work' },
    Scene.cover(el('canvas'), p.cover),
    el('div', {}, el('p', { className: 'count', textContent: `Projeto ${i + 1} de ${projects.length} (exemplo)` }),
      el('h3', { textContent: p.name }), el('p', { textContent: p.text }), el('p', { className: 'tech', textContent: p.tech })));
  if (p.url) work.href = p.url;
  const slide = el('article', { className: 'hall slide', id: i ? `projeto-${i + 1}` : 'projetos' }, el('div', { className: 'wrap' }, work));
  slide.dataset.name = p.name;
  $('#works').append(slide);
});

// stack: a resposta de um comando; as linhas entram em sequência
$('#areas').append(...stack.map(a => el('li', {}, el('strong', { textContent: a.name }), el('span', { textContent: a.list.join(', ') }))));
document.querySelectorAll('.terminal :is(.ask,h2,li)').forEach((n, i) => n.style.setProperty('--i', i));
Scene.glow($('#stack canvas'), $('.terminal'));

// a página de padrões abre pelo buraco negro; com Cmd ou Ctrl, em outra aba, como qualquer link
$('#padroes').addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault(); Scene.swallow(e.currentTarget.href);
});

// prompt
const plain = s => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); // "/padrões" também vale
const input = $('#cmd'), reply = $('#reply');
const run = raw => {
  let c = plain(raw);
  if (!c) c = input.placeholder;
  if (c[0] !== '/') c = '/' + c;
  const key = commands[c] ? c : Object.keys(commands).find(k => c.length > 1 && k.startsWith(c));
  Scene.flare();
  reply.textContent = key ? commands[key]() : `"${raw.trim()}" não é um comando daqui. Tente /projetos.`;
  input.value = ''; hint();
};
const hint = () => {
  const v = plain(input.value).replace(/^\//, '');
  for (const b of $('#cmds').children) {
    const hit = b.textContent.slice(1).startsWith(v);
    b.className = !v ? '' : hit ? 'hit' : 'miss';
  }
};
for (const k of Object.keys(commands)) $('#cmds').append(el('button', { type: 'button', textContent: k, onclick: () => run(k) }));
input.addEventListener('input', hint);
input.addEventListener('keydown', e => {
  if (e.key !== 'Tab' || e.shiftKey || !input.value) return;
  const hit = $('#cmds .hit');
  if (hit && hit.textContent !== input.value) { e.preventDefault(); input.value = hit.textContent; hint(); }
});
$('#prompt').addEventListener('submit', e => { e.preventDefault(); run(input.value); });

Scene.horizon($('#horizon'));
Deck.start($('#dots'));
}
