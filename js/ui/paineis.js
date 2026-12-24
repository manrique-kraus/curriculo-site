/** Conteúdo de cada lugar do jogo. Cada um é um objeto do próprio lugar, não um card. */
import { curriculo } from '../dados/curriculo.js';
import { textos } from '../dados/textos.js';
import { el, iconePixel, menosMovimento } from '../nucleo/dom.js';
import { t } from '../nucleo/idioma.js';
import { tocar } from '../nucleo/audio.js';
import { abrirJanela, ajustarJanela, datilografar, fecharJanela } from './janela.js';
import { icones } from './icones.js';
import { fragmentar } from './fragmentadora.js';

const img = (nome, alt, w, h, classe) =>
  el(`img.${classe}`, { src: `./assets/img/${nome}`, alt: t(alt), width: w, height: h });
const linhas = (itens) => el('ul', null, itens.map((i) => el('li', null, i)));
const experiencia = (id) => curriculo.experiencias.find((e) => e.id === id);

// ---------- Sobre: dossiê confidencial ----------
function montarDossie() {
  const d = textos.dossie;
  const { pessoa } = curriculo;
  const palco = el('div.dossie');

  const tarja = (n) => el('span.tarja', { 'aria-hidden': 'true' }, '█'.repeat(n));

  const abrir = () => {
    tocar('porta');
    const destruir = el('button.botao.perigo', { type: 'button', onclick: apagar }, t(d.destruir));
    const nome = el('h2', { tabindex: '-1' }, pessoa.nome);
    palco.replaceChildren(
      el('div.pasta.aberta', { 'data-aba': t(textos.lugares.sobre) },
        el('div.documento', null,
          el('div.documento-foto', null,
            img('foto-pb.webp', d.foto, 440, 572, 'foto'),
            img('clipe.svg', '', 36, 92, 'clipe')),
          el('div.documento-texto', null,
            nome,
            el('dl.ficha', null,
              el('dt', null, t(d.idade)), el('dd', null, `${pessoa.idade} ${t(d.anos)}`),
              el('dt', null, t(d.base)), el('dd', null, t(pessoa.local)),
              el('dt', { 'aria-hidden': 'true' }, 'CPF'), el('dd', { 'aria-hidden': 'true' }, tarja(8))),
            datilografar(t(pessoa.sobre)),
            destruir),
          img('digital.png', '', 32, 46, 'digital'))));
    // O foco vai para o começo do documento, não para o botão que o apaga.
    nome.focus({ preventScroll: true });
    palco.closest('.janela').scrollTop = 0;
    ajustarJanela();
  };

  /** Passa o documento na fragmentadora e volta sozinho para o jogo. */
  const apagar = async () => {
    if (!menosMovimento.matches) {
      tocar('destruir');
      palco.closest('.janela').scrollTop = 0;
      await fragmentar(palco, palco.querySelector('.documento'));
    }
    if (palco.isConnected) fecharJanela();
  };

  const campo = (nome) => el('span', null, `${t(nome)}:`);
  palco.append(
    el('div.pasta', { 'data-aba': t(textos.lugares.sobre) },
      el('div.etiqueta', null,
        el('h2', null, t(d.capa)),
        el('p.etiqueta-campos', { 'aria-hidden': 'true' }, campo(d.hora), campo(d.local), campo(d.assinatura))),
      el('div.formulario', { 'aria-hidden': 'true' }, el('b', null, t(d.original)), el('i')),
      el('span.carimbo.secreto', null, t(d.secreto)),
      el('div.carimbos', null,
        el('span.carimbo.so-voce', null, t(d.soVoce)),
        el('span.carimbo.destrua', null, t(d.destrua))),
      el('span.fecho', { 'aria-hidden': 'true' }),
      el('button.botao', { type: 'button', onclick: abrir }, t(d.ver))));
  return palco;
}

// ---------- Formação: ficha pautada ----------
const montarFormacao = () =>
  el('div.ficha-pautada', null,
    el('table', null,
      el('thead', null, el('tr', null,
        el('th', { scope: 'col' }, t(textos.colunaPeriodo)), el('th', { scope: 'col' }, t(textos.colunaCurso)))),
      el('tbody', null, curriculo.formacao.map((f) => el('tr', null,
        el('td.periodo', null, t(f.periodo)),
        el('td', null,
          el('strong', null, t(f.curso)),
          el('span', null, f.instituicao),
          f.detalhe && el('small', null, t(f.detalhe))))))));

// ---------- Setran: notificação de trânsito ----------
function montarSetran() {
  const e = experiencia('setran');
  return el('div.notificacao', null,
    el('h2', null, t(textos.lugares.setran)),
    el('dl.campos', null,
      el('div.largo', null, el('dt', null, t(textos.orgao)), el('dd', null, e.empresa)),
      el('div', null, el('dt', null, t(textos.cargo)), el('dd', null, t(e.cargo))),
      el('div', null, el('dt', null, t(textos.periodo)), el('dd', null, t(e.periodo))),
      el('div.largo', null, el('dt', null, t(textos.carga)), el('dd', null, t(e.nota)))),
    el('h3', null, t(textos.funcoes)),
    linhas(t(e.atividades)));
}

