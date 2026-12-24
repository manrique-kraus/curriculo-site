/** Ponto de entrada: liga a interface ao jogo. */
import { textos } from './dados/textos.js';
import { celulas, multa, RADAR_LIMITE } from './jogo/mundo.js';
import { criarJogo } from './jogo/jogo.js';
import { $, iconePixel, menosMovimento, portatil } from './nucleo/dom.js';
import { aplicarIdioma, aoMudarIdioma, mudarIdioma, t } from './nucleo/idioma.js';
import { estado, salvar } from './nucleo/estado.js';
import { ligarAcao, ligarTeclado, ligarToque } from './nucleo/entrada.js';
import { tocar, tocarChiado } from './nucleo/audio.js';
import { avisar, atualizarAviso, atualizarJanela, janelaAberta } from './ui/janela.js';
import { abrirPainel, aoPedirInicio } from './ui/paineis.js';
import { chiar } from './ui/chiado.js';
import { abrirCurriculo, curriculoAberto, fecharCurriculo } from './ui/curriculo-rapido.js';
import { icones } from './ui/icones.js';
import { fugirDoPonteiro } from './ui/sair.js';

const corpo = document.body;
const tela = $('#tela');
const botaoAcao = $('#interagir');
const contador = $('#contador');
const carregando = $('#carregando');
const chiado = $('#chiado');
let alvo = null;

const jogo = criarJogo($('#jogo'), {
  aoComecar: comecar,
  aoAproximar(id) {
    alvo = id;
    mostrarAcao();
  },
  aoEntrar: entrar,
  aoEmbarcar() {
    // O personagem foi embora, de nave ou a pé: depois dos créditos, volta tudo para a tela inicial.
    entrar('creditos', voltarAoInicio);
  },
  aoColetar(total) {
    mostrarContador();
    if (total === celulas.length) avisar(textos.todasCelulas, 6000);
  },
  aoMultar(v) {
    const preencher = (texto, valor) => texto.replace('{v}', v).replace('{limite}', RADAR_LIMITE).replace('{multa}', valor);
    const valor = multa(v).toFixed(2);
    avisar({ pt: preencher(textos.radar.pt, valor.replace('.', ',')), en: preencher(textos.radar.en, valor) }, 6000);
  },
  aoSeguir: () => avisar(portatil.matches ? textos.carameloToque : textos.caramelo, 6000),
});

// ---------- HUD ----------
function mostrarAcao() {
  botaoAcao.hidden = !alvo;
  if (alvo) {
    botaoAcao.textContent = `${t(textos.entrar)}: ${t(textos.lugares[alvo])}`;
  }
}

function mostrarContador() {
  $('#contador-numero').textContent = `${estado.celulas.length}/${celulas.length}`;
  contador.setAttribute('aria-label', `${t(textos.celulas)}: ${estado.celulas.length}/${celulas.length}`);
}

// ---------- Navegação ----------
const espera = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

/** Iniciar: barra de carregamento, um chiado curto e a rua. */
async function iniciar() {
  if (corpo.dataset.modo !== 'titulo') return;
  corpo.dataset.modo = 'carregando';
  titulo.classList.add('vista'); // na volta, o menu aparece na hora, sem repetir a entrada
  tocar('clique');
  carregando.hidden = false;
  await espera(menosMovimento.matches ? 300 : 1500);
  carregando.hidden = true;
  if (jogo.modo !== 'titulo') { // abriram o currículo rápido pelo link no meio do caminho
    corpo.dataset.modo = 'titulo';
    return;
  }
  if (!menosMovimento.matches) {
    chiado.classList.replace('inicial', 'breve') || chiado.classList.add('breve');
    chiar(chiado, 420);
    chiado.addEventListener('animationend', () => chiado.classList.remove('breve'), { once: true });
  }
  tocarChiado(0.4);
  jogo.comecar();
}

function comecar() {
  corpo.dataset.modo = 'jogo';
  tela.focus({ preventScroll: true });
  avisar(textos.dicaInicial, 6000);
}

function voltarAoInicio() {
  jogo.voltarAoTitulo();
  corpo.dataset.modo = 'titulo';
  sair.repor();
  escolhida = 0;
  opcoes.forEach((b) => b.classList.remove('escolhida'));
  marcarNoPortatil();
  tela.focus({ preventScroll: true });
}
aoPedirInicio(voltarAoInicio);

function retomar() {
  if (janelaAberta() || curriculoAberto()) return;
  jogo.continuar();
  tela.focus({ preventScroll: true });
}

