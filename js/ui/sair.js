/** Botão Sair: nunca deixa ser clicado. Pula para longe sempre que o ponteiro chega perto. */
import { tocar } from '../nucleo/audio.js';

const PERTO = 56; // distância, em px, em que ele se assusta
const MARGEM = 24;

/** Distância de um ponto até a borda de um retângulo (0 = dentro). */
const distancia = (x, y, c) => Math.hypot(Math.max(c.left - x, 0, x - c.right), Math.max(c.top - y, 0, y - c.bottom));
const encosta = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

export function fugirDoPonteiro(botao, area) {
  let dx = 0;
  let dy = 0;

  const repor = () => {
    dx = dy = 0;
    botao.style.transform = '';
  };

  /** Posição de repouso no destino, sem depender da transição em andamento. */
  const casa = () => {
    const a = area.getBoundingClientRect();
    return { left: a.left + area.clientLeft + botao.offsetLeft, top: a.top + area.clientTop + botao.offsetTop, w: botao.offsetWidth, h: botao.offsetHeight, a };
  };

  function fugir(x, y) {
    const { left, top, w, h, a } = casa();
    if (!w) return;
    const agora = { left: left + dx, top: top + dy, right: left + dx + w, bottom: top + dy + h };
    // Vale tanto o destino quanto onde ele aparece no meio do pulo.
    if (Math.min(distancia(x, y, agora), distancia(x, y, botao.getBoundingClientRect())) > PERTO) return;
    // Já está indo para um lugar longe do ponteiro: segue com calma, sem trocar de rumo.
    if (botao.getAnimations().length && distancia(x, y, agora) > PERTO) return;
    const ocupados = [...area.querySelectorAll('.titulo > :not(#sair)')].map((e) => e.getBoundingClientRect());
    let melhor = null;
    for (let i = 0; i < 24; i++) {
      const l = a.left + MARGEM + Math.random() * (a.width - w - MARGEM * 2);
      const tp = a.top + MARGEM + Math.random() * (a.height - h - MARGEM * 2);
      const c = { left: l, top: tp, right: l + w, bottom: tp + h };
      const nota = Math.min(distancia(x, y, c), 160) + Math.random() * 40 - Math.hypot(l - agora.left, tp - agora.top) * 0.3 - (ocupados.some((o) => encosta(o, c)) ? 400 : 0);
      if (!melhor || nota > melhor.nota) melhor = { c, nota };
    }
    dx = melhor.c.left - left;
    dy = melhor.c.top - top;
    botao.style.transform = `translate(${Math.round(dx)}px, ${Math.round(dy)}px)`;
    tocar('fuga');
  }

  for (const tipo of ['pointermove', 'pointerdown']) addEventListener(tipo, (e) => fugir(e.clientX, e.clientY));
  addEventListener('resize', repor);
  return { repor };
}
