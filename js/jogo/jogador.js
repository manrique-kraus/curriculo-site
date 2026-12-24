/** Física do personagem. Função pura sobre o objeto `jogador`: testável sem navegador. */
import { CHAO, LARGURA, INICIO_X, plataformas } from './mundo.js';

const ANDAR = 92;
const CORRER = 148;
const TEMPO_ATE_CORRER = 0.9;
const ACELERACAO = 700;
const GRAVIDADE = 760;
const PULO = -262;
const FOLGA_BORDA = 0.09; // ainda pula logo depois de sair da beirada
const FOLGA_BOTAO = 0.12; // aceita o pulo apertado um pouco antes de pousar
const MEIA_LARGURA = 5;

export const criarJogador = () => ({
  x: INICIO_X, y: CHAO, vx: 0, vy: 0,
  lado: 1, noChao: true, andando: 0, passada: 0,
  semChao: 0, querPular: 0, ignorar: null,
});

const superficieSob = (j, yAntes) => {
  let achada = null;
  for (const p of plataformas) {
    if (p === j.ignorar || j.x + MEIA_LARGURA < p.x || j.x - MEIA_LARGURA > p.x + p.w) continue;
    if (yAntes <= p.y + 0.01 && j.y >= p.y && (!achada || p.y < achada.y)) achada = p;
  }
  return achada;
};

/**
 * Avança a física em `dt` segundos.
 * @param comandos { direcao: -1|0|1, pular: segurando, pularAgora: acabou de apertar, baixo }
 * @returns {'pulo'|'pouso'|null} o que aconteceu neste passo
 */
export function moverJogador(j, comandos, dt) {
  let evento = null;
  const { direcao } = comandos;

  j.andando = direcao !== 0 && direcao === j.lado ? j.andando + dt : 0;
  if (direcao) j.lado = direcao;
  const alvo = direcao * (j.andando > TEMPO_ATE_CORRER ? CORRER : ANDAR);
  const passo = ACELERACAO * dt;
  j.vx += Math.max(-passo, Math.min(passo, alvo - j.vx));
  j.x = Math.max(12, Math.min(LARGURA - 12, j.x + j.vx * dt));
  if (j.x === 12 || j.x === LARGURA - 12) j.vx = 0;

  if (comandos.baixo && j.noChao && j.y < CHAO) {
    j.ignorar = plataformas.find((p) => p.y === j.y && j.x + MEIA_LARGURA >= p.x && j.x - MEIA_LARGURA <= p.x + p.w) ?? null;
    j.noChao = false;
    j.semChao = FOLGA_BORDA;
  }

  j.querPular = comandos.pularAgora ? FOLGA_BOTAO : Math.max(0, j.querPular - dt);
  j.semChao = j.noChao ? 0 : j.semChao + dt;
  if (j.querPular > 0 && j.semChao < FOLGA_BORDA) {
    j.vy = PULO;
    j.noChao = false;
    j.semChao = FOLGA_BORDA;
    j.querPular = 0;
    evento = 'pulo';
  }
  // Soltar o botão cedo faz um pulo mais baixo.
  if (!comandos.pular && j.vy < -120) j.vy = -120;

  const estavaNoChao = j.noChao;
  const yAntes = j.y;
  j.vy = Math.min(420, j.vy + GRAVIDADE * dt);
  j.y += j.vy * dt;
  j.noChao = false;
  if (j.vy >= 0) {
    const p = superficieSob(j, yAntes);
    if (p || j.y >= CHAO) {
      j.y = p ? p.y : CHAO;
      j.vy = 0;
      j.noChao = true;
      j.ignorar = null;
      if (!estavaNoChao) evento = 'pouso';
    }
  }

  j.passada = j.noChao && Math.abs(j.vx) > 10 ? j.passada + Math.abs(j.vx) * dt : 0;
  return evento;
}
