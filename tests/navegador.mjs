/**
 * Testes no navegador (Chromium). `npm run test:navegador` executa seis por vez;
 * passe parte do nome para filtrar: `node tests/navegador.mjs mobile`.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { servir } from '../ferramentas/servidor.mjs';
import { curriculo } from '../js/dados/curriculo.js';
import { lugares, celulas } from '../js/jogo/mundo.js';

const servidor = await servir(0);
const URL_SITE = `http://127.0.0.1:${servidor.address().port}/`;
const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const navegador = await chromium.launch();
const COMPUTADOR = { viewport: { width: 1280, height: 800 } };
const CELULAR = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

const posicao = (p) => p.evaluate(() => globalThis.__jogo.posicao);
const naJanela = (p, texto) => p.locator('#janela', { hasText: texto }).waitFor({ timeout: 3000 });
const progresso = (dados) => ({ som: false, idioma: 'pt', celulas: [], ...dados });
const aberta = (p) => p.evaluate(() => document.querySelector('#janela').open);
/** Clica em Iniciar e espera a barra de carregamento terminar. */
async function iniciar(p) {
  await p.click('#iniciar');
  await p.waitForFunction(() => globalThis.__jogo?.modo === 'jogando');
}
/** Leva o personagem até a porta e entra. */
async function visitar(p, id) {
  await p.waitForFunction(() => globalThis.__jogo);
  await p.evaluate((i) => globalThis.__jogo.viajar(i), id);
  await p.waitForFunction((i) => globalThis.__jogo.posicao.perto === i, id);
  await p.keyboard.press('Enter');
  await p.waitForFunction(() => document.querySelector('#janela').open);
}
async function embarcar(p) {
  await p.evaluate(() => globalThis.__jogo.viajar('contato'));
  // Só anda para a direita: a nave puxa sozinha, sem botão.
  await p.keyboard.down('ArrowRight');
  await p.waitForFunction(() => document.querySelector('#janela').open);
  await p.keyboard.up('ArrowRight');
}
const semRolagem = (p, sel) => p.locator(sel).evaluate((e) => e.scrollHeight <= e.clientHeight && e.scrollWidth <= e.clientWidth + 1);
const pontoNoJogo = (p, x, acima) => p.evaluate(([gx, a]) => {
  const c = document.querySelector('#jogo');
  const r = c.getBoundingClientRect();
  const chao = c.height - (c.height > c.width ? 46 : 30);
  return { x: r.left + ((gx - globalThis.__jogo.posicao.cam) / c.width) * r.width, y: r.top + ((chao - a) / c.height) * r.height };
}, [x, acima]);

