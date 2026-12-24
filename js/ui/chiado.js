/** Chiado de TV fora do ar: ao ligar a página e, bem curto, ao entrar no jogo. */
import { menosMovimento } from '../nucleo/dom.js';

const GRAO = 3; // tamanho de cada grão, em px
const INTERVALO = 45; // ms entre um quadro e outro

/** Preenche o canvas de ruído durante `ms` milissegundos. O sumiço gradual fica no CSS. */
export function chiar(tela, ms) {
  if (menosMovimento.matches) return;
  const w = Math.max(1, Math.ceil(tela.offsetWidth / GRAO));
  const h = Math.max(1, Math.ceil(tela.offsetHeight / GRAO));
  tela.width = w;
  tela.height = h;
  const ctx = tela.getContext('2d');
  const imagem = ctx.createImageData(w, h);
  const pontos = new Uint32Array(imagem.data.buffer);
  const fim = performance.now() + ms;
  let ultimo = 0;
  requestAnimationFrame(function quadro(agora) {
    if (agora - ultimo >= INTERVALO) {
      ultimo = agora;
      const faixa = Math.floor((agora / 5) % (h * 1.4)); // faixa clara que desce, como sinal ruim
      for (let i = 0; i < pontos.length; i++) {
        const perto = Math.abs(Math.floor(i / w) - faixa) < h * 0.06 ? 50 : 0;
        const v = Math.min(255, 20 + Math.random() * 165 + perto) | 0;
        pontos[i] = 0xff000000 | (v << 16) | (v << 8) | v;
      }
      ctx.putImageData(imagem, 0, 0);
    }
    if (agora < fim) requestAnimationFrame(quadro);
  });
}
