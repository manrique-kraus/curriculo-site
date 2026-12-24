import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { curriculo } from '../js/dados/curriculo.js';
import { textos } from '../js/dados/textos.js';
import { CHAO, LARGURA, INICIO_X, celulas, encosta, lugares, multa, plataformas } from '../js/jogo/mundo.js';
import { criarJogador, moverJogador } from '../js/jogo/jogador.js';

const DT = 1 / 120;
const nada = { direcao: 0, pular: false, pularAgora: false, baixo: false };
const simular = (j, comandos, segundos) => {
  for (let t = 0; t < segundos; t += DT) moverJogador(j, comandos, DT);
  return j;
};

function percorrer(valor, visitar, caminho = '') {
  if (!valor || typeof valor !== 'object') return;
  visitar(valor, caminho);
  for (const [k, v] of Object.entries(valor)) percorrer(v, visitar, `${caminho}.${k}`);
}

test('todo texto tem português e inglês preenchidos', () => {
  for (const [nome, fonte] of Object.entries({ curriculo, textos })) {
    percorrer(fonte, (v, caminho) => {
      if (!('pt' in v) && !('en' in v)) return;
      assert.ok(v.pt?.length && v.en?.length, `${nome}${caminho}`);
      if (Array.isArray(v.pt)) assert.equal(v.pt.length, v.en.length, `${nome}${caminho}`);
    });
  }
});

test('contatos usam https ou mailto e as experiências dos painéis existem', () => {
  for (const c of curriculo.contatos) assert.match(c.url, /^(https:\/\/|mailto:)/);
  const ids = curriculo.experiencias.map((e) => e.id);
  for (const id of ['surg', 'setran']) assert.ok(ids.includes(id), id);
});

test('nenhum documento pessoal aparece nos dados', () => {
  const tudo = JSON.stringify([curriculo, textos]);
  assert.doesNotMatch(tudo, /\d{3}\.\d{3}\.\d{3}-\d{2}|\b\d{5}-?\d{3}\b(?!\d)/);
});

test('todos os lugares têm nome e cabem no mapa', () => {
  for (const l of lugares) {
    assert.ok(textos.lugares[l.id], l.id);
    assert.ok(l.de < l.x && l.x < l.ate && l.ate < LARGURA, l.id);
  }
});

test('andar acelera, correr é mais rápido e a borda do mapa segura', () => {
  const direita = { ...nada, direcao: 1 };
  const j = simular(criarJogador(), direita, 0.5);
  assert.ok(j.vx > 80 && j.vx <= 92.01);
  simular(j, direita, 1.5);
  assert.ok(j.vx > 140);
  simular(j, direita, 40);
  assert.equal(j.x, LARGURA - 12);
  assert.equal(j.y, CHAO);
});

test('multa segue o Código de Trânsito, com a tolerância do radar', () => {
  assert.deepEqual([40, 47, 48, 55, 56, 67, 68].map((v) => multa(v, 40)), [0, 0, 130.16, 130.16, 195.23, 195.23, 880.41]);
});

test('pula, pousa em plataforma e desce dela', () => {
  const p = plataformas[0];
  const j = Object.assign(criarJogador(), { x: p.x + 10 });
  moverJogador(j, { ...nada, pular: true, pularAgora: true }, DT);
  simular(j, { ...nada, pular: true }, 1.5);
  assert.equal(j.y, p.y);
  moverJogador(j, { ...nada, baixo: true }, DT);
  simular(j, nada, 1);
  assert.equal(j.y, CHAO);
});

test('todas as baterias podem ser alcançadas a partir do chão', () => {
  const pegas = new Set();
  const vistos = new Set();
  const fila = [{ x: 0, y: CHAO, w: LARGURA }];
  while (fila.length) {
    const s = fila.pop();
    const chave = `${s.x},${s.y}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    for (let x = Math.max(12, s.x); x <= Math.min(LARGURA - 12, s.x + s.w); x += 6) {
      for (const direcao of [-1, 0, 1]) {
        const j = Object.assign(criarJogador(), { x, y: s.y, vx: direcao * 92, lado: direcao || 1 });
        moverJogador(j, { ...nada, direcao, pular: true, pularAgora: true }, DT);
        for (let t = 0; t < 1.6 && !j.noChao; t += DT) {
          moverJogador(j, { ...nada, direcao, pular: true }, DT);
          for (const c of celulas) if (encosta(j, c)) pegas.add(c.id);
        }
        const pouso = plataformas.find((p) => p.y === j.y && j.x + 5 >= p.x && j.x - 5 <= p.x + p.w);
        if (pouso) fila.push(pouso);
      }
    }
  }
  assert.deepEqual(celulas.map((c) => c.id).filter((id) => !pegas.has(id)), []);
  assert.equal(vistos.size, plataformas.length + 1, 'há plataforma inalcançável');
  assert.ok(INICIO_X > 0);
});

test('index.html só aponta para arquivos que existem e pré-carrega todos os módulos', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const [, caminho] of html.matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) {
    assert.ok(existsSync(new URL(`../${caminho}`, import.meta.url)), caminho);
  }
  for (const arquivo of readdirSync(new URL('../js', import.meta.url), { recursive: true })) {
    if (arquivo.endsWith('.js')) assert.ok(html.includes(`./js/${arquivo.replaceAll('\\', '/')}`), arquivo);
  }
});