const casos = {
  async 'tela inicial: TV liga, Sair sempre foge e nunca é clicado'({ abrir }) {
    const p = await abrir(COMPUTADOR);
    assert.equal(await p.locator('.ligando').evaluate((e) => getComputedStyle(e).visibility), 'visible');
    assert.equal(await p.locator('#chiado').evaluate((e) => getComputedStyle(e).visibility), 'visible');
    await p.waitForTimeout(3400);
    assert.equal(await p.locator('#chiado').evaluate((e) => getComputedStyle(e).visibility), 'hidden');
    assert.equal(await p.locator('.ligando').evaluate((e) => getComputedStyle(e).visibility), 'hidden');
    await p.evaluate(() => { globalThis.__cliques = 0; document.querySelector('#sair').addEventListener('click', () => globalThis.__cliques++); });
    const tela = await p.locator('#tela').boundingBox();
    for (let i = 0; i < 12; i++) {
      const c = await p.locator('#sair').boundingBox();
      await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
      await p.mouse.down();
      await p.mouse.up();
      await p.waitForFunction(([x, y]) => {
        const s = document.querySelector('#sair');
        const r = s.getBoundingClientRect();
        return Math.hypot(r.x - x, r.y - y) > 50 && !s.getAnimations().length;
      }, [c.x, c.y], { timeout: 2000 });
      const d = await p.locator('#sair').boundingBox();
      assert.ok(d.x >= tela.x && d.x + d.width <= tela.x + tela.width && d.y >= tela.y && d.y + d.height <= tela.y + tela.height, 'saiu da tela');
    }
    assert.equal(await p.evaluate(() => globalThis.__cliques), 0);
  },

  async 'Iniciar mostra o carregamento e abre a rua; F5 volta à tela inicial'({ abrir }) {
    const p = await abrir(COMPUTADOR);
    assert.deepEqual(await p.locator('.titulo button').allInnerTexts(), ['Iniciar', 'Currículo rápido', 'Sair']);
    await p.click('#iniciar');
    assert.equal(await p.locator('#carregando').isVisible(), true);
    assert.equal(await p.evaluate(() => globalThis.__jogo.modo), 'titulo');
    await p.waitForFunction(() => globalThis.__jogo.modo === 'jogando');
    assert.equal(await p.locator('#carregando').isVisible(), false);
    await p.waitForFunction(() => getComputedStyle(document.querySelector('#chiado')).visibility === 'hidden', null, { timeout: 1500 });
    assert.equal(await p.locator('#aviso').isVisible(), true);
    assert.equal(await p.locator('#sair').isVisible(), false);
    const tela = await p.locator('#tela').boundingBox();
    const botao = await p.locator('.hud [data-curriculo]').boundingBox();
    assert.ok(botao.x < tela.x + 60 && botao.y < tela.y + 60);
    await p.click('.hud [data-curriculo]');
    assert.equal(await p.evaluate(() => location.hash), '#curriculo');
    await p.reload();
    assert.equal(await p.locator('#curriculo').isVisible(), false);
    assert.equal(await p.locator('.titulo h1').isVisible(), true);
    assert.equal(await p.evaluate(() => location.hash), '');
  },

  async 'teclado: anda, pula, entra, Esc volta e o caramelo segue'({ abrir }) {
    const p = await abrir(COMPUTADOR);
    await p.waitForFunction(() => globalThis.__jogo);
    await p.keyboard.press('Enter'); // começa pelo teclado
    await p.waitForFunction(() => globalThis.__jogo.modo === 'jogando');
    const antes = await posicao(p);
    await p.keyboard.down('ArrowRight');
    await p.waitForFunction(() => globalThis.__jogo.posicao.perto === 'sobre' && globalThis.__jogo.modo === 'jogando');
    await p.keyboard.up('ArrowRight');
    assert.ok((await posicao(p)).x > antes.x + 50);
    await p.keyboard.down('KeyW');
    await p.waitForFunction(() => globalThis.__jogo.posicao.y < 140);
    await p.keyboard.up('KeyW');
    await p.waitForFunction(() => globalThis.__jogo.posicao.y === 150 && globalThis.__jogo.posicao.perto);
    await p.keyboard.press('Enter');
    await naJanela(p, 'Informação confidencial');
    const parado = await posicao(p);
    await p.keyboard.press('Escape');
    await p.waitForTimeout(150);
    assert.equal((await posicao(p)).x, parado.x);
    await p.keyboard.down('ArrowRight');
    await p.waitForFunction(() => globalThis.__jogo.posicao.caramelo, null, { timeout: 6000 });
  },

  async 'espaço interage, seta para cima entra na porta e pula fora dela, multa com valor real'({ abrir }) {
    const p = await abrir(COMPUTADOR);
    await iniciar(p);
    await p.keyboard.down('ArrowUp');
    await p.waitForFunction(() => globalThis.__jogo.posicao.y < 140);
    await p.keyboard.up('ArrowUp');
    for (const tecla of ['Space', 'ArrowUp']) {
      await p.evaluate(() => globalThis.__jogo.viajar('setran'));
      await p.waitForFunction(() => globalThis.__jogo.posicao.perto === 'setran');
      await p.keyboard.press(tecla);
      await naJanela(p, 'Funções exercidas');
      assert.equal(await p.evaluate(() => document.activeElement.id), 'janela', 'X de fechar destacado');
      await p.keyboard.press('Escape');
      await p.waitForFunction(() => globalThis.__jogo.modo === 'jogando');
    }
    await p.evaluate(() => globalThis.__jogo.viajar('formacao'));
    await p.keyboard.down('ArrowRight'); // correndo, passa da velocidade
    await p.waitForFunction(() => /Multa: R\$ 195,23/.test(document.querySelector('#aviso').textContent), null, { timeout: 6000 });
    await p.keyboard.up('ArrowRight');
  },

  async 'mouse: clicar na porta entra, de longe e já na frente dela'({ abrir }) {
    const p = await abrir(COMPUTADOR);
    await iniciar(p);
    const porta = await pontoNoJogo(p, lugares[0].x, 12);
    await p.mouse.click(porta.x, porta.y);
    await p.waitForFunction(() => document.querySelector('#janela').open, null, { timeout: 6000 });
    await p.click('#janela-fechar');
    await p.waitForFunction(() => globalThis.__jogo.posicao.perto === 'sobre' && globalThis.__jogo.modo === 'jogando');
    const aqui = await pontoNoJogo(p, (await posicao(p)).x, 12);
    await p.mouse.click(aqui.x, aqui.y);
    await p.waitForFunction(() => document.querySelector('#janela').open, null, { timeout: 1000 });
  },

  async 'carinho no caramelo com clique e com Enter'({ abrir }) {
    const p = await abrir(COMPUTADOR);
    await iniciar(p);
    await p.keyboard.down('ArrowRight');
    await p.waitForFunction(() => globalThis.__jogo.posicao.x > 340);
    await p.keyboard.up('ArrowRight');
    await p.waitForTimeout(900);
    const cao = await pontoNoJogo(p, (await posicao(p)).cao, 6);
    await p.mouse.click(cao.x, cao.y);
    await p.waitForFunction(() => globalThis.__jogo.posicao.carinho > 0, null, { timeout: 2000 });
    await p.waitForFunction(() => globalThis.__jogo.posicao.carinho === 0, null, { timeout: 4000 });
    await p.keyboard.press('Enter');
    await p.waitForFunction(() => globalThis.__jogo.posicao.carinho > 0, null, { timeout: 1000 });
    const { x } = await posicao(p);
    await p.waitForTimeout(500);
    await p.keyboard.down('ArrowRight'); // andar interrompe
    await p.waitForFunction((a) => globalThis.__jogo.posicao.x > a + 10, x, { timeout: 1000 });
  },

  async 'câmera não dá tranco ao virar de lado'({ abrir }) {
    const p = await abrir(COMPUTADOR);
    await p.evaluate(() => globalThis.__jogo.viajar('surg'));
    const andar = async (tecla, ms) => { await p.keyboard.down(tecla); await p.waitForTimeout(ms); await p.keyboard.up(tecla); };
    await andar('ArrowRight', 700);
    await p.waitForTimeout(1500);
    // Só um toque na tecla: o personagem quase não anda, então o que se move é a câmera.
    const maior = p.evaluate(() => new Promise((ok) => {
      let antes = globalThis.__jogo.posicao.cam;
      let t0 = performance.now();
      const fim = t0 + 2500;
      let pico = 0;
      requestAnimationFrame(function medir(t) {
        if (t - t0 >= 100) {
          const { cam } = globalThis.__jogo.posicao;
          pico = Math.max(pico, Math.abs(cam - antes) / ((t - t0) / 1000));
          antes = cam;
          t0 = t;
        }
        if (t < fim) requestAnimationFrame(medir);
        else ok(pico);
      });
    }));
    await andar('ArrowLeft', 60);
    assert.ok(await maior < 60, `pico de ${await maior} px/s`);
  },

  async 'cada porta mostra o conteúdo certo, sem o que foi retirado'({ abrir }) {
    const p = await abrir(COMPUTADOR);
    const esperado = {
      sobre: 'Informação confidencial', formacao: 'início de 2028', setran: 'Setran',
      surg: 'SURG', habilidades: curriculo.competencias.pt[0],
      contato: 'krausmanrique@gmail.com',
    };
    for (const { id } of lugares) {
      await visitar(p, id);
      await naJanela(p, esperado[id]);
      const texto = await p.locator('#janela').innerText();
      assert.doesNotMatch(texto, /ficha da biblioteca|notificação de estágio|^ordem de serviço|triagem|docência|proficiência|interesse por tecnologia que vem/im, id);
      if (id === 'formacao') {
        const alturas = await p.locator('.periodo').evaluateAll((tds) => tds.map((td) => { const r = document.createRange(); r.selectNodeContents(td); return r.getClientRects().length; }));
        assert.ok(alturas.every((n) => n === 1), 'período quebrou a linha');
      }
      await p.click('#janela-fechar');
    }
  },

  async 'dossiê: destruir anima, fecha sozinho e está de volta na visita seguinte'({ abrir }) {
    await Promise.all(['no-preference', 'reduce'].map(async (reducedMotion) => {
      const p = await abrir({ ...COMPUTADOR, reducedMotion });
      for (let i = 0; i < 2; i++) {
        await visitar(p, 'sobre');
        await p.getByRole('button', { name: 'Ver documento' }).click();
        await naJanela(p, curriculo.pessoa.sobre.pt);
        await p.getByRole('button', { name: 'Destruir' }).click();
        if (reducedMotion !== 'reduce') await p.locator('.fragmentadora').waitFor({ timeout: 1000 });
        await p.waitForFunction(() => !document.querySelector('#janela').open, null, { timeout: 5000 });
        await p.waitForFunction(() => globalThis.__jogo.modo === 'jogando', null, { timeout: 1000 });
      }
      // Fechar no meio da animação não quebra nada.
      await visitar(p, 'sobre');
      await p.getByRole('button', { name: 'Ver documento' }).click();
      await p.getByRole('button', { name: 'Destruir' }).click();
      if (reducedMotion !== 'reduce') { await p.waitForTimeout(400); await p.keyboard.press('Escape'); }
      await visitar(p, 'formacao');
      await p.waitForTimeout(2800);
      assert.equal(await aberta(p), true);
    }));
  },

  async 'nave: personagem some, créditos começam na hora e o jogo volta ao início'({ abrir }) {
    const p = await abrir(COMPUTADOR, progresso({ celulas: celulas.map((c) => c.id) }));
    await embarcar(p);
    await naJanela(p, 'Controle de qualidade');
    assert.equal((await posicao(p)).naNave, true);
    await p.waitForTimeout(150);
    assert.ok(await p.locator('.creditos h2').evaluate((e) => getComputedStyle(e).opacity === '1'));
    assert.ok(await semRolagem(p, '#janela'));
    await p.click('#janela-fechar');
    await p.waitForFunction(() => !globalThis.__jogo.posicao.naNave, null, { timeout: 1000 });
    assert.equal(await p.locator('#iniciar').isVisible(), true);
    await iniciar(p);
    await p.keyboard.down('ArrowRight');
    await p.waitForFunction(() => globalThis.__jogo.posicao.x > 120);
  },

  async 'fim da rua sem todas as baterias: vai embora andando e aparecem os créditos'({ abrir }) {
    const p = await abrir(COMPUTADOR);
    await embarcar(p);
    await naJanela(p, 'Controle de qualidade');
    assert.equal((await posicao(p)).y, 150, 'não era para ser abduzido');
    await p.click('#janela-fechar');
    await p.waitForFunction(() => !globalThis.__jogo.posicao.naNave);
    assert.equal(await p.locator('#iniciar').isVisible(), true);
  },

  async 'coletar bateria conta e fica salvo'({ abrir }) {
    const p = await abrir(COMPUTADOR);
    await p.evaluate(() => globalThis.__jogo.viajar('sobre'));
    await p.keyboard.down('ArrowRight');
    await p.waitForFunction(() => globalThis.__jogo.posicao.x > 288);
    await p.keyboard.down('KeyW');
    await p.waitForFunction(() => document.querySelector('#contador-numero').textContent.startsWith('1/'), null, { timeout: 3000 });
    await p.reload();
    assert.match(await p.locator('#contador-numero').textContent(), /^1\//);
  },

  async 'currículo rápido: link direto, conteúdo, links em uma linha, inglês e impressão'({ abrir }) {
    const p = await abrir(COMPUTADOR, null, '#curriculo');
    const texto = await p.locator('#curriculo').innerText();
    for (const e of curriculo.experiencias) assert.ok(texto.includes(e.empresa), e.empresa);
    for (const f of curriculo.formacao) assert.ok(texto.includes(f.curso.pt), f.curso.pt);
    for (const c of curriculo.cursos) assert.ok(texto.includes(c.nome.pt), c.nome.pt);
    assert.ok(texto.includes('Tecnologia, informática, inovação, inteligência artificial.'));
    assert.deepEqual(curriculo.cursos.map((c) => c.ano), ['2018', '2017', '2016', '2015']);
    assert.doesNotMatch(texto, /nativo|remoto|proficiência|docência|2027/i);
    assert.equal(await p.locator('.cv-barra button').count(), 2);
    const links = await p.locator('#curriculo a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    assert.deepEqual(links, curriculo.contatos.map((c) => c.url));
    await Promise.all([[1280, 800], [700, 800], [641, 800], [390, 844], [320, 568]].map(async ([width, height]) => {
      const q = await abrir({ viewport: { width, height } }, null, '#curriculo');
      const topos = await q.locator('.cv-folha .contatos a').evaluateAll((as) => as.map((a) => Math.round(a.getBoundingClientRect().top)));
      assert.equal(new Set(topos).size, 1, `links quebraram em ${width}`);
      assert.ok(await q.locator('#curriculo').evaluate((e) => e.scrollWidth <= e.clientWidth), `rolagem lateral em ${width}`);
    }));
    await p.emulateMedia({ media: 'print' });
    const pdf = (await p.pdf({ preferCSSPageSize: true })).toString('latin1');
    assert.ok((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length <= 3, 'páginas demais no PDF');
    await p.emulateMedia({ media: 'screen' });
    await p.getByRole('button', { name: 'Voltar ao jogo' }).click();
    await p.waitForFunction(() => location.hash === '');
    await p.locator('#idioma').click();
    await p.click('.titulo [data-curriculo]');
    assert.match(await p.locator('#curriculo').innerText(), /Mechatronics engineer/);
    assert.equal(await p.evaluate(() => document.documentElement.lang), 'en');
  },

  async 'mobile: botões de toque andam, pulam e entram'({ abrir }) {
    const p = await abrir(CELULAR);
    const tocar = (sel, tipo) => p.locator(sel).dispatchEvent(tipo, { pointerId: 7, pointerType: 'touch', bubbles: true });
    await p.tap('#iniciar');
    await p.waitForFunction(() => globalThis.__jogo.modo === 'jogando');
    const x0 = (await posicao(p)).x;
    await tocar('[data-tecla=direita]', 'pointerdown');
    await p.waitForFunction(() => globalThis.__jogo.posicao.perto === 'sobre' && globalThis.__jogo.modo === 'jogando');
    await tocar('[data-tecla=direita]', 'pointerup');
    assert.ok((await posicao(p)).x > x0);
    await tocar('#pulo', 'pointerdown');
    await p.waitForFunction(() => globalThis.__jogo.posicao.y < 140);
    await tocar('#pulo', 'pointerup');
    await p.waitForFunction(() => globalThis.__jogo.posicao.y === 150);
    await p.tap('#acao');
    await naJanela(p, 'Informação confidencial');
  },

  async 'setas escolhem na tela inicial: portátil e teclado'({ abrir }) {
    const p = await abrir(CELULAR);
    await p.waitForFunction(() => globalThis.__jogo);
    const marcada = () => p.locator('.titulo .escolhida').innerText();
    assert.equal(await marcada(), 'Iniciar');
    await p.tap('.direcional .baixo');
    assert.equal(await marcada(), 'Currículo rápido');
    await p.tap('#acao');
    await p.locator('#curriculo').waitFor();
    await p.keyboard.press('Escape');
    await p.locator('#curriculo').waitFor({ state: 'hidden' });
    await p.tap('.direcional .cima');
    assert.equal(await marcada(), 'Iniciar');
    await p.tap('#pulo');
    await p.waitForFunction(() => globalThis.__jogo.modo === 'jogando');
    await p.evaluate(() => globalThis.__jogo.viajar('sobre'));
    await p.waitForFunction(() => globalThis.__jogo.posicao.perto === 'sobre');
    await p.tap('.direcional .cima'); // na frente da porta, entra
    await p.waitForFunction(() => document.querySelector('#janela').open);
    await p.waitForTimeout(400);
    assert.equal(await p.locator('.pasta.aberta').count(), 0, 'o toque atravessou para a janela');

    const c = await abrir(COMPUTADOR);
    await c.waitForFunction(() => globalThis.__jogo);
    await c.keyboard.press('ArrowDown');
    await c.keyboard.press('ArrowDown');
    assert.equal(await c.locator('.titulo .escolhida').innerText(), 'Currículo rápido');
    await c.keyboard.press('Enter');
    await c.locator('#curriculo').waitFor();
  },

  async 'janela estreita no computador também é portátil; créditos voltam ao início'({ abrir }) {
    const p = await abrir({ viewport: { width: 400, height: 800 } });
    await p.waitForFunction(() => globalThis.__jogo);
    assert.equal(await p.locator('.titulo .escolhida').innerText(), 'Iniciar');
    await visitar(p, 'contato');
    await p.click('text=Créditos');
    await naJanela(p, 'Obrigado por jogar');
    assert.ok(await semRolagem(p, '#janela'));
    await p.click('text=Voltar para o início');
    await p.waitForFunction(() => globalThis.__jogo.modo === 'titulo' && !document.querySelector('#janela').open);
    assert.equal(await p.locator('#iniciar').isVisible(), true);
    assert.equal(await p.locator('.titulo .escolhida').innerText(), 'Iniciar');
    await iniciar(p);
    await p.waitForFunction(() => /Ande para a direita/.test(document.querySelector('#aviso').textContent));
  },

  async 'B funciona com uma seta segurada'({ abrir }) {
    const p = await abrir(CELULAR);
    await iniciar(p);
    await p.evaluate(() => globalThis.__jogo.viajar('sobre'));
    await p.waitForFunction(() => globalThis.__jogo.posicao.perto === 'sobre');
    const cdp = await p.context().newCDPSession(p);
    const meio = async (sel, id) => { const r = await p.locator(sel).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, id }; };
    const seta = await meio('.direcional .baixo', 0);
    const b = await meio('#acao', 1);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [seta] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [seta, b] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [b] });
    await p.waitForFunction(() => document.querySelector('#janela').open);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  },

  async 'TV no computador e portátil roxo no celular e no tablet'({ abrir }) {
    await Promise.all([[COMPUTADOR, false], [CELULAR, true], [{ ...CELULAR, viewport: { width: 1024, height: 768 } }, true], [{ ...CELULAR, viewport: { width: 768, height: 1024 } }, true], [{ ...CELULAR, viewport: { width: 320, height: 568 } }, true], [{ ...CELULAR, viewport: { width: 360, height: 640 } }, true], [{ ...CELULAR, viewport: { width: 844, height: 390 } }, true]].map(async ([opcoes, portatil]) => {
      const p = await abrir(opcoes);
      assert.equal(await p.locator('.direcional').isVisible(), portatil);
      assert.equal(await p.locator('.seletores').isVisible(), !portatil);
      assert.equal(await p.locator('body').evaluate((e) => getComputedStyle(e).backgroundColor), portatil ? 'rgb(106, 69, 168)' : 'rgb(34, 28, 38)');
      assert.equal(await p.locator('.desenho:visible').count(), 2);
      if (portatil) {
        const [tela, janela] = await p.evaluate(() => [document.querySelector('#tela').getBoundingClientRect(), [innerWidth, innerHeight]].map((v) => (Array.isArray(v) ? v[0] * v[1] : v.width * v.height)));
        const livres = await p.locator('.desenho:visible, .chave, .direcional button, .acoes-toque b').evaluateAll((es) => es.every((a, i) => es.every((b, k) => {
          if (k <= i) return true;
          const [x, y] = [a.getBoundingClientRect(), b.getBoundingClientRect()];
          return x.right <= y.left + 0.5 || y.right <= x.left + 0.5 || x.bottom <= y.top + 0.5 || y.bottom <= x.top + 0.5;
        })));
        assert.ok(livres, 'controles sobrepostos');
        assert.ok(tela / janela > 0.62, `tela pequena no portátil: ${tela / janela}`);
      }
    }));
  },

  async 'nenhuma largura cria rolagem lateral ou botão fora da tela; contato e créditos não rolam'({ abrir }) {
    const tamanhos = [[320, 568], [360, 640], [390, 844], [844, 390], [667, 375], [768, 1024], [1024, 768], [1024, 600], [1353, 520], [1366, 657], [1920, 1080]];
    await Promise.all(tamanhos.map(async ([width, height]) => {
      const toque = width < 1000 || height === 768;
      const p = await abrir({ viewport: { width, height }, hasTouch: toque, isMobile: toque });
      const conferir = async (onde) => {
        const fora = await p.evaluate(() => {
          const raiz = document.querySelector('dialog[open]') ?? document.body;
          const ruins = [...raiz.querySelectorAll('button, a, h1, h2, #contador')].filter((e) => {
            const c = e.getBoundingClientRect();
            return c.width && getComputedStyle(e).visibility !== 'hidden' && !e.matches('.pular-para') && (c.left < -1 || c.right > innerWidth + 1);
          }).map((e) => e.id || e.textContent);
          if (document.documentElement.scrollWidth > innerWidth) ruins.push('rolagem da página');
          if (raiz !== document.body && raiz.scrollWidth > raiz.clientWidth + 1) ruins.push(`rolagem da janela ${raiz.className}`);
          return ruins;
        });
        assert.deepEqual(fora, [], `${width}x${height} em ${onde}`);
      };
      // O nome e os botões entram deslizando: mede depois que param.
      await p.waitForFunction(() => [...document.querySelectorAll('.titulo > *')].every((e) => !e.getAnimations().length));
      await conferir('título');
      for (const { id } of lugares) {
        await visitar(p, id);
        if (id === 'sobre') await p.getByRole('button', { name: 'Ver documento' }).click();
        await p.waitForTimeout(id === 'contato' ? 1700 : 50); // o crachá balança ao entrar
        await conferir(id);
        assert.ok(await semRolagem(p, '#janela'), `${id} rola em ${width}x${height}`);
        if (id === 'habilidades' && !toque) {
          const topos = await p.locator('.itens li').evaluateAll((es) => es.map((e) => Math.round(e.getBoundingClientRect().top)));
          assert.equal(new Set(topos).size, 1, `competências quebraram em ${width}x${height}`);
        }
        if (id === 'contato') {
          const cartao = await p.locator('.cracha').boundingBox();
          assert.ok(cartao.y > 0 && cartao.y + cartao.height <= height, `crachá cortado em ${width}x${height}`);
          await p.getByRole('button', { name: 'Créditos' }).click();
          await p.waitForTimeout(1100);
          assert.ok(await semRolagem(p, '#janela'), `créditos rolam em ${width}x${height}`);
        }
        await p.click('#janela-fechar');
      }
      await conferir('jogo');
      await p.click('.hud [data-curriculo]');
      await conferir('currículo rápido');
      await p.context().close();
    }));
  },

  async 'acessibilidade: axe sem violações em todas as telas'({ abrir }) {
    await Promise.all([COMPUTADOR, CELULAR].map(async (opcoes) => {
      const p = await abrir({ ...opcoes, reducedMotion: 'reduce', bypassCSP: true });
      await p.addScriptTag({ path: AXE });
      const conferir = async (onde) => {
        const falhas = await p.evaluate(async () => {
          const r = await globalThis.axe.run(document, { resultTypes: ['violations'] });
          return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`);
        });
        assert.deepEqual(falhas, [], onde);
      };
      await conferir('título');
      for (const { id } of lugares) {
        await visitar(p, id);
        await conferir(id);
        if (id === 'sobre') {
          await p.getByRole('button', { name: 'Ver documento' }).click();
          await conferir('dossiê aberto');
        }
        if (id === 'contato') {
          await p.getByRole('button', { name: 'Créditos' }).click();
          await conferir('créditos');
        }
        await p.click('#janela-fechar');
      }
      await conferir('jogo');
      await p.click('.hud [data-curriculo]');
      await conferir('currículo rápido');
    }));
  },

  async 'regressão: dados salvos inválidos, foco na chave de som e impressão'({ abrir }) {
    const p = await abrir(COMPUTADOR, { ...progresso({ celulas: [...celulas.map((c) => c.id), 1, 99] }), visitados: ['sobre'], recorde: 9 });
    assert.equal(await p.locator('#contador-numero').textContent(), '12/12');
    await iniciar(p);
    await p.locator('#som').click();
    await p.keyboard.down('KeyW');
    await p.waitForFunction(() => globalThis.__jogo.posicao.y < 140);
    await p.keyboard.up('KeyW');
    const paginas = await p.pdf();
    assert.ok(paginas.length > 20000, 'Ctrl+P no jogo saiu em branco');
  },

  async 'tela inicial inteira em celular pequeno, tablet e notebook com zoom de 200%'({ abrir }) {
    const celular = (width, height) => ({ ...CELULAR, viewport: { width, height } });
    await Promise.all([{ viewport: { width: 683, height: 384 } }, { viewport: { width: 1366, height: 600 } }, { viewport: { width: 1920, height: 950 } }, COMPUTADOR, celular(320, 568), celular(360, 640), celular(667, 375), celular(1024, 768), celular(768, 1024)].map(async (opcoes) => {
      const p = await abrir(opcoes);
      const tela = await p.locator('#tela').boundingBox();
      for (const alvo of ['.titulo h1', '#iniciar', '.titulo [data-curriculo]', '#sair']) {
        const c = await p.locator(alvo).boundingBox();
        assert.ok(c.y >= tela.y + 8 && c.y + c.height <= tela.y + tela.height, `${alvo} cortado em ${opcoes.viewport.width}x${opcoes.viewport.height}`);
      }
    }));
  },

  async 'com janela aberta o jogo para de consumir quadros'({ abrir }) {
    const p = await abrir(COMPUTADOR);
    await p.evaluate(() => {
      const original = CanvasRenderingContext2D.prototype.drawImage;
      globalThis.__copias = 0;
      CanvasRenderingContext2D.prototype.drawImage = function (...a) { globalThis.__copias++; return original.apply(this, a); };
    });
    await p.waitForFunction(() => globalThis.__copias > 0);
    await visitar(p, 'sobre');
    await p.waitForTimeout(100);
    const antes = await p.evaluate(() => globalThis.__copias);
    await p.waitForTimeout(400);
    assert.equal(await p.evaluate(() => globalThis.__copias), antes);
  },
};

const filtro = process.argv[2] ?? '';
const SIMULTANEOS = 6; // mais do que isso deixa o jogo lento e os tempos pouco confiáveis
const fila = Object.entries(casos).filter(([nome]) => nome.includes(filtro));
const resultados = [];
async function executar([nome, caso]) {
  const contextos = [];
  const erros = [];
  const abrir = async (opcoes, salvo = null, hash = '') => {
    const c = await navegador.newContext({ locale: 'pt-BR', ...opcoes });
    contextos.push(c);
    const p = await c.newPage();
    p.setDefaultTimeout(8000);
    p.on('console', (m) => ['error', 'warning'].includes(m.type()) && erros.push(m.text()));
    p.on('pageerror', (e) => erros.push(e.message));
    p.on('request', (r) => !r.url().startsWith(URL_SITE) && !r.url().startsWith('data:') && erros.push(`pedido externo: ${r.url()}`));
    if (salvo) await c.addInitScript((s) => localStorage.setItem('curriculo-manrique', s), JSON.stringify(salvo));
    await p.goto(URL_SITE + hash, { waitUntil: 'load' });
    return p;
  };
  try {
    await caso({ abrir });
    assert.deepEqual(erros, [], 'erros no console');
    console.log(`ok     ${nome}`);
    return true;
  } catch (e) {
    console.log(`FALHOU ${nome}\n       ${e.message.split('\n').slice(0, 14).join('\n       ')}`);
    return false;
  } finally {
    await Promise.all(contextos.map((c) => c.close().catch(() => {})));
  }
}
await Promise.all(Array.from({ length: SIMULTANEOS }, async () => {
  while (fila.length) resultados.push(await executar(fila.shift()));
}));
await navegador.close();
servidor.close();
console.log(`${resultados.filter(Boolean).length}/${resultados.length} testes passaram`);
process.exitCode = resultados.every(Boolean) ? 0 : 1;
