{
const $ = s => document.querySelector(s);

// ---------- conteúdo ----------
// sem url, o projeto fica sem o link do GitHub
const projects = [
  { name: 'Sistema de estoques', text: 'Um dos maiores projetos da Kunden Systems: reformulei e refatorei todo o sistema de estoques. As transações ficaram mais seguras e confiáveis, e o desempenho melhorou.', tech: 'PL/SQL, banco de dados Oracle', cover: 'borda', url: '' },
  { name: 'Want-Want', text: 'Aplicação web para aprender idiomas: conversa com um tutor de IA, jogo de palavras e tradução de textos. O modelo roda localmente.', tech: 'Python, FastAPI, JavaScript, Ollama', cover: 'disco', url: 'https://github.com/mart1nsch/want-want' },
  { name: 'My Brain', text: 'Meu próprio agente de IA, feito para escrever código sem custo e na minha máquina. O diário no repositório conta o que aprendi no caminho.', tech: 'Python, FastAPI, Textual, Ollama', cover: 'espiral', url: 'https://github.com/mart1nsch/my-brain' }
];
const stack = [
  { name: 'Oracle', list: ['PL/SQL', 'Forms', 'Reports', 'APEX', 'SQL Developer'] },
  { name: 'Back-end', list: ['Java', 'Node.js', 'Python com FastAPI'] },
  { name: 'Front-end', list: ['JavaScript', 'HTML', 'CSS'] },
  { name: 'IA', list: ['Agentes e modelos locais com Ollama'] },
  { name: 'Ferramentas', list: ['Git', 'Docker', 'Notion'] },
  { name: 'Processo', list: ['Scrum', 'Levantamento de requisitos', 'Validação de entregas'] }
];
// -------------------------------------------------------------------

const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

Scene.start($('#scene'));

// projetos: um slide para cada
projects.forEach((p, i) => {
  const work = el('div', { className: 'work' },
    Scene.cover(el('canvas'), p.cover),
    el('div', {}, el('p', { className: 'count', textContent: `Projeto ${i + 1} de ${projects.length}` }),
      el('h3', { textContent: p.name }), el('p', { textContent: p.text }), el('p', { className: 'tech', textContent: p.tech }),
      ...(p.url ? [el('a', { className: 'see', href: p.url, target: '_blank', rel: 'noopener' },
        'Ver o código no GitHub', el('span', { className: 'sr', textContent: ' (abre em nova guia)' }))] : [])));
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

Scene.horizon($('#horizon'));
Deck.start($('#dots'));
}
