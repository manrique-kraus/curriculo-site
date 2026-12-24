import { textos } from '../dados/textos.js';
import { estado, salvar } from './estado.js';

const ouvintes = new Set();

/** Escolhe a versão do idioma atual. Aceita texto simples ou { pt, en }. */
export const t = (valor) =>
  valor && typeof valor === 'object' && 'pt' in valor ? valor[estado.idioma] : valor;

/** Avisa quando o idioma mudar. */
export const aoMudarIdioma = (fn) => ouvintes.add(fn);

/** Atualiza os textos fixos do HTML marcados com data-t / data-t-rotulo. */
export function aplicarIdioma() {
  document.documentElement.lang = estado.idioma === 'pt' ? 'pt-BR' : 'en';
  document.title = t(textos.tituloPagina);
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(textos[el.dataset.t]);
  for (const el of document.querySelectorAll('[data-t-rotulo]')) {
    el.setAttribute('aria-label', t(textos[el.dataset.tRotulo]));
  }
}

export function mudarIdioma(idioma) {
  estado.idioma = idioma;
  salvar();
  aplicarIdioma();
  for (const fn of ouvintes) fn();
}
