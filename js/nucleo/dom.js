/**
 * Cria elementos sem innerHTML: el('p.classe', { atributos }, ...filhos).
 * Propriedades começadas por "on" viram ouvintes de evento.
 */
export function el(seletor, props, ...filhos) {
  const [tag, ...classes] = seletor.split('.');
  const no = document.createElement(tag);
  if (classes.length) no.className = classes.join(' ');
  for (const [nome, valor] of Object.entries(props ?? {})) {
    if (valor == null || valor === false) continue;
    if (nome.startsWith('on')) no.addEventListener(nome.slice(2), valor);
    else no.setAttribute(nome, valor === true ? '' : valor);
  }
  no.append(...filhos.flat().filter((f) => f != null && f !== false));
  return no;
}

export const $ = (seletor, raiz = document) => raiz.querySelector(seletor);

export const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');

const SVG = 'http://www.w3.org/2000/svg';

/** Desenha um ícone em pixel art a partir de linhas de texto ("#" = pixel cheio). */
export function iconePixel(linhas) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', `0 0 ${linhas[0].length} ${linhas.length}`);
  svg.setAttribute('class', 'icone');
  svg.setAttribute('aria-hidden', 'true');
  let d = '';
  linhas.forEach((linha, y) => {
    for (const trecho of linha.matchAll(/#+/g)) d += `M${trecho.index} ${y}h${trecho[0].length}v1h-${trecho[0].length}z`;
  });
  const caminho = document.createElementNS(SVG, 'path');
  caminho.setAttribute('d', d);
  caminho.setAttribute('fill', 'currentColor');
  svg.append(caminho);
  return svg;
}

/** O site está desenhado como portátil (Game Boy)? Mesma condição de css/console.css: vale também para janela estreita no computador. */
export const portatil = matchMedia('(hover: none) and (pointer: coarse), (max-width: 700px) and (min-height: 560px)');
