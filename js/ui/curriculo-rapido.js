/** Currículo em texto: leitura direta, link próprio (#curriculo) e versão para impressão/PDF. */
import { curriculo } from '../dados/curriculo.js';
import { textos } from '../dados/textos.js';
import { $, el } from '../nucleo/dom.js';
import { t, aoMudarIdioma } from '../nucleo/idioma.js';
import { linkContato } from './paineis.js';

const pagina = $('#curriculo');
let aoFecharAtual = null;

const secao = (titulo, ...conteudo) => el('section', null, el('h2', null, t(titulo)), ...conteudo);
const item = (periodo, titulo, onde, ...resto) =>
  el('article', null, el('p.quando', null, periodo), el('div', null, el('h3', null, titulo), onde && el('p.onde', null, onde), ...resto));
const lista = (itens) => el('ul', null, itens.map((i) => el('li', null, i)));

/** Itens em uma frase só: apenas a primeira letra fica maiúscula. */
const emFrase = ([primeiro, ...resto]) => `${[primeiro, ...resto.map((i) => i[0].toLowerCase() + i.slice(1))].join(', ')}.`;

function montar() {
  const { pessoa, contatos, experiencias, pesquisa, formacao, competencias, idiomas, cursos } = curriculo;
  const cv = textos.cv;
  pagina.setAttribute('aria-label', t(textos.rapido));
  pagina.replaceChildren(
    el('div.cv-barra', null,
      el('button.botao', { type: 'button', onclick: fecharCurriculo }, t(cv.jogar)),
      el('button.botao.discreto', { type: 'button', onclick: () => print() }, t(cv.imprimir))),
    el('div.cv-folha', null,
      el('header', null,
        el('img', { src: './assets/img/retrato.png', alt: '', width: 32, height: 50 }),
        el('div', null,
          el('h1', null, pessoa.nome),
          el('p.cv-titulo', null, t(pessoa.titulo)),
          el('p', null, `${t(pessoa.local)}. ${pessoa.idade} ${t(cv.anos)}.`),
          el('ul.contatos', null, contatos.map((c) => el('li', null, linkContato(c),
            c.url.startsWith('https') && el('span.so-impressao', null, c.url.replace(/^https:\/\/(www\.)?/, ''))))))),
      secao(cv.objetivo, el('p', null, t(pessoa.objetivo))),
      secao(cv.experiencia, experiencias.map((e) =>
        item(t(e.periodo), t(e.cargo), e.empresa, e.nota && el('p.nota', null, t(e.nota)), lista(t(e.atividades))))),
      secao(cv.pesquisa, item(t(pesquisa.situacao), t(pesquisa.titulo), null, el('p', null, t(pesquisa.descricao)))),
      secao(cv.formacao, formacao.map((f) =>
        item(t(f.periodo), t(f.curso), f.instituicao, f.detalhe && el('p.nota', null, t(f.detalhe))))),
      secao(textos.competencias, el('p', null, emFrase(t(competencias)))),
      secao(textos.idiomas, el('p', null, idiomas.map((i) => `${t(i.idioma)}: ${t(i.nivel).toLowerCase()}`).join('. ') + '.')),
      secao(textos.cursos, cursos.map((c) => item(c.ano, t(c.nome), c.instituicao)))));
}

export function abrirCurriculo(aoFechar) {
  aoFecharAtual = aoFechar;
  montar();
  if (!pagina.open) pagina.showModal();
  pagina.scrollTop = 0;
  if (location.hash !== '#curriculo') history.replaceState(null, '', '#curriculo');
}

export const fecharCurriculo = () => pagina.close();
export const curriculoAberto = () => pagina.open;

pagina.addEventListener('close', () => {
  history.replaceState(null, '', location.pathname + location.search);
  const fn = aoFecharAtual;
  aoFecharAtual = null;
  fn?.();
});
aoMudarIdioma(() => pagina.open && montar());

// Ctrl+P no meio do jogo também imprime o currículo.
addEventListener('beforeprint', () => pagina.open || montar());
addEventListener('afterprint', () => pagina.open || pagina.replaceChildren());
