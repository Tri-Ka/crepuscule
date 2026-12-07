import zlib from 'node:zlib';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { DIST } from '../config.mjs';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2',
};

export function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath.split('?')[0]);
  if (rel === '/' || rel === '') rel = '/index.html';
  if (/^\/[a-z-]+$/.test(rel) && existsSync(path.join(DIST, `${rel}.html`))) rel = `${rel}.html`;   // adresses courtes : /regles, /admin
  const file = path.normalize(path.join(DIST, rel));
  if (!file.startsWith(DIST) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); return res.end('Introuvable'); }
  const ext = path.extname(file).toLowerCase(), st = statSync(file);
  // ETag : une page déjà en cache n'est pas retéléchargée (le jeu fait 2,4 Mo) tant qu'elle n'a pas changé
  const etag = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`;
  const head = { 'Content-Type': MIME[ext] ?? 'application/octet-stream', 'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=604800', ETag: etag, Vary: 'Accept-Encoding' };
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, head); return res.end(); }
  // texte (page, scripts, données) compressé en brotli ou gzip, gardé en mémoire tant que le fichier ne change pas
  const enc = String(req.headers['accept-encoding'] ?? ''), algo = /\bbr\b/.test(enc) ? 'br' : /\bgzip\b/.test(enc) ? 'gzip' : '';
  if (algo && COMPRESSIBLE.has(ext) && st.size > 1024) {
    const key = `${file}|${algo}`;
    let hit = ZCACHE.get(key);
    if (!hit || hit.etag !== etag) {
      const raw = readFileSync(file);
      const body = algo === 'br' ? zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length } }) : zlib.gzipSync(raw, { level: 9 });
      ZCACHE.delete(key);
      ZCACHE.set(key, hit = { etag, body });
      if (ZCACHE.size > 200) ZCACHE.delete(ZCACHE.keys().next().value);
    }
    ZCACHE.delete(key); ZCACHE.set(key, hit);
    res.writeHead(200, { ...head, 'Content-Encoding': algo, 'Content-Length': hit.body.length });
    return res.end(hit.body);
  }
  res.writeHead(200, { ...head, 'Content-Length': st.size });
  createReadStream(file).pipe(res);
}
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.svg', '.txt', '.webmanifest']);
const ZCACHE = new Map();

