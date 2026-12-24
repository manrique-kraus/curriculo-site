/** Laço principal: atualiza a física, move a câmera e desenha o quadro. */
import { CHAO, LARGURA, INICIO_X, RADAR_X, RADAR_LIMITE, multa, CARAMELO_X, OVNI_X, celulas, lugares, encosta, lugarProximo, lugarEm } from './mundo.js';
import { criarJogador, moverJogador } from './jogador.js';
import { criarCenario, COR, FONTE } from './cenario.js';
import { criarSprites, carregarImagens } from './sprites.js';
import { teclas, soltarTudo } from '../nucleo/entrada.js';
import { estado, salvar } from '../nucleo/estado.js';
import { tocar } from '../nucleo/audio.js';
import { menosMovimento } from '../nucleo/dom.js';

const PASSO = 1 / 120; // física em passo fixo: igual em telas de 60 ou 144 Hz
const ALTURA_MINIMA = 176;
const LARGURA_MINIMA = 180; // menor = pixels maiores no celular em pé
const CARINHO = 1.9; // segundos
const SUBIDA = 1.1; // segundos até a nave levar o personagem

const CORACAO = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];

/**
 * @param {HTMLCanvasElement} tela
 * @param avisos { aoComecar(), aoAproximar(lugar|null), aoEntrar(id), aoEmbarcar(), aoColetar(total), aoMultar(velocidade), aoSeguir() }
 */
