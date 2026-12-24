/**
 * Desenho do cenário parado. Cada trecho é pintado uma única vez em um canvas
 * próprio e depois só copiado para a tela, o que mantém o quadro barato.
 */
import { CHAO, LARGURA, plataformas, RADAR_X } from './mundo.js';
import { t } from '../nucleo/idioma.js';
import { textos } from '../dados/textos.js';

/** Cores da noite: a rampa de azuis é a do site original. */
export const COR = {
  preto: '#05060f', noite: '#070b24', marinho: '#0a1440', azul: '#023e8a', medio: '#0078b1',
  ciano: '#00b4d8', gelo: '#90e0ef', branco: '#e6f4f8',
  luz: '#ffd27a', luzFraca: '#c98f3e', papel: '#c69c6d',
  tijolo: '#5b3140', tijoloEsc: '#43232f', concreto: '#3a4463', concretoEsc: '#2a3250', concretoClaro: '#56628a',
  metal: '#7d8aa8', metalEsc: '#4b5674', madeira: '#6b4630', madeiraEsc: '#4a2f22',
  mato: '#14483f', matoEsc: '#0d3032', vermelho: '#e4574c', amarelo: '#f2c14e', verde: '#4cc38a',
};

export const FONTE = '8px "Press Start 2P", monospace';
const TRECHO = 320;
const ALTO = CHAO + 60;