// ---------- SURG: ordem de serviço ----------
function montarSurg() {
  const e = experiencia('surg');
  return el('div.ordem', null,
    el('h2', null, t(textos.lugares.surg)),
    el('dl.campos', null,
      el('div.largo', null, el('dt', null, t(textos.cliente)), el('dd', null, e.empresa)),
      el('div', null, el('dt', null, t(textos.cargo)), el('dd', null, t(e.cargo))),
      el('div', null, el('dt', null, t(textos.periodo)), el('dd', null, t(e.periodo)))),
    el('h3', null, t(textos.servicos)),
    linhas(t(e.atividades)),
    el('span.carimbo.concluida', null, t(textos.concluida)));
}

// ---------- Habilidades: inventário ----------
const montarHabilidades = () =>
  el('div.inventario', null,
    el('h2', null, t(textos.inventario)),
    el('section.competencias-area', null, el('h3', null, t(textos.competencias)),
      el('ul.itens', null, t(curriculo.competencias).map((c) => el('li', null, c)))),
    el('section', null, el('h3', null, t(textos.idiomas)),
    el('dl.idiomas', null, curriculo.idiomas.map((i) => el('div', null,
      el('dt', null, t(i.idioma)),
      el('dd', null, t(i.nivel)))))),
    el('section.cursos-area', null, el('h3', null, t(textos.cursos)),
    el('ul.cursos', null, curriculo.cursos.map((c) => el('li', null,
      el('b', null, c.ano), el('span', null, t(c.nome), el('small', null, c.instituicao)))))));

// ---------- Contato: crachá ----------
export function linkContato(c) {
  const externo = c.url.startsWith('https');
  return el('a', { href: c.url, target: externo && '_blank', rel: externo && 'noopener noreferrer' },
    iconePixel(icones[c.tipo]), el('span.rotulo', null, c.rotulo),
    c.curto && el('span.rotulo-curto', null, c.curto),
    externo && el('span.so-leitor', null, ` ${t(textos.novaAba)}`));
}

const montarContato = () => {
  const email = curriculo.contatos.find((c) => c.tipo === 'email').rotulo;
  const copiar = async () => {
    tocar('clique');
    try {
      await navigator.clipboard.writeText(email);
      copia.textContent = t(textos.copiado);
    } catch {
      copia.textContent = email;
    }
  };
  const copia = el('button.botao.discreto', { type: 'button', 'aria-live': 'polite', onclick: copiar }, t(textos.copiarEmail));
  return el('div.cracha-area', null,
    img('cordao.webp', '', 260, 311, 'cordao'),
    el('div.cracha', null,
      el('div.cracha-frente', null,
        el('h2', null, t(textos.contatoTitulo)),
        img('foto-cracha.webp', textos.dossie.foto, 240, 240, 'retrato'),
        el('p.cracha-nome', null, curriculo.pessoa.nome),
        el('p', null, t(curriculo.pessoa.titulo))),
      el('div.cracha-verso', null,
        el('ul.contatos', null, curriculo.contatos.map((c) => el('li', null, linkContato(c)))),
        el('div.cracha-acoes', null, copia,
          el('button.botao.discreto', { type: 'button', onclick: () => { tocar('clique'); abrirPainel('creditos'); } }, t(textos.creditos))))));
};

// ---------- Créditos: tudo de uma vez, sem rolar ----------
let irParaInicio;
/** Registra o que o botão "Voltar para o início" faz. */
export const aoPedirInicio = (fn) => { irParaInicio = fn; };
const montarCreditos = () =>
  el('div.creditos', null,
    el('h2', null, t(textos.creditos)),
    el('dl', null, textos.creditosLista.map((c) => el('div', null, el('dt', null, t(c)), el('dd', null, curriculo.pessoa.nome)))),
    el('p.fim', null, t(textos.fim)),
    el('button.botao', { type: 'button', onclick: () => { tocar('clique'); fecharJanela(irParaInicio); } }, t(textos.inicio)));

const PAINEIS = {
  sobre: { classe: 'janela-dossie', titulo: textos.lugares.sobre, montar: montarDossie },
  formacao: { classe: 'janela-papel', titulo: textos.lugares.formacao, montar: montarFormacao },
  setran: { classe: 'janela-papel', titulo: textos.lugares.setran, montar: montarSetran },
  surg: { classe: 'janela-papel', titulo: textos.lugares.surg, montar: montarSurg },
  habilidades: { classe: 'janela-inventario', titulo: textos.lugares.habilidades, montar: montarHabilidades },
  contato: { classe: 'janela-cracha', titulo: textos.lugares.contato, montar: montarContato },
  creditos: { classe: 'janela-creditos', titulo: textos.creditos, montar: montarCreditos },
};

export const abrirPainel = (id, aoFechar) => abrirJanela(PAINEIS[id], aoFechar);
