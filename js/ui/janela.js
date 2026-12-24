import { $, el, menosMovimento } from '../nucleo/dom.js';
import { t } from '../nucleo/idioma.js';
import { tocar } from '../nucleo/audio.js';

/**
 * Janela única do site, sobre o <dialog> nativo: o navegador cuida de foco,
 * tecla Esc e do bloqueio do resto da página.
 */
const janela = $('#janela');
const corpo = $('#janela-corpo');
const ZOOM_MINIMO = 0.62;
let montagem = null;
let aoFecharAtual = null;

/**
 * @param {{ classe: string, titulo: string|object, montar: (fechar) => Node|Node[] }} conteudo
 *   `titulo` é o nome lido por leitores de tela.
 */
export function abrirJanela(conteudo, aoFechar) {
  montagem = conteudo;
  if (aoFechar) aoFecharAtual = aoFechar;
  desenhar();
  if (!janela.open) {
    janela.showModal();
    janela.focus(); // senão o navegador destaca o botão de fechar
  }
  // Ao trocar de painel, o botão em foco some; o foco volta para a janela.
  else if (!janela.contains(document.activeElement)) janela.focus();
  janela.scrollTop = 0;
  ajustarJanela();
}

/** Encolhe o conteúdo só o necessário para caber na tela sem rolar. */
export function ajustarJanela() {
  if (!janela.open) return;
  corpo.style.zoom = '';
  janela.style.overflow = '';
  // O crachá já se dimensiona pela altura da tela e entra balançando, o que falsearia a medida.
  if (janela.classList.contains('janela-cracha')) return;
  const cabe = () => janela.scrollHeight <= janela.clientHeight; // 1 px a mais já mostra a barra de rolagem
  // Cabendo, desliga a rolagem: frações de pixel do zoom do navegador ainda mostrariam a barra.
  const travar = () => { janela.style.overflow = 'hidden'; };
  if (cabe()) return travar();
  let baixo = ZOOM_MINIMO; // menor que isso não dá para ler: aí é melhor rolar
  let alto = 1;
  for (let i = 0; i < 7; i++) {
    const meio = (baixo + alto) / 2;
    corpo.style.zoom = meio;
    if (cabe()) baixo = meio;
    else alto = meio;
  }
  corpo.style.zoom = baixo;
  if (cabe()) travar();
}
addEventListener('resize', ajustarJanela);
document.fonts.addEventListener('loadingdone', ajustarJanela); // a letra definitiva pode ocupar mais espaço

function desenhar() {
  janela.className = `janela ${montagem.classe}`;
  janela.setAttribute('aria-label', t(montagem.titulo));
  corpo.replaceChildren(...[montagem.montar()].flat());
}

/** `depois`, se vier, substitui o que aconteceria ao fechar. */
export function fecharJanela(depois) {
  if (depois) aoFecharAtual = depois;
  janela.close();
}
export const janelaAberta = () => janela.open;

/** Refaz o conteúdo aberto, por exemplo ao trocar o idioma. */
export function atualizarJanela() {
  if (!janela.open) return;
  desenhar();
  ajustarJanela();
}

$('#janela-fechar').addEventListener('click', () => {
  tocar('clique');
  fecharJanela();
});
// Clique fora fecha, mas só se começou fora: soltar uma seleção de texto não conta.
let comecouFora = false;
janela.addEventListener('pointerdown', (e) => { comecouFora = e.target === janela; });
janela.addEventListener('click', (e) => {
  if (e.target === janela && comecouFora) fecharJanela();
});
janela.addEventListener('close', () => {
  corpo.replaceChildren();
  montagem = null;
  const fn = aoFecharAtual;
  aoFecharAtual = null;
  fn?.();
});

const aviso = $('#aviso');
let relogio = 0;
let textoAviso = '';

export function atualizarAviso() {
  aviso.textContent = t(textoAviso);
}

/** Mensagem curta no rodapé da tela, anunciada por leitores de tela. */
export function avisar(texto, ms = 4200) {
  clearTimeout(relogio);
  textoAviso = texto;
  atualizarAviso();
  aviso.classList.add('visivel');
  relogio = setTimeout(() => {
    aviso.classList.remove('visivel');
    textoAviso = '';
    atualizarAviso();
  }, ms);
}

/** Escreve o texto como máquina de escrever; leitores de tela recebem tudo de uma vez. */
export function datilografar(texto) {
  if (menosMovimento.matches) return el('p', null, texto);
  const visivel = el('span', { 'aria-hidden': 'true' });
  const resto = el('span.invisivel', { 'aria-hidden': 'true' }, texto); // reserva o espaço: nada pula
  const p = el('p.datilografia', null, el('span.so-leitor', null, texto), visivel, resto);
  const inicio = performance.now();
  requestAnimationFrame(function passo(agora) {
    if (inicio && !p.isConnected && agora - inicio > 500) return;
    const n = Math.min(texto.length, Math.max(0, Math.floor((agora - inicio) / 14)));
    visivel.textContent = texto.slice(0, n);
    resto.textContent = texto.slice(n);
    if (n < texto.length) requestAnimationFrame(passo);
  });
  return p;
}

