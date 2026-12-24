import { celulas } from '../jogo/mundo.js';

/** Preferências e progresso, guardados no navegador do visitante. */
const CHAVE = 'curriculo-manrique';

const padrao = () => ({
  som: true,
  idioma: globalThis.navigator?.language?.toLowerCase().startsWith('pt') === false ? 'en' : 'pt',
  celulas: [],
});

function carregar() {
  const base = padrao();
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE)) ?? {};
    if (typeof salvo.som === 'boolean') base.som = salvo.som;
    if (salvo.idioma === 'pt' || salvo.idioma === 'en') base.idioma = salvo.idioma;
    // Só ids que existem, sem repetição.
    if (Array.isArray(salvo.celulas)) base.celulas = celulas.map((c) => c.id).filter((id) => salvo.celulas.includes(id));
  } catch {
    // Sem armazenamento (aba anônima, bloqueio): o jogo funciona sem salvar.
  }
  return base;
}

export const estado = carregar();

export function salvar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(estado));
  } catch {
    // idem
  }
}
