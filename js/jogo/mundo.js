/**
 * Mapa do jogo, em pixels virtuais. Só dados: nada aqui desenha ou depende do navegador.
 * O chão fica em y = CHAO; valores menores estão mais alto.
 */
export const CHAO = 150;
export const LARGURA = 1440;
export const INICIO_X = 96;

/** Lugares com porta (`porta` = largura e altura do vão). A ordem é a da caminhada. */
export const lugares = [
  { id: 'sobre', x: 211, de: 150, ate: 272, porta: [18, 30] },
  { id: 'formacao', x: 396, de: 346, ate: 448, porta: [20, 34] },
  { id: 'setran', x: 618, de: 556, ate: 680, porta: [18, 32] },
  { id: 'surg', x: 860, de: 794, ate: 920, porta: [22, 34] },
  { id: 'habilidades', x: 1102, de: 1050, ate: 1154, porta: [24, 34] },
  { id: 'contato', x: 1230, de: 1202, ate: 1258, porta: [40, 43] },
];

/** Superfícies em que dá para subir. São atravessáveis por baixo. */
export const plataformas = [
  { x: 290, y: CHAO - 24, w: 44 }, // muro
  { x: 350, y: CHAO - 66, w: 94 }, // pórtico do campus
  { x: 448, y: CHAO - 32, w: 32 }, // pilha de livros
  { x: 494, y: CHAO - 62, w: 50 }, // braço do semáforo
  { x: 728, y: CHAO - 38, w: 24 }, // placas em fabricação
  { x: 758, y: CHAO - 68, w: 24 },
  { x: 794, y: CHAO - 74, w: 126 }, // telhado da oficina
  { x: 966, y: CHAO - 15, w: 14 }, // capô do carro elétrico
  { x: 980, y: CHAO - 27, w: 40 }, // teto do carro
  { x: 1050, y: CHAO - 60, w: 104 }, // marquise do fliperama
  { x: 1166, y: CHAO - 32, w: 24 }, // caixas de som
  { x: 1270, y: CHAO - 32, w: 36 }, // torre
  { x: 1276, y: CHAO - 64, w: 24 },
  { x: 1270, y: CHAO - 96, w: 36 },
];

/** Baterias para coletar. O id é salvo no navegador: não reutilizar. */
export const celulas = [
  { id: 1, x: 312, y: CHAO - 42 },
  { id: 2, x: 464, y: CHAO - 50 },
  { id: 3, x: 397, y: CHAO - 84 },
  { id: 4, x: 529, y: CHAO - 80 },
  { id: 5, x: 664, y: CHAO - 68 },
  { id: 6, x: 770, y: CHAO - 86 },
  { id: 7, x: 898, y: CHAO - 92 },
  { id: 8, x: 1000, y: CHAO - 45 },
  { id: 9, x: 942, y: CHAO - 60 },
  { id: 10, x: 1102, y: CHAO - 80 },
  { id: 11, x: 1178, y: CHAO - 50 },
  { id: 12, x: 1288, y: CHAO - 114 },
];

/** O jogador (x, y dos pés) encosta na bateria? */
export const encosta = (jogador, celula) =>
  Math.abs(celula.x - jogador.x) <= 12 && Math.abs(celula.y - (jogador.y - 14)) <= 20;

export const RADAR_X = 704;
export const RADAR_LIMITE = 40;

/**
 * Multa real por excesso de velocidade (art. 218 do Código de Trânsito Brasileiro), em reais.
 * Até 100 km/h, o radar desconta 7 km/h da velocidade medida antes de comparar com o limite.
 */
export function multa(medida, limite = RADAR_LIMITE) {
  const considerada = medida - 7;
  if (considerada <= limite) return 0;
  if (considerada <= limite * 1.2) return 130.16; // média
  return considerada <= limite * 1.5 ? 195.23 : 880.41; // grave ou gravíssima
}

export const CARAMELO_X = 322;
export const OVNI_X = 1376;

/** Lugar cuja porta está ao alcance do jogador. */
export const lugarProximo = (x) => lugares.find((l) => Math.abs(l.x - x) < 24) ?? null;

/** Lugar cuja fachada ocupa a posição x (para clique/toque no cenário). */
export const lugarEm = (x) => lugares.find((l) => x >= l.de && x <= l.ate) ?? null;