function entrar(id, aoFechar = retomar) {
  jogo.pausar();
  tocar('porta');
  abrirPainel(id, aoFechar);
}

function curriculoRapido() {
  tocar('clique');
  jogo.pausar();
  abrirCurriculo(retomar);
}

// ---------- Menu da tela inicial ----------
const titulo = $('.titulo');
const opcoes = [...titulo.querySelectorAll('.botao:not(#sair)')];
let escolhida = 0;

function escolher(i) {
  escolhida = (i + opcoes.length) % opcoes.length;
  opcoes.forEach((b, n) => b.classList.toggle('escolhida', n === escolhida));
}
titulo.addEventListener('focusin', (e) => opcoes.includes(e.target) && escolher(opcoes.indexOf(e.target)));
// No portátil, a escolha já aparece marcada.
const marcarNoPortatil = () => portatil.matches && escolher(escolhida);
marcarNoPortatil();
portatil.addEventListener('change', marcarNoPortatil);

/** Direções e pulo passam por aqui antes de mexer no personagem. */
function antesDeMover(nome) {
  if (corpo.dataset.modo === 'titulo') {
    if (nome === 'pular') agir();
    else {
      const marcada = opcoes[escolhida].classList.contains('escolhida');
      // A primeira seta para baixo sem nada marcado só mostra onde está a escolha.
      if (marcada) escolher(escolhida + (nome === 'baixo' || nome === 'direita' ? 1 : -1));
      opcoes[escolhida].focus({ preventScroll: true });
    }
    return true;
  }
  // Seta para cima: na frente de uma porta entra; fora dali, pula.
  if (nome !== 'cima' || !alvo || jogo.modo !== 'jogando') return false;
  jogo.interagir();
  return true;
}

/** Botão de ação (Espaço, Enter, B): confirma a opção na tela inicial e interage durante o jogo. */
const agir = () => (corpo.dataset.modo === 'titulo' ? opcoes[escolhida].click() : jogo.interagir());

$('#iniciar').addEventListener('click', iniciar);
botaoAcao.addEventListener('click', () => jogo.interagir());
for (const b of document.querySelectorAll('[data-curriculo]')) b.addEventListener('click', curriculoRapido);
const sair = fugirDoPonteiro($('#sair'), tela);

// ---------- Chaves da TV ----------
for (const lugar of document.querySelectorAll('[data-icone]')) lugar.append(iconePixel(icones[lugar.dataset.icone]));
const chaveSom = $('#som');
const chaveIdioma = $('#idioma');
chaveSom.checked = estado.som;
chaveIdioma.checked = estado.idioma === 'pt';
chaveSom.addEventListener('change', () => {
  estado.som = chaveSom.checked;
  salvar();
  tocar('clique');
});
chaveIdioma.addEventListener('change', () => {
  tocar('clique');
  mudarIdioma(chaveIdioma.checked ? 'pt' : 'en');
});
aoMudarIdioma(() => {
  chaveIdioma.checked = estado.idioma === 'pt';
  atualizarAviso();
  mostrarAcao();
  mostrarContador();
  atualizarJanela();
  jogo.redesenhar();
});

// ---------- Controles ----------
ligarTeclado(() => jogo.modo !== 'pausado' && !janelaAberta() && !curriculoAberto(), {
  Space: agir,
  Enter: agir,
}, antesDeMover);
ligarToque($('#controles'));
ligarAcao($('#acao'), agir);

for (const chave of [chaveSom, chaveIdioma]) {
  // Com o mouse, devolve o foco ao jogo; senão Espaço viraria a chave em vez de pular.
  chave.addEventListener('click', (e) => e.detail && tela.focus({ preventScroll: true }));
}

aplicarIdioma();
chiar(chiado, 2200);
mostrarContador();
// O link direto …/#curriculo abre o texto; recarregar a página (F5) sempre volta à tela inicial.
const recarregou = performance.getEntriesByType('navigation')[0]?.type === 'reload';
if (location.hash === '#curriculo') {
  if (recarregou) history.replaceState(null, '', location.pathname + location.search);
  else curriculoRapido();
}
addEventListener('hashchange', () => {
  const pedido = location.hash === '#curriculo';
  if (pedido && !curriculoAberto()) curriculoRapido();
  if (!pedido && curriculoAberto()) fecharCurriculo(); // botão Voltar do navegador
});

// Acesso somente para os testes automatizados (tests/navegador.mjs).
globalThis.__jogo = jogo;
