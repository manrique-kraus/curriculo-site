/** Sprites desenhados em texto: cada letra é uma cor da paleta, ponto é transparente. */
const PALETA = {
  k: '#120d1a', h: '#4a3430', s: '#f0a878', S: '#c67850', g: '#0d0d16', G: '#6d7fa3', b: '#7c4636',
  j: '#45404e', J: '#2c2833', w: '#dcd9e4', p: '#2b3557', P: '#1c2440', t: '#e8edf4', T: '#9aa7bd',
  c: '#d3924a', C: '#a96c30', r: '#e4574c', n: '#120d1a',
};

const CORPO = [
  '.....kkkkkk.....',
  '....khhhhhhkk...',
  '...khhhhhhhhhk..',
  '...khhhhssssk...',
  '...khhSsssssk...',
  '...kSsggggggg...',
  '...kssgGggGgk...',
  '...kSsssssssk...',
  '...kSbssbbbsk...',
  '....kSbbbbbk....',
  '....kkSsssk.....',
  '...kJjjSsjjk....',
  '..kJjjjkjjjjk...',
  '..kJjjjkjjwjk...',
  '..kJJjjkjjjjk...',
  '..kJJjjkjjjjk...',
  '..kJJjjkjjjjk...',
  '..kJJjjkjjjJk...',
  '..kkJjjkjjJkk...',
  '...kJJJkJJJk....',
  '...kkkkkkkkk....',
];

const PERNAS = {
  parado: [
    '...kpppppPPk....',
    '...kpppkpPPk....',
    '...kpppkpPPk....',
    '...kpppkpPPk....',
    '...kppk.kPPk....',
    '...kppk.kPPk....',
    '...kttTkkttTk...',
    '...kkkkkkkkkk...',
  ],
  passo1: [
    '...kpppppPPk....',
    '..kppppkpPPPk...',
    '..kpppk.kPPPk...',
    '.kpppk...kPPPk..',
    '.kppk.....kPPk..',
    'kttk.......kPtk.',
    'kttTk......kttTk',
    '.kkk........kkkk',
  ],
  passo2: [
    '...kpppppPPk....',
    '....kppppPk.....',
    '....kpppPPk.....',
    '....kpppkPPk....',
    '....kppk.kPPk...',
    '....kppk.kttk...',
    '....kttTk.kk....',
    '....kkkkk.......',
  ],
  pulo: [
    '...kpppppPPk....',
    '..kppppkpPPPk...',
    '..kpppk.kPPPPk..',
    '.kpppk...kkPPk..',
    '.kppk.....kttTk.',
    'kttk......kkkkk.',
    'kTk.............',
    '.k..............',
  ],
};

/** Agachado, com o braço esticado até a cabeça do caramelo (4 colunas a mais). */
const TRONCO_CARINHO = [
  '...kJjjSsjjk........',
  '..kJjjjkjjjjkkkkkk..',
  '..kJjjjkjJJjjjjjssk.',
  '..kJJjjkjjjjjjjjssk.',
  '..kJJjjkjjjkkkkkkk..',
  '..kJJjjkjjjk........',
  '..kkJjjkjjkk........',
  '..kpppppppPPk.......',
  '..kppkkppppPPk......',
  '..kppk.kkkPPPk......',
  '..kttTk..kttTk......',
  '..kkkkk..kkkkk......',
];
const agachado = [...CORPO.slice(0, 11).map((l) => `${l}....`), ...TRONCO_CARINHO];
const maoBaixa = [
  ...agachado.slice(0, 12),
  '..kJjjjkjjjjkkkk....',
  '..kJjjjkjJJjjjjjkk..',
  '..kJJjjkjjjjjjjjssk.',
  '..kJJjjkjjjkkkkkssk.',
  '..kkJjjkjjkk....kk..',
  ...agachado.slice(18),
];

const CARAMELO = {
  dormindo: [
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '.....kkkkkkk........',
    '...kkcccccccckkkk...',
    '..kcccccccccCkccck..',
    '..kcccccccccCkcCkck.',
    '.kccCCcccccckcccccn.',
    '.kcccccccccCkkccckk.',
    '..kkkkkkkkkkkkkkk...',
  ],
  passo1: [
    '...............kk...',
    '.k............kCckk.',
    'kck..........kCcckck',
    'kck.........kkcccccn',
    '.kckkkkkkkkkccccckk.',
    '..kcccccccccrrrkk...',
    '..kcccccccccccck....',
    '..kccCCCcccccck.....',
    '..kcckkkkkkkcck.....',
    '..kck.kck.kckkck....',
    '.kck..kck.kck.kck...',
    '.kk....kk..kk..kk...',
  ],
  passo2: [
    '...............kk...',
    'kk............kCckk.',
    'kck..........kCcckck',
    '.kck........kkcccccn',
    '.kckkkkkkkkkccccckk.',
    '..kcccccccccrrrkk...',
    '..kcccccccccccck....',
    '..kccCCCcccccck.....',
    '...kckkkkkkkck......',
    '...kckck..kckck.....',
    '...kckck..kckck.....',
    '...kkkkk..kkkkk.....',
  ],
};

function pintar(linhas) {
  const tela = document.createElement('canvas');
  tela.width = linhas[0].length;
  tela.height = linhas.length;
  const ctx = tela.getContext('2d', { willReadFrequently: true });
  linhas.forEach((linha, y) => {
    for (let x = 0; x < linha.length; x++) {
      if (linha[x] === '.') continue;
      ctx.fillStyle = PALETA[linha[x]];
      ctx.fillRect(x, y, 1, 1);
    }
  });
  return tela;
}

/** Devolve [virado para a direita, virado para a esquerda]. */
function doisLados(linhas) {
  return [linhas, linhas.map((l) => [...l].reverse().join(''))].map(pintar);
}

export function criarSprites() {
  const heroi = {};
  for (const [nome, pernas] of Object.entries(PERNAS)) heroi[nome] = doisLados([...CORPO, ...pernas]);
  heroi.carinho1 = doisLados(agachado);
  heroi.carinho2 = doisLados(maoBaixa);
  const caramelo = {};
  for (const [nome, linhas] of Object.entries(CARAMELO)) caramelo[nome] = doisLados(linhas);
  // Abanando o rabo: patas paradas, só a cauda (cinco primeiras linhas) muda.
  caramelo.feliz1 = caramelo.passo1;
  caramelo.feliz2 = doisLados([...CARAMELO.passo2.slice(0, 5), ...CARAMELO.passo1.slice(5)]);
  return { heroi, caramelo };
}

/** Imagens originais do site, reduzidas à grade de pixels do jogo. */
export async function carregarImagens() {
  const carregar = async (nome) => {
    const img = new Image();
    img.src = new URL(`../../assets/img/${nome}.png`, import.meta.url).href;
    await img.decode();
    return img;
  };
  const [lua, ovni] = await Promise.all([carregar('lua'), carregar('ovni')]);
  return { lua, ovni };
}
