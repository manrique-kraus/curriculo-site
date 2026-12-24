/** Junta teclado e botões de toque em um só lugar. O jogo só lê `teclas`. */
export const teclas = { esquerda: false, direita: false, baixo: false, pular: false, pularAgora: false };

const MAPA = {
  ArrowLeft: 'esquerda', KeyA: 'esquerda',
  ArrowRight: 'direita', KeyD: 'direita',
  ArrowDown: 'baixo', KeyS: 'baixo',
  ArrowUp: 'cima', KeyW: 'pular',
};
/** "cima" só vira pulo quando não há menu para percorrer nem porta para entrar. */
const comando = (nome) => (nome === 'cima' ? 'pular' : nome);

const pressionadas = new Set(); // códigos de tecla: seta e letra podem mandar o mesmo comando
const dedos = new Map(); // dedo -> botão na tela

export function soltarTudo() {
  for (const nome of Object.keys(teclas)) teclas[nome] = false;
  for (const botao of dedos.values()) botao.classList.remove('apertado');
  pressionadas.clear();
  dedos.clear();
}

let interceptar = () => false;

function apertar(nomeDaTecla) {
  if (interceptar(nomeDaTecla)) return;
  const nome = comando(nomeDaTecla);
  if (nome === 'pular' && !teclas.pular) teclas.pularAgora = true;
  teclas[nome] = true;
}

/**
 * @param {() => boolean} jogando  o jogo está recebendo comandos?
 * @param {Record<string, () => void>} atalhos  ações por código de tecla
 * @param {(nome: string) => boolean} antesDeMover  recebe cada direção ou pulo (teclado ou toque)
 *   e devolve true se já cuidou dele, por exemplo escolhendo um botão da tela inicial
 */
export function ligarTeclado(jogando, atalhos, antesDeMover) {
  interceptar = antesDeMover;
  addEventListener('keydown', (e) => {
    // Enter ou Espaço segurado abriria uma janela e a repetição acionaria o botão em foco nela.
    if (e.repeat && (e.code === 'Enter' || e.code === 'Space') && e.target instanceof Element && e.target.closest('button')) e.preventDefault();
    if (!jogando() || e.ctrlKey || e.metaKey || e.altKey) return;
    // Espaço e Enter continuam acionando o botão que estiver em foco.
    const emBotao = e.target instanceof Element && e.target.closest('button, a, input');
    if (emBotao && (e.code === 'Space' || e.code === 'Enter')) return;
    if (MAPA[e.code]) {
      e.preventDefault();
      if (e.repeat && pressionadas.has(e.code)) return;
      pressionadas.add(e.code);
      apertar(MAPA[e.code]);
    } else if (atalhos[e.code]) {
      e.preventDefault();
      if (!e.repeat) atalhos[e.code]();
    }
  });
  addEventListener('keyup', (e) => {
    if (!pressionadas.delete(e.code)) return;
    const nome = comando(MAPA[e.code]);
    teclas[nome] = [...pressionadas].some((codigo) => comando(MAPA[codigo]) === nome);
  });
  addEventListener('blur', soltarTudo);
}

/** Botões na tela com data-tecla. Dá para deslizar o dedo de uma seta para a outra. */
export function ligarToque(raiz) {
  const mudar = (id, botao) => {
    const antes = dedos.get(id);
    if (antes === botao) return;
    if (antes) {
      dedos.delete(id);
      if (![...dedos.values()].includes(antes)) {
        teclas[comando(antes.dataset.tecla)] = false;
        antes.classList.remove('apertado');
      }
    }
    if (botao) {
      dedos.set(id, botao);
      botao.classList.add('apertado');
      apertar(botao.dataset.tecla);
    }
  };
  raiz.addEventListener('pointerdown', (e) => {
    const botao = e.target.closest('[data-tecla]');
    if (!botao) return;
    e.preventDefault();
    if (botao.hasPointerCapture(e.pointerId)) botao.releasePointerCapture(e.pointerId);
    mudar(e.pointerId, botao);
  });
  addEventListener('pointermove', (e) => {
    if (!dedos.has(e.pointerId)) return;
    mudar(e.pointerId, document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-tecla]') ?? dedos.get(e.pointerId));
  });
  for (const fim of ['pointerup', 'pointercancel']) addEventListener(fim, (e) => mudar(e.pointerId, null));
  // Acionamento sem ponteiro (leitor de tela, Enter): um toque curto ou alguns passos.
  raiz.addEventListener('click', (e) => {
    const nome = e.target.closest('[data-tecla]')?.dataset.tecla;
    if (!nome || e.detail) return;
    apertar(nome);
    setTimeout(() => { teclas[comando(nome)] = false; }, 450);
  });
  // Sem isto, o toque que abre uma janela ainda "clicaria" no que aparecesse embaixo do dedo.
  raiz.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  raiz.addEventListener('contextmenu', (e) => e.preventDefault());
}

/**
 * Botão de ação na tela. Age ao soltar o dedo, e não no "click", que o navegador
 * não dispara enquanto outro dedo segura uma seta.
 */
export function ligarAcao(botao, agir) {
  let dedo = null;
  botao.addEventListener('pointerdown', (e) => { dedo = e.pointerId; });
  botao.addEventListener('pointercancel', () => { dedo = null; });
  botao.addEventListener('pointerup', (e) => {
    if (e.pointerId !== dedo) return;
    dedo = null;
    if (botao.contains(document.elementFromPoint(e.clientX, e.clientY))) agir();
  });
  botao.addEventListener('click', (e) => { if (!e.detail) agir(); }); // teclado e leitor de tela
}
