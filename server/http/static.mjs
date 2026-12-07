// Distribution des fichiers statiques et cache des versions compressées.
import zlib from 'node:zlib';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { DIST } from '../config.mjs';

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.wav': 'audio/wav',
    '.mp3': 'audio/mpeg',
    '.ogg': 'audio/ogg',
    '.woff2': 'font/woff2',
};
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.svg', '.txt', '.webmanifest']);
const ZCACHE = new Map();

function compressedFile(file, algo, etag) {
    const key = `${file}|${algo}`;
    let hit = ZCACHE.get(key);
    if (!hit || hit.etag !== etag) {
        const raw = readFileSync(file);
        let body;
        if (algo === 'br') {
            body = zlib.brotliCompressSync(raw, {
                params: {
                    [zlib.constants.BROTLI_PARAM_QUALITY]: 9,
                    [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length,
                },
            });
        } else {
            body = zlib.gzipSync(raw, { level: 9 });
        }
        ZCACHE.delete(key);
        hit = { etag, body };
        ZCACHE.set(key, hit);
        if (ZCACHE.size > 200) {
            ZCACHE.delete(ZCACHE.keys().next().value);
        }
    }
    ZCACHE.delete(key);
    ZCACHE.set(key, hit);
    return hit.body;
}

/**
 * Sert un fichier statique, éventuellement compressé.
 * @param {object} req Requête HTTP.
 * @param {object} res Réponse HTTP.
 * @param {string} urlPath Chemin demandé.
 * @returns {object|undefined} Résultat de la réponse si elle est terminée.
 */
export function serveStatic(req, res, urlPath) {
    let rel = decodeURIComponent(urlPath.split('?')[0]);
    if (rel === '/' || rel === '') {
        rel = '/index.html';
    }
    if (/^\/[a-z-]+$/.test(rel) && existsSync(path.join(DIST, `${rel}.html`))) {
        rel = `${rel}.html`;
    }
    const file = path.normalize(path.join(DIST, rel));
    if (!file.startsWith(DIST) || !existsSync(file) || !statSync(file).isFile()) {
        res.writeHead(404);
        return res.end('Introuvable');
    }
    const ext = path.extname(file).toLowerCase();
    const stats = statSync(file);
    const etag = `"${stats.size.toString(36)}-${Math.floor(stats.mtimeMs).toString(36)}"`;
    const head = {
        'Content-Type': MIME[ext] ?? 'application/octet-stream',
        'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=604800',
        ETag: etag,
        Vary: 'Accept-Encoding',
    };
    if (req.headers['if-none-match'] === etag) {
        res.writeHead(304, head);
        return res.end();
    }
    const encoding = String(req.headers['accept-encoding'] ?? '');
    let algo = '';
    if (/\bbr\b/.test(encoding)) {
        algo = 'br';
    } else if (/\bgzip\b/.test(encoding)) {
        algo = 'gzip';
    }
    if (algo && COMPRESSIBLE.has(ext) && stats.size > 1024) {
        const body = compressedFile(file, algo, etag);
        res.writeHead(200, { ...head, 'Content-Encoding': algo, 'Content-Length': body.length });
        return res.end(body);
    }
    res.writeHead(200, { ...head, 'Content-Length': stats.size });
    createReadStream(file).pipe(res);
}
