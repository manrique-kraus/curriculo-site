/** Animação do botão Destruir: o documento desce por uma fragmentadora e sai em tiras. */
import { el } from '../nucleo/dom.js';

const DESCIDA = 1700; // ms
const QUEDA = 650;

/**
 * Troca o conteúdo de `palco` pela máquina e devolve uma promessa que termina com a animação.
 * @param {HTMLElement} palco
 * @param {HTMLElement} documento  elemento que será "destruído" (é copiado, não movido)
 */
export async function fragmentar(palco, documento) {
  const largura = documento.offsetWidth;
  const altura = documento.offsetHeight;
  const W = palco.clientWidth;
  const H = Math.min(palco.clientHeight, innerHeight - 24);
  const boca = Math.round(H * 0.56); // altura da fenda da máquina
  const escala = Math.min((boca - 12) / altura, (W * 0.72) / largura);
  const w = largura * escala;
  const h = altura * escala;
  const x = (W - w) / 2;

  const copia = () => {
    const c = documento.cloneNode(true);
    c.style.width = `${largura}px`;
    c.style.height = `${altura}px`;
    c.style.transform = `scale(${escala})`;
    return el('div.folha', null, c);
  };
  const posicionar = (no) => {
    Object.assign(no.style, { left: `${x}px`, top: '0', width: `${w}px`, height: `${h}px` });
    return no;
  };

  const inteira = posicionar(copia());
  const total = Math.max(9, Math.round(w / 26));
  const tiras = Array.from({ length: total }, (_, i) => {
    const tira = posicionar(copia());
    tira.classList.add('tira');
    tira.style.clipPath = `inset(0 ${100 - ((i + 1) * 100) / total}% 0 ${(i * 100) / total}%)`;
    tira.style.transformOrigin = `${((i + 0.5) * 100) / total}% 100%`;
    return tira;
  });
  const cima = el('div.frag-cima', null, inteira);
  const baixo = el('div.frag-baixo', null, tiras);
  const maquina = el('div.fragmentadora', null, el('i'), el('i'));
  cima.style.height = `${boca}px`;
  baixo.style.top = `${boca}px`;
  maquina.style.top = `${boca}px`;
  palco.style.height = `${H}px`;
  palco.classList.add('destruindo');
  palco.replaceChildren(cima, baixo, maquina);

  const inicio = boca - h - 8;
  const opcoes = { duration: DESCIDA, easing: 'cubic-bezier(.45, 0, .7, 1)', fill: 'both' };
  inteira.animate([{ transform: `translateY(${inicio}px)` }, { transform: `translateY(${boca + 4}px)` }], opcoes);
  maquina.animate(
    [{ transform: 'translateX(0)' }, { transform: 'translateX(-2px)' }, { transform: 'translateX(2px)' }, { transform: 'translateX(0)' }],
    { duration: 90, iterations: Math.round(DESCIDA / 90) },
  );
  // As tiras são a mesma folha, vista abaixo da fenda: por isso as coordenadas descontam `boca`.
  const quedas = tiras.map((tira, i) => {
    const abre = (i - (total - 1) / 2) * 3;
    const giro = ((i * 37) % 11) - 5;
    tira.animate(
      [{ transform: `translate(0, ${inicio - boca}px)` }, { transform: `translate(${abre}px, 4px) rotate(${giro * 0.4}deg)` }],
      opcoes,
    );
    return tira.animate(
      [
        { transform: `translate(${abre}px, 4px) rotate(${giro * 0.4}deg)` },
        { transform: `translate(${abre * 4}px, ${H + 40}px) rotate(${giro * 5}deg)` },
      ],
      { duration: QUEDA, delay: DESCIDA + ((i * 53) % 160), easing: 'cubic-bezier(.5, 0, 1, .6)', fill: 'forwards' },
    ).finished;
  });
  await Promise.all(quedas).catch(() => {}); // fechar a janela no meio cancela as animações
}