/** Gerador pseudoaleatório com semente: o cenário sai igual em toda visita. */
function sorteio(semente) {
  let s = semente;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function criarTela(w, h) {
  const tela = document.createElement('canvas');
  tela.width = w;
  tela.height = h;
  // Telas minúsculas: em memória comum saem mais baratas do que na placa de vídeo.
  return [tela, tela.getContext('2d', { willReadFrequently: true })];
}

/** Araucária, o pinheiro do Paraná: tronco reto e galhos em forma de taça. */
function araucaria(r, x, base, alto, tronco, folha) {
  r(x, base - alto, 2, alto, tronco);
  const copa = Math.round(alto * 0.42);
  for (let i = 0; i < 4; i++) {
    const y = base - alto + Math.round((copa / 4) * i);
    const alcance = Math.round((alto / 5) * (1 - i * 0.14));
    r(x - alcance, y, alcance * 2 + 2, 2, folha);
    r(x - alcance - 2, y - 2, 5, 3, folha);
    r(x + alcance - 1, y - 2, 5, 3, folha);
    r(x - Math.round(alcance / 2) - 1, y - 1, 3, 2, folha);
    r(x + Math.round(alcance / 2), y - 1, 3, 2, folha);
  }
  r(x - 3, base - alto - 2, 8, 2, folha);
}

/** Camada de morros que se repete na horizontal. */
function criarMorros(w, alto, semente, morro, tronco, qtd, altArvore) {
  const [tela, ctx] = criarTela(w, alto);
  const r = (x, y, larg, h, cor) => { ctx.fillStyle = cor; ctx.fillRect(x, y, larg, h); };
  const azar = sorteio(semente);
  const volta = (Math.PI * 2) / w;
  const topo = (x) => Math.round(alto * 0.62 + Math.sin(x * volta * 2 + semente) * alto * 0.13 + Math.sin(x * volta * 5) * alto * 0.05);
  for (let x = 0; x < w; x++) r(x, topo(x), 1, alto, morro);
  for (let i = 0; i < qtd; i++) {
    const x = Math.round(((i + 0.2 + azar() * 0.6) / qtd) * (w - 40)) + 20;
    araucaria(r, x, topo(x) + 3, Math.round(altArvore * (0.7 + azar() * 0.5)), tronco, tronco);
  }
  return tela;
}

function desenharMundo(ctx, de, ate) {
  const r = (x, y, w, h, cor) => { ctx.fillStyle = cor; ctx.fillRect(x, y, w, h); };
  const G = CHAO;
  const escrever = (texto, x, y, cor) => { ctx.fillStyle = cor; ctx.fillText(texto, x, y); };
  /** Texto centralizado em uma placa com borda. */
  const letreiro = (texto, cx, y, fundo, cor, borda) => {
    const w = texto.length * 8 + 8;
    const x = Math.round(cx - w / 2);
    r(x - 1, y - 1, w + 2, 15, borda);
    r(x, y, w, 13, fundo);
    escrever(texto, x + 4, y + 11, cor);
  };
  const janela = (x, y, w, h, acesa = true) => {
    r(x - 1, y - 1, w + 2, h + 2, COR.preto);
    r(x, y, w, h, acesa ? COR.luz : COR.marinho);
    if (acesa) r(x, y + h - 3, w, 3, COR.luzFraca);
    r(x + (w >> 1), y, 1, h, COR.preto);
    r(x, y + (h >> 1), w, 1, COR.preto);
  };
  const porta = (cx, w, h, cor, claro) => {
    const x = cx - (w >> 1);
    r(x - 2, G - h - 2, w + 4, h + 2, COR.preto);
    r(x, G - h, w, h, cor);
    r(x, G - h, w, 1, claro);
    r(x, G - h, 1, h, claro);
    r(x + w - 4, G - (h >> 1), 2, 2, COR.amarelo);
  };
  const poste = (x) => {
    r(x, G - 70, 2, 70, COR.metalEsc);
    r(x, G - 70, 12, 2, COR.metalEsc);
    r(x + 7, G - 68, 7, 2, COR.metal);
    r(x + 8, G - 66, 5, 1, COR.luz);
    // luz em degraus, como lâmpada de pixel
    ctx.globalAlpha = 0.07;
    for (let i = 0; i < 6; i++) r(x + 8 - i * 3, G - 65 + i * 11, 5 + i * 6, 65 - i * 11, COR.luz);
    ctx.globalAlpha = 1;
  };
  const nome = (id) => t(textos.lugares[id]).toUpperCase();
  const visivel = (a, b) => b > de && a < ate;

  // ---------- Chão ----------
  r(de, G, ate - de, 60, '#0c1230');
  r(de, G, ate - de, 5, COR.concreto);
  r(de, G, ate - de, 1, COR.concretoClaro);
  r(de, G + 5, ate - de, 2, COR.preto);
  for (let x = Math.floor(de / 24) * 24; x < ate; x += 24) r(x, G + 1, 1, 4, COR.concretoEsc);
  const azar = sorteio(77);
  for (let i = 0; i < 420; i++) {
    const x = Math.round(azar() * LARGURA);
    const y = G + 11 + Math.round(azar() * 44);
    const w = 2 + Math.round(azar() * 6);
    if (visivel(x, x + w)) r(x, y, w, 2, azar() > 0.5 ? '#131b42' : '#090e26');
  }

  // ---------- Vegetação de rua ----------
  for (const [x, alto] of [[56, 92], [128, 74], [340, 86], [736, 84], [934, 98], [1044, 80], [1196, 94], [1264, 82], [1326, 96], [1424, 78]]) {
    if (visivel(x - 30, x + 30)) araucaria(r, x, G, alto, COR.madeiraEsc, x % 40 ? COR.mato : '#115046');
  }
  for (const x of [24, 84, 142, 282, 344, 488, 548, 686, 788, 930, 1044, 1160, 1262, 1316, 1412]) {
    if (!visivel(x - 9, x + 14)) continue;
    r(x - 7, G - 5, 18, 5, COR.matoEsc);
    r(x - 4, G - 8, 11, 4, COR.mato);
    r(x - 1, G - 10, 4, 3, COR.mato);
  }
  for (const x of [104, 330, 926, 1192, 1312]) if (visivel(x - 12, x + 32)) poste(x);

  // ---------- Casa (Sobre) ----------
  if (visivel(134, 340)) {
    ctx.save();
    ctx.translate(10, 0);
    r(140, G - 52, 122, 52, COR.tijolo);
    for (let y = G - 48; y < G; y += 6) for (let x = 142 + ((y / 6) % 2) * 5; x < 254; x += 10) r(x, y, 7, 1, COR.tijoloEsc);
    for (let i = 0; i < 13; i++) r(134 + i * 5, G - 52 - i * 2, 134 - i * 10, 2, i % 2 ? '#7d3f45' : '#6d353d');
    r(134, G - 51, 134, 2, COR.preto);
    r(236, G - 86, 10, 20, COR.tijoloEsc);
    r(234, G - 88, 14, 3, COR.concreto);
    porta(201, 18, 30, COR.azul, COR.medio);
    janela(151, G - 36, 26, 16);
    janela(225, G - 36, 26, 16);
    // silhueta de computador na janela
    r(233, G - 30, 10, 7, COR.preto);
    r(234, G - 29, 8, 5, COR.ciano);
    r(237, G - 23, 2, 3, COR.preto);
    letreiro(nome('sobre'), 201, G - 49, COR.papel, COR.preto, COR.madeiraEsc);
    ctx.restore();
    r(290, G - 24, 44, 24, COR.concreto);
    r(290, G - 24, 44, 3, COR.concretoClaro);
    for (let y = G - 18; y < G; y += 6) r(290, y, 44, 1, COR.concretoEsc);
  }

  // ---------- Campus (Formação) ----------
  if (visivel(340, 490)) {
    r(354, G - 58, 86, 58, '#1b2a5e');
    r(350, G - 66, 94, 9, COR.concretoClaro);
    r(350, G - 58, 94, 2, COR.concretoEsc);
    for (let i = 0; i < 9; i++) r(366 + i * 3, G - 66 - (i + 1), 62 - i * 6, 1, COR.concretoClaro);
    r(393, G - 73, 7, 5, COR.gelo);
    for (const x of [358, 374, 414, 430]) {
      r(x, G - 56, 7, 53, COR.branco);
      r(x + 5, G - 56, 2, 53, '#9fb2cc');
      r(x - 1, G - 4, 9, 4, COR.concretoClaro);
    }
    porta(396, 20, 34, COR.madeira, '#8a5d3f');
    letreiro(nome('formacao'), 396, G - 54, COR.azul, COR.branco, COR.preto);
    const livros = [['#a8443f', 32, 0], [COR.medio, 28, 2], [COR.amarelo, 30, 1], ['#3f8f6b', 26, 4]];
    livros.forEach(([cor, w, dx], i) => {
      r(448 + dx, G - 8 - i * 8, w, 8, cor);
      r(448 + dx + 3, G - 6 - i * 8, w - 3, 4, COR.branco);
      r(448 + dx, G - 8 - i * 8, w, 1, '#ffffff55');
    });
  }

  // ---------- Setran: semáforo, posto e lombada eletrônica ----------
  if (visivel(480, 730)) {
    r(484, G, 68, 7, '#1d2138'); // asfalto
    for (let x = 490; x < 548; x += 12) r(x, G, 7, 5, COR.branco);
    r(488, G - 70, 4, 70, COR.metalEsc);
    r(488, G - 62, 56, 3, COR.metalEsc);
    r(522, G - 59, 13, 32, COR.preto);
    r(556, G - 50, 124, 50, '#23406e');
    r(556, G - 50, 124, 4, COR.ciano);
    r(552, G - 54, 132, 5, COR.concretoClaro);
    r(556, G - 8, 124, 8, '#1a3158');
    porta(618, 18, 32, COR.concretoEsc, COR.metal);
    janela(569, G - 38, 28, 20);
    janela(639, G - 38, 28, 20);
    // painel com o gráfico de barras
    for (const [i, h] of [5, 9, 4, 12, 7].entries()) r(644 + i * 4, G - 20 - h, 3, h, COR.azul);
    letreiro(nome('setran'), 618, G - 70, COR.preto, COR.gelo, COR.ciano);
    r(RADAR_X, G - 60, 4, 60, COR.metal);
    r(RADAR_X - 14, G - 82, 32, 24, COR.preto);
    r(RADAR_X - 13, G - 81, 30, 22, '#1b2036');
  }

  // ---------- SURG: placas e oficina ----------
  if (visivel(720, 930)) {
    const haste = (x, y) => { r(x + 11, y + 2, 3, G - y - 2, COR.metal); };
    haste(728, G - 38); // seta
    r(728, G - 38, 24, 20, COR.branco);
    r(729, G - 37, 22, 18, COR.medio);
    r(733, G - 29, 10, 3, COR.branco);
    for (let i = 0; i < 5; i++) r(741 + i, G - 32 + i, 1, 9 - i * 2, COR.branco);
    haste(758, G - 68); // PARE
    r(762, G - 68, 16, 24, COR.vermelho);
    r(758, G - 64, 24, 16, COR.vermelho);
    r(760, G - 66, 20, 20, COR.vermelho);
    r(758, G - 68, 24, 1, COR.branco);
    for (const x of [761, 766, 771, 776]) r(x, G - 59, 3, 6, COR.branco);

    r(794, G - 66, 126, 66, '#51607f');
    for (let x = 798; x < 920; x += 6) r(x, G - 66, 1, 66, '#46536f');
    r(790, G - 74, 134, 8, COR.amarelo);
    for (let x = 790; x < 924; x += 12) for (let i = 0; i < 6; i++) r(x + i, G - 74 + i, 1, 8 - i, COR.preto);
    r(794, G - 74, 126, 1, COR.branco);
    porta(860, 22, 34, '#7b3a2e', COR.vermelho);
    janela(806, G - 38, 28, 20);
    // plotter na janela
    r(808, G - 26, 24, 7, COR.preto);
    r(810, G - 25, 20, 2, COR.gelo);
    r(812, G - 23, 16, 4, COR.amarelo);
    janela(886, G - 38, 24, 20);
    letreiro(nome('surg'), 860, G - 58, COR.preto, COR.amarelo, COR.amarelo);
  }

  // ---------- Recarga: carro elétrico ----------
  if (visivel(930, 1044)) {
    // carregador e carro elétrico
    r(936, G - 34, 12, 34, COR.branco);
    r(938, G - 31, 8, 8, COR.preto);
    r(939, G - 30, 6, 6, COR.verde);
    r(947, G - 20, 14, 1, COR.verde);
    r(966, G - 15, 72, 11, COR.ciano);
    r(980, G - 27, 40, 13, COR.ciano);
    r(983, G - 25, 16, 9, COR.noite);
    r(1001, G - 25, 16, 9, COR.noite);
    r(966, G - 15, 72, 1, COR.gelo);
    r(980, G - 27, 40, 1, COR.gelo);
    r(966, G - 6, 72, 3, COR.azul);
    r(1035, G - 13, 3, 4, COR.vermelho);
    r(966, G - 13, 3, 4, COR.luz);
    for (const x of [974, 1016]) {
      r(x, G - 10, 12, 10, COR.preto);
      r(x + 3, G - 7, 6, 5, COR.metal);
    }
  }

  // ---------- Fliperama (Habilidades) ----------
  if (visivel(1046, 1194)) {
    r(1054, G - 80, 96, 80, '#26164a');
    r(1050, G - 60, 104, 17, COR.preto);
    r(1050, G - 60, 104, 1, COR.gelo);
    r(1054, G - 84, 96, 5, '#3c2670');
    escrever('1UP', 1090, G - 66, COR.amarelo);
    porta(1102, 24, 34, '#4a2c86', '#7a55c4');
    // gabinetes de fliperama nas vitrines
    for (const [x, cor] of [[1060, COR.verde], [1124, COR.vermelho]]) {
      r(x - 1, G - 39, 24, 34, COR.preto);
      r(x, G - 38, 22, 32, '#160c30');
      r(x + 4, G - 32, 14, 26, cor);
      r(x + 6, G - 29, 10, 8, COR.preto);
      r(x + 8, G - 27, 3, 3, COR.gelo);
      r(x + 5, G - 18, 12, 3, COR.branco);
    }
    r(1166, G - 32, 24, 32, '#1a1f38');
    r(1166, G - 32, 24, 1, COR.metal);
    for (const y of [G - 28, G - 13]) {
      r(1172, y, 12, 11, COR.metalEsc);
      r(1175, y + 3, 6, 5, COR.preto);
    }
  }

  // ---------- Mirante (Contato) ----------
  if (visivel(1190, 1310)) {
    r(1206, G - 48, 48, 48, COR.vermelho); // orelhão
    r(1202, G - 52, 56, 5, '#b23f38');
    r(1210, G - 43, 40, 43, '#0d1836');
    r(1212, G - 41, 36, 24, '#16285a');
    r(1236, G - 36, 9, 14, COR.metal);
    r(1238, G - 34, 5, 3, COR.preto);
    r(1234, G - 36, 2, 10, COR.preto);
    r(1206, G - 3, 48, 3, '#b23f38');
    letreiro(nome('contato'), 1230, G - 68, COR.preto, COR.branco, COR.vermelho);
    r(1272, G - 128, 3, 128, COR.metalEsc); // torre de rádio
    r(1301, G - 128, 3, 128, COR.metalEsc);
    for (let y = G - 126; y < G; y += 16) {
      for (let i = 0; i < 26; i++) {
        r(1275 + i, y + Math.round((i * 14) / 26), 1, 1, COR.metalEsc);
        r(1300 - i, y + Math.round((i * 14) / 26), 1, 1, COR.metalEsc);
      }
    }
    r(1272, G - 130, 32, 3, COR.metal);
    r(1287, G - 148, 2, 18, COR.metal);
    for (const p of plataformas.filter((q) => q.x >= 1270)) {
      r(p.x, p.y, p.w, 3, COR.madeira);
      r(p.x, p.y, p.w, 1, '#a9764f');
    }
  }
}

export function criarCenario() {
  const trechos = new Map();
  const morros = [];
  let ceu = null;

  /** Céu em faixas com pontilhado entre elas, do preto original ao azul do horizonte. */
  function pintarCeu(largura, alto) {
    const [tela, ctx] = criarTela(largura, alto);
    const faixas = ['#000000', '#02030f', '#04081f', '#070f33', '#0b1a4d'];
    for (let y = 0; y < alto; y++) {
      const pos = (y / alto) ** 1.4 * (faixas.length - 1);
      const i = Math.floor(pos);
      for (let x = 0; x < 2; x++) {
        const limiar = [[0.2, 0.7], [0.95, 0.45]][y % 2][x];
        ctx.fillStyle = faixas[Math.min(faixas.length - 1, i + (pos - i > limiar ? 1 : 0))];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    // Repete o par de colunas dobrando a cópia até preencher a largura.
    for (let pronto = 2; pronto < largura; pronto *= 2) ctx.drawImage(tela, 0, 0, pronto, alto, pronto, 0, pronto, alto);
    return tela;
  }

  function trecho(i) {
    let tela = trechos.get(i);
    if (!tela) {
      let c;
      [tela, c] = criarTela(TRECHO, ALTO);
      c.font = FONTE;
      c.translate(-i * TRECHO, 0);
      desenharMundo(c, i * TRECHO, (i + 1) * TRECHO);
      trechos.set(i, tela);
    }
    return tela;
  }

  return {
    /** Pinta tudo em etapas curtas, sem travar a página enquanto ela abre. */
    async preparar(pausa) {
      morros.push([criarMorros(640, 90, 11, '#0a1236', '#0a1236', 13, 26), 0.12, 82]);
      await pausa();
      morros.push([criarMorros(760, 80, 29, '#0c1a4a', '#0c1a4a', 11, 44), 0.3, 66]);
      for (let i = 0; i < LARGURA / TRECHO; i++) {
        await pausa();
        trecho(i);
      }
    },

    /** Chamar quando o idioma mudar ou a fonte terminar de carregar. */
    refazer: () => trechos.clear(),

    desenharCeu(ctx, w, h) {
      if (ceu?.width !== w || ceu.height !== h) ceu = pintarCeu(w, h);
      ctx.drawImage(ceu, 0, 0);
    },

    /** @param base posição vertical do chão na tela */
    desenharMorros(ctx, cam, w, base) {
      for (const [camada, fator, sobe] of morros) {
        const inicio = -Math.round((cam * fator) % camada.width);
        for (let x = inicio; x < w; x += camada.width) ctx.drawImage(camada, x, base - sobe);
      }
    },

    desenharMundo(ctx, cam, w, topo) {
      const primeiro = Math.max(0, Math.floor(cam / TRECHO));
      const ultimo = Math.min(Math.ceil(LARGURA / TRECHO) - 1, Math.floor((cam + w) / TRECHO));
      for (let i = primeiro; i <= ultimo; i++) ctx.drawImage(trecho(i), i * TRECHO - cam, topo);
    },
  };
}