export function criarJogo(tela, avisos) {
  const ctx = tela.getContext('2d', { alpha: false });
  const cenario = criarCenario();
  let sprites = null;
  let imagens = null;

  let W = 320;
  let H = 180;
  let escala = 1;
  let subsolo = 30; // faixa de chão visível abaixo da calçada
  const j = criarJogador();
  const cao = { x: CARAMELO_X, lado: -1, acordado: false, passada: 0 };
  let cam = 0;
  let olhar = 0; // quanto a câmera se adianta para o lado em que o personagem vai
  let velOlhar = 0;
  let modo = 'titulo'; // titulo | jogando | pausado
  let retorno = modo; // para onde voltar depois da pausa
  let perto = null;
  let destino = null; // { x, id, carinho } para andar até onde a pessoa clicou
  let radar = { valor: 0, ate: 0, dentro: false };
  let abducao = 0;
  let naNave = false; // já foi embora: não aparece mais na rua
  let saindo = false; // chegou ao fim da rua sem todas as baterias: vai embora andando
  let carinho = 0; // tempo restante do carinho no caramelo
  let tempo = 0;
  let ultimo = 0;
  let sobra = 0;
  let quadro = 0;
  const faiscas = [];
  const coracoes = [];

  const estrelas = Array.from({ length: 90 }, (_, i) => ({
    x: (i * 397) % 1009, y: (i * 211) % 503, forte: i % 7 === 0, fase: i,
  }));
  // Tela inicial: estrelas que caem devagar, como na primeira versão do site.
  const chuva = Array.from({ length: 64 }, (_, i) => ({
    x: ((i * 397) % 1009) / 1009, y: ((i * 211) % 503) / 503, queda: 15 + ((i * 7) % 16), tamanho: i % 3, fase: i,
  }));

  // ---------- Tamanho ----------
  function medir() {
    const dpr = devicePixelRatio || 1;
    const larg = Math.max(1, Math.round(tela.parentElement.clientWidth * dpr));
    const alt = Math.max(1, Math.round(tela.parentElement.clientHeight * dpr));
    // Cada pixel do jogo ocupa um número inteiro de pixels do aparelho: nada borra.
    escala = Math.max(1, Math.floor(Math.min(alt / ALTURA_MINIMA, larg / LARGURA_MINIMA)));
    W = Math.ceil(larg / escala);
    H = Math.ceil(alt / escala);
    subsolo = H > W ? 46 : 30; // em pé sobra altura: abre espaço para o botão Entrar
    tela.width = W;
    tela.height = H;
    tela.style.width = `${(W * escala) / dpr}px`;
    tela.style.height = `${(H * escala) / dpr}px`;
    ctx.imageSmoothingEnabled = false;
    ctx.font = FONTE;
    centralizar();
    desenhar();
  }

  const limitar = (v, min, max) => Math.max(min, Math.min(max, v));
  const alvoOlhar = () => j.lado * W * 0.06;
  const alvoCamera = () => limitar(j.x + olhar - W / 2, 0, LARGURA - W);
  function centralizar() {
    olhar = alvoOlhar();
    velOlhar = 0;
    cam = alvoCamera();
  }

  /**
   * Virar de lado não pode sacudir a tela: o adiantamento da câmera é uma mola
   * amortecida, que parte devagar e chega devagar, em cerca de três segundos.
   */
  function moverCamera(dt) {
    const FORCA = 1.7;
    velOlhar += (FORCA * FORCA * (alvoOlhar() - olhar) - 2 * FORCA * velOlhar) * dt;
    olhar += velOlhar * dt;
    cam += (alvoCamera() - cam) * Math.min(1, dt * 4);
  }
  const temOvni = () => estado.celulas.length >= celulas.length;

  // ---------- Atualização ----------
  function comandos() {
    let direcao = (teclas.direita ? 1 : 0) - (teclas.esquerda ? 1 : 0);
    if (direcao || teclas.pular) {
      destino = null;
      if (carinho < CARINHO - 0.3) carinho = 0; // andar interrompe o carinho
    }
    if (carinho > 0) {
      teclas.pularAgora = false;
      return { direcao: 0, pular: false, pularAgora: false, baixo: false };
    }
    if (destino) {
      const falta = destino.x - j.x;
      if (Math.abs(falta) < 4) {
        const { id, carinho: querCarinho } = destino;
        destino = null;
        if (querCarinho) fazerCarinho();
        else if (id && j.noChao) avisos.aoEntrar(id);
      } else {
        direcao = Math.sign(falta);
      }
    }
    const c = { direcao, pular: teclas.pular, pularAgora: teclas.pularAgora, baixo: teclas.baixo };
    teclas.pularAgora = false;
    return c;
  }

  function coletar() {
    for (const c of celulas) {
      if (estado.celulas.includes(c.id) || !encosta(j, c)) continue;
      estado.celulas.push(c.id);
      salvar();
      tocar(temOvni() ? 'final' : 'celula');
      for (let i = 0; i < 8; i++) faiscas.push({ x: c.x, y: c.y, vx: Math.cos(i * 0.785) * 46, vy: Math.sin(i * 0.785) * 46, vida: 0.4 });
      avisos.aoColetar(estado.celulas.length);
    }
  }

  function fiscalizar() {
    const dentro = Math.abs(j.x - RADAR_X) < 8;
    if (dentro && !radar.dentro && Math.abs(j.vx) > 10) {
      const valor = Math.round(Math.abs(j.vx) * 0.38);
      radar = { valor, ate: tempo + 3, dentro };
      if (multa(valor)) {
        tocar('radar');
        avisos.aoMultar(valor);
      }
    }
    radar.dentro = dentro;
  }

  const caoPerto = () => j.noChao && j.y > CHAO - 2 && Math.abs(cao.x - j.x) < 40;

  function fazerCarinho() {
    if (carinho > 0 || !caoPerto()) return;
    carinho = CARINHO;
    j.lado = Math.sign(cao.x - j.x) || j.lado;
    j.vx = 0;
    tocar('carinho');
  }

  function animarCarinho(dt) {
    const antes = carinho;
    carinho = Math.max(0, carinho - dt);
    // O cachorro encosta e fica de frente, abanando o rabo.
    cao.acordado = true;
    cao.lado = -j.lado;
    cao.x += (j.x + j.lado * 19 - cao.x) * Math.min(1, dt * 9);
    const ritmo = 0.32;
    if (Math.floor(antes / ritmo) !== Math.floor(carinho / ritmo)) {
      const n = Math.floor(carinho / ritmo);
      coracoes.push({ x: cao.x + ((n * 7) % 15) - 7, y: CHAO - 18, fase: n * 2, vida: 1.1 });
    }
  }

  function moverCao(dt) {
    if (carinho > 0) return animarCarinho(dt);
    if (!cao.acordado) {
      if (Math.abs(j.x - cao.x) > 26) return;
      cao.acordado = true;
      avisos.aoSeguir();
    }
    const falta = j.x - j.lado * 26 - cao.x;
    if (Math.abs(falta) < 6) {
      cao.passada = 0;
      cao.lado = j.lado;
      return;
    }
    const v = limitar(Math.abs(falta) * 3, 30, 158);
    cao.lado = Math.sign(falta);
    cao.x += cao.lado * v * dt;
    cao.passada += v * dt;
  }

  function esquecerLugar() {
    perto = null;
    avisos.aoAproximar(null);
  }

  function verProximidade() {
    let novo = null;
    if (j.y > CHAO - 2) novo = lugarProximo(j.x)?.id ?? null;
    if (novo !== perto) {
      perto = novo;
      avisos.aoAproximar(perto);
    }
  }

  /** Chegou perto da nave: o raio puxa sozinho. */
  function embarcar() {
    abducao = 0.001;
    destino = null;
    tocar('viagem');
    esquecerLugar();
  }

  /** Sem a nave, o personagem segue a pé até sumir da tela. */
  function irEmbora(dt) {
    j.lado = 1;
    j.x += 92 * dt;
    j.passada += 92 * dt;
    moverCao(dt);
    if (j.x < LARGURA + 50) return;
    saindo = false;
    naNave = true;
    avisos.aoEmbarcar();
  }

  let passadaAnterior = 0;
  function atualizar(dt) {
    if (saindo) return irEmbora(dt);
    if (abducao > 0) {
      abducao += dt;
      j.x += (OVNI_X - j.x) * Math.min(1, dt * 7);
      j.y -= 62 * dt;
      if (abducao > SUBIDA) {
        abducao = 0;
        naNave = true;
        avisos.aoEmbarcar();
      }
      return;
    }
    const evento = moverJogador(j, comandos(), dt);
    if (evento === 'pulo') tocar('pulo');
    const pisada = Math.floor(j.passada / 24);
    if (pisada !== passadaAnterior && j.passada) tocar('passo');
    passadaAnterior = pisada;
    if (temOvni() && !carinho && Math.abs(j.x - OVNI_X) < 34) return embarcar();
    if (!temOvni() && !carinho && j.x > OVNI_X && j.y === CHAO) {
      saindo = true;
      destino = null;
      esquecerLugar();
      return;
    }
    coletar();
    fiscalizar();
    moverCao(dt);
    for (let i = faiscas.length - 1; i >= 0; i--) {
      const f = faiscas[i];
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if ((f.vida -= dt) <= 0) faiscas.splice(i, 1);
    }
    for (let i = coracoes.length - 1; i >= 0; i--) {
      coracoes[i].y -= 17 * dt;
      if ((coracoes[i].vida -= dt) <= 0) coracoes.splice(i, 1);
    }
  }

  // ---------- Desenho ----------
  const r = (x, y, w, h, cor) => { ctx.fillStyle = cor; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

  function desenharCeu(base) {
    cenario.desenharCeu(ctx, W, H);
    for (const e of estrelas) {
      const y = e.y % Math.max(60, base - 40);
      const x = (e.x + 4096 - cam * 0.04) % (W + 12);
      const cintila = menosMovimento.matches ? 1 : Math.sin(tempo * 1.6 + e.fase * 2.1);
      ctx.fillStyle = cintila > -0.5 ? COR.branco : COR.medio;
      ctx.fillRect(x | 0, y | 0, 1, 1);
      if (e.forte && cintila > 0) {
        ctx.fillRect((x | 0) - 1, y | 0, 3, 1);
        ctx.fillRect(x | 0, (y | 0) - 1, 1, 3);
      }
    }
    if (!menosMovimento.matches) {
      // Estrelas cadentes do site original, agora uma de cada vez e sem criar elementos.
      const ciclo = tempo % 5;
      if (ciclo < 0.9) {
        const n = Math.floor(tempo / 5);
        const x = ((n * 173) % W) + ciclo * 90;
        const y = 10 + ((n * 37) % 40) + ciclo * 50;
        for (let i = 0; i < 9; i++) r(x - i * 2, y - i, 2, 1, i < 3 ? COR.branco : COR.medio);
      }
    }
    if (imagens) {
      // A lua e seu satélite atravessam o céu devagar, como antes.
      const vai = menosMovimento.matches ? 0.18 : (Math.sin(tempo * 0.045 - 0.9) + 1) / 2;
      ctx.drawImage(imagens.lua, Math.round(vai * (W - 89)), Math.round(Math.max(14, base * 0.12)));
    }
  }

  /** Tela inicial, como na primeira versão: céu preto, estrelas caindo e a lua atravessando no alto. */
  function desenharTitulo() {
    const parado = menosMovimento.matches;
    const agora = parado ? 0 : tempo;
    r(0, 0, W, H, '#000');
    for (const e of chuva) {
      const queda = (e.y + agora / e.queda) % 1;
      const x = Math.round(e.x * W);
      const y = Math.round(queda * (H + 12)) - 6;
      ctx.globalAlpha = 1 - queda * 0.85;
      if (!e.tamanho) {
        r(x, y, 1, 1, COR.branco);
        continue;
      }
      const braco = e.tamanho === 2 && Math.floor(agora * 1.5 + e.fase) % 4 ? 2 : 1;
      r(x - braco, y, braco * 2 + 1, 1, COR.branco);
      r(x, y - braco, 1, braco * 2 + 1, COR.branco);
      if (braco === 2) r(x - 1, y - 1, 3, 3, COR.branco);
    }
    ctx.globalAlpha = 1;
    if (!imagens) return;
    const volta = (agora / 50 + 0.28) % 2; // 50 s para cada lado
    const vai = volta > 1 ? 2 - volta : volta;
    // Inteira e sempre acima do nome: em tela baixa ela encolhe para caber.
    const lado = Math.min(89, Math.round(H * 0.25));
    const margem = Math.round(W * 0.05);
    ctx.imageSmoothingEnabled = lado < 89;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(imagens.lua, Math.round(margem + vai * (W - lado - margem * 2)), Math.round(H * 0.04), lado, Math.round((lado * imagens.lua.height) / imagens.lua.width));
    ctx.imageSmoothingEnabled = false;
  }

  function desenharObjetos(topo) {
    const X = (x) => x - cam;
    const g = topo + CHAO;

    // Lombada eletrônica
    const aceso = tempo < radar.ate;
    const alerta = aceso && radar.valor > RADAR_LIMITE;
    if (!alerta || Math.floor(tempo * 6) % 2) {
      const numero = String(aceso ? radar.valor : RADAR_LIMITE).padStart(2, '0');
      ctx.fillStyle = aceso ? (alerta ? COR.vermelho : COR.verde) : COR.amarelo;
      ctx.fillText(numero, Math.round(X(RADAR_X - 6)), g - 70);
    }
    r(X(RADAR_X - 9), g - 66, 22, 1, COR.metalEsc);
    r(X(RADAR_X - 4), g - 63, 12, 2, alerta ? COR.vermelho : COR.metalEsc);

    // Semáforo
    const fase = tempo % 9;
    const luz = fase < 4 ? 2 : fase < 5 ? 1 : 0;
    [COR.vermelho, COR.amarelo, COR.verde].forEach((cor, i) => {
      r(X(525), g - 57 + i * 10, 7, 7, i === luz ? cor : '#1c2036');
    });

    // Marquise do fliperama: lâmpadas correndo
    for (let i = 0; i < 17; i++) {
      const on = menosMovimento.matches || (i + Math.floor(tempo * 5)) % 3;
      r(X(1053 + i * 6), g - 58, 2, 2, on ? COR.amarelo : COR.luzFraca);
      r(X(1053 + i * 6), g - 46, 2, 2, on ? COR.luzFraca : COR.amarelo);
    }
    ctx.fillStyle = COR.ciano;
    const letreiro = estado.idioma === 'pt' ? 'HABILIDADES' : 'SKILLS';
    ctx.fillText(letreiro, Math.round(X(1102 - letreiro.length * 4)), g - 47);

    // Luz da torre
    r(X(1286), g - 151, 4, 3, Math.floor(tempo) % 2 ? COR.vermelho : '#5c2430');

    // Baterias
    for (const c of celulas) {
      if (estado.celulas.includes(c.id)) continue;
      const x = X(c.x);
      if (x < -10 || x > W + 10) continue;
      const y = topo + c.y + (menosMovimento.matches ? 0 : Math.round(Math.sin(tempo * 3 + c.id) * 2));
      r(x - 5, y - 7, 10, 15, COR.preto);
      r(x - 2, y - 9, 4, 2, COR.branco);
      r(x - 4, y - 6, 8, 13, COR.verde);
      r(x - 4, y - 6, 2, 13, '#a7f0c6');
      r(x, y - 4, 2, 4, COR.preto);
      r(x - 2, y - 1, 4, 2, COR.preto);
      r(x - 1, y + 1, 2, 4, COR.preto);
    }

    // Contorno na porta ao alcance
    const lugar = lugares.find((l) => l.id === perto);
    if (lugar) {
      const [w, h] = lugar.porta;
      const x = X(lugar.x) - (w >> 1) - 3;
      r(x, g - h - 3, 2, h + 3, COR.amarelo);
      r(x + w + 4, g - h - 3, 2, h + 3, COR.amarelo);
      r(x, g - h - 4, w + 6, 2, COR.amarelo);
    }

    // Disco voador, recompensa por juntar todas as baterias
    if (temOvni() && imagens) {
      const y = g - 96 + (menosMovimento.matches ? 0 : Math.round(Math.sin(tempo * 1.4) * 3));
      ctx.globalAlpha = 0.16 + (abducao ? 0.2 : 0);
      for (let i = 0; i < 5; i++) r(X(OVNI_X) - 6 - i * 4, y + 44 + i * 10, 12 + i * 8, g - y - 44 - i * 10, COR.verde);
      ctx.globalAlpha = 1;
      ctx.drawImage(imagens.ovni, Math.round(X(OVNI_X - 38)), y);
    }

    for (const f of faiscas) r(X(f.x), topo + f.y, 2, 2, COR.amarelo);
  }

  function desenharPersonagens(topo) {
    const abana = Math.floor(tempo * 9) % 2 ? 'feliz1' : 'feliz2';
    const nomeCao = carinho > 0 ? abana : !cao.acordado ? 'dormindo' : cao.passada && Math.floor(cao.passada / 9) % 2 ? 'passo2' : 'passo1';
    ctx.drawImage(sprites.caramelo[nomeCao][cao.lado > 0 ? 0 : 1], Math.round(cao.x - cam) - 10, topo + CHAO - 12);

    for (const c of coracoes) {
      const x = Math.round(c.x - cam + Math.sin(c.vida * 6 + c.fase) * 2) - 3;
      CORACAO.forEach((linha, i) => {
        for (const m of linha.matchAll(/#+/g)) r(x + m.index, topo + c.y + i, m[0].length, 1, i ? COR.vermelho : '#ff9d94');
      });
    }

    if (naNave) return;
    let pose = 'parado';
    if (carinho > 0) pose = Math.floor(tempo * 5) % 2 ? 'carinho1' : 'carinho2';
    else if (!j.noChao || abducao) pose = 'pulo';
    else if (j.passada) pose = ['passo1', 'passo2', 'parado', 'passo2'][Math.floor(j.passada / 10) % 4];
    const heroi = sprites.heroi[pose][j.lado > 0 ? 0 : 1];
    // Os quadros de carinho são mais largos por causa do braço esticado.
    const recuo = j.lado > 0 ? 8 : heroi.width - 8;
    ctx.drawImage(heroi, Math.round(j.x - cam) - recuo, Math.round(topo + j.y) - heroi.height);
  }

  function desenhar() {
    if (!sprites) return;
    if (modo === 'titulo' || (modo === 'pausado' && retorno === 'titulo')) return desenharTitulo();
    const base = H - subsolo;
    const topo = base - CHAO;
    desenharCeu(base);
    const camera = Math.round(cam);
    const guardada = cam;
    cam = camera;
    cenario.desenharMorros(ctx, cam, W, base);
    cenario.desenharMundo(ctx, cam, W, topo);
    desenharObjetos(topo);
    desenharPersonagens(topo);
    cam = guardada;
  }

  // ---------- Laço ----------
  function laco(agora) {
    quadro = requestAnimationFrame(laco);
    const dt = Math.min(0.1, (agora - ultimo) / 1000);
    ultimo = agora;
    tempo += dt;
    if (modo === 'jogando') {
      sobra += dt;
      while (sobra >= PASSO && modo === 'jogando') {
        atualizar(PASSO);
        sobra -= PASSO;
      }
      if (modo === 'jogando' && !abducao && !saindo) verProximidade();
    }
    moverCamera(dt);
    desenhar();
  }

  function ligarLaco() {
    cancelAnimationFrame(quadro);
    if (!sprites || document.hidden || modo === 'pausado') return;
    // Quem pediu menos movimento vê a tela inicial parada.
    if (modo === 'titulo' && menosMovimento.matches) return desenhar();
    ultimo = performance.now();
    quadro = requestAnimationFrame(laco);
  }

  function mudarModo(novo) {
    modo = novo;
    soltarTudo();
    destino = null;
    ligarLaco();
  }

  function comecar() {
    if (modo !== 'titulo') return;
    modo = 'jogando';
    ligarLaco();
    avisos.aoComecar();
  }

  /** O que existe no ponto da tela em que o ponteiro está. */
  function apontado(e) {
    const caixa = tela.getBoundingClientRect();
    const x = cam + ((e.clientX - caixa.left) / caixa.width) * W;
    const y = ((e.clientY - caixa.top) / caixa.height) * H - (H - subsolo - CHAO);
    const noCao = Math.abs(x - cao.x) < 14 && y > CHAO - 20 && y < CHAO + 6;
    const naNaveMae = temOvni() && Math.abs(x - OVNI_X) < 36 && y > CHAO - 100;
    return { x, noCao, ovni: naNaveMae, lugar: y > CHAO - 90 ? lugarEm(x) : null };
  }

  // Clique ou toque: em uma porta, entra; no caramelo, faz carinho; na rua, anda até lá.
  tela.addEventListener('pointerup', (e) => {
    if (modo !== 'jogando' || abducao || saindo || carinho || e.button) return;
    const { x, noCao, lugar } = apontado(e);
    if (noCao) {
      if (caoPerto()) return fazerCarinho();
      destino = { x: cao.x - Math.sign(cao.x - j.x) * 20, carinho: true };
    } else if (perto && (lugar?.id === perto || (!lugar && Math.abs(x - j.x) < 60))) {
      interagir(); // já está na porta: qualquer clique por perto entra
    } else {
      destino = { x: limitar(lugar ? lugar.x : x, 14, LARGURA - 14), id: lugar?.id ?? null };
    }
  });
  tela.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    if (modo !== 'jogando') { tela.style.cursor = ''; return; }
    const { noCao, ovni, lugar } = apontado(e);
    tela.style.cursor = noCao || ovni || lugar ? 'pointer' : '';
  });

  /** Entra no lugar que estiver ao alcance; sem porta por perto, faz carinho no caramelo. */
  function interagir() {
    if (modo !== 'jogando' || abducao || saindo || carinho) return;
    if (perto) {
      avisos.aoEntrar(perto);
    } else if (cao.acordado) {
      fazerCarinho();
    }
  }

  document.addEventListener('visibilitychange', ligarLaco);
  menosMovimento.addEventListener('change', ligarLaco);

  // Abertura em etapas: o título em HTML já está na tela enquanto o cenário é pintado.
  const pausa = () => new Promise((ok) => { setTimeout(ok); });
  const primeiraPintura = () => new Promise((ok) => {
    if (performance.getEntriesByName('first-contentful-paint').length || document.hidden) return ok();
    const vigia = new PerformanceObserver((lista) => {
      if (!lista.getEntriesByName('first-contentful-paint').length) return;
      vigia.disconnect();
      ok();
    });
    vigia.observe({ type: 'paint', buffered: true });
    setTimeout(ok, 1000); // garantia, caso o navegador não informe a pintura
  });
  (async () => {
    // O primeiro canvas espera o navegador iniciar a parte gráfica; antes da primeira
    // pintura isso travaria a página por mais de 100 ms.
    await Promise.all([document.fonts.load(FONTE).catch(() => {}), primeiraPintura()]);
    const prontos = criarSprites();
    await pausa();
    await cenario.preparar(pausa);
    sprites = prontos;
    new ResizeObserver(medir).observe(tela.parentElement);
    ligarLaco();
  })();

  const redesenhar = () => {
    cenario.refazer();
    ctx.font = FONTE;
    desenhar();
  };
  carregarImagens().then((i) => { imagens = i; desenhar(); }, () => {});

  return {
    /** Sai da tela inicial e começa a caminhada. */
    comecar,
    interagir,
    pausar() {
      if (modo === 'pausado') return;
      retorno = modo;
      mudarModo('pausado');
    },
    continuar: () => modo === 'pausado' && mudarModo(retorno),
    voltarAoTitulo() {
      Object.assign(j, criarJogador());
      Object.assign(cao, { x: CARAMELO_X, lado: -1, acordado: false, passada: 0 });
      abducao = 0;
      naNave = false;
      saindo = false;
      coracoes.length = 0;
      esquecerLugar();
      mudarModo('titulo');
      centralizar();
      desenhar();
    },
    /** Leva o personagem direto para a porta de um lugar. Usado só pelos testes automatizados. */
    viajar(id) {
      const lugar = lugares.find((l) => l.id === id);
      comecar();
      Object.assign(j, criarJogador(), { x: lugar?.x ?? INICIO_X });
      if (cao.acordado) cao.x = j.x - 26;
      destino = null;
      abducao = 0;
      centralizar();
      desenhar();
    },
    redesenhar,
    get modo() { return modo; },
    /** Só leitura, usado pelos testes automatizados. */
    get posicao() { return { x: j.x, y: j.y, perto, caramelo: cao.acordado, cao: cao.x, cam, carinho, naNave }; },
  };
}
