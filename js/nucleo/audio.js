import { estado } from './estado.js';

/**
 * Efeitos sonoros sintetizados: nenhum arquivo de áudio para baixar.
 * Cada efeito é uma lista de notas [onda, freq. inicial, freq. final, início, duração, volume].
 */
const EFEITOS = {
  clique: [['square', 520, 340, 0, 0.05, 0.1]],
  passo: [['triangle', 150, 90, 0, 0.035, 0.05]],
  pulo: [['square', 210, 470, 0, 0.13, 0.05]],
  celula: [['square', 660, 660, 0, 0.06, 0.07], ['square', 990, 990, 0.06, 0.13, 0.07]],
  porta: [['triangle', 240, 380, 0, 0.12, 0.14], ['triangle', 380, 520, 0.08, 0.14, 0.1]],
  viagem: [['sawtooth', 90, 620, 0, 0.32, 0.045]],
  // motor da fragmentadora: dois zumbidos desafinados que perdem força no fim
  destruir: [['sawtooth', 74, 58, 0, 1.9, 0.08], ['square', 151, 112, 0, 1.9, 0.03]],
  carinho: [['triangle', 523, 659, 0, 0.12, 0.09], ['triangle', 659, 880, 0.16, 0.18, 0.09]],
  fuga: [['square', 300, 620, 0, 0.07, 0.03]],
  radar: [['square', 1200, 1200, 0, 0.05, 0.06], ['square', 1200, 1200, 0.09, 0.05, 0.06]],
  final: [['square', 392, 392, 0, 0.12, 0.06], ['square', 523, 523, 0.12, 0.12, 0.06], ['square', 659, 659, 0.24, 0.12, 0.06], ['square', 784, 784, 0.36, 0.3, 0.06]],
};

let contexto = null;

/** Contexto de áudio pronto para uso, ou null se o som está desligado ou ainda não foi liberado. */
function ligado() {
  if (!estado.som) return null;
  // O navegador só libera áudio após um gesto; antes disso não vale criar o contexto.
  if (!contexto) {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
    if (!globalThis.AudioContext) return null;
    contexto = new AudioContext();
  }
  // No iPhone, uma ligação deixa o estado em "interrupted", e não em "suspended".
  if (contexto.state !== 'running') contexto.resume().catch(() => {});
  return contexto;
}

/** Chiado de TV: ruído branco filtrado que some no fim. */
export function tocarChiado(segundos) {
  if (!ligado()) return;
  const amostras = contexto.createBuffer(1, Math.ceil(contexto.sampleRate * segundos), contexto.sampleRate);
  const canal = amostras.getChannelData(0);
  for (let i = 0; i < canal.length; i++) canal[i] = Math.random() * 2 - 1;
  const fonte = contexto.createBufferSource();
  const filtro = contexto.createBiquadFilter();
  const ganho = contexto.createGain();
  const agora = contexto.currentTime;
  fonte.buffer = amostras;
  filtro.type = 'highpass';
  filtro.frequency.value = 1400;
  ganho.gain.setValueAtTime(0.045, agora);
  ganho.gain.exponentialRampToValueAtTime(0.0001, agora + segundos);
  fonte.connect(filtro).connect(ganho).connect(contexto.destination);
  fonte.start(agora);
}

export function tocar(nome) {
  if (!ligado()) return;
  const agora = contexto.currentTime;
  for (const [onda, de, ate, inicio, duracao, volume] of EFEITOS[nome]) {
    const oscilador = contexto.createOscillator();
    const ganho = contexto.createGain();
    const comeco = agora + inicio;
    oscilador.type = onda;
    oscilador.frequency.setValueAtTime(de, comeco);
    oscilador.frequency.exponentialRampToValueAtTime(ate, comeco + duracao);
    ganho.gain.setValueAtTime(volume, comeco);
    ganho.gain.exponentialRampToValueAtTime(0.0001, comeco + duracao);
    oscilador.connect(ganho).connect(contexto.destination);
    oscilador.start(comeco);
    oscilador.stop(comeco + duracao);
  }
}
