/** Servidor local sem dependências: `npm start` e abra http://localhost:5501 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

export function servir(porta) {
  const servidor = createServer(async (req, res) => {
    try {
      const caminho = decodeURIComponent(new URL(req.url, 'http://local').pathname);
      const arquivo = normalize(join(RAIZ, caminho.endsWith('/') ? `${caminho}index.html` : caminho));
      const tipo = TIPOS[extname(arquivo)];
      if (!arquivo.startsWith(RAIZ.endsWith(sep) ? RAIZ : RAIZ + sep) || !tipo) throw new Error('fora do site');
      const dados = await readFile(arquivo);
      res.writeHead(200, { 'Content-Type': tipo, 'Cache-Control': 'no-cache' }).end(dados);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Não encontrado');
    }
  });
  return new Promise((ok, erro) => servidor.once('error', erro).listen(porta, '127.0.0.1', () => ok(servidor)));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const porta = Number(process.env.PORT) || 5501;
  await servir(porta);
  console.log(`Currículo no ar: http://localhost:${porta}`);
}
