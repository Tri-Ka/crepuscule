// Fichiers du jeu (dist/) : ETag pour éviter de retélécharger, texte compressé en brotli ou gzip.
// Les versions compressées sont gardées en mémoire tant que le fichier ne change pas (200 au plus).

import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { DIST } from '../config.mjs';

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.apk': 'application/vnd.android.package-archive',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.wav': 'audio/wav',
    '.mp3': 'audio/mpeg',
    '.ogg': 'audio/ogg',
    '.woff2': 'font/woff2',
};

const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.svg', '.txt', '.webmanifest']);
const MIN_COMPRESS_BYTES = 1024;
const CACHE_MAX_ENTRIES = 200;

/** Versions compressées : « fichier|algorithme » → { etag, body }. Le plus ancien sort en premier. */
const compressedCache = new Map();

/**
 * Sert un fichier de dist/.
 *
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @param {string} urlPath
 */
export function serveStatic(req, res, urlPath) {
    const file = resolveFile(urlPath);

    if (!file) {
        res.writeHead(404);
        return res.end('Introuvable');
    }

    const extension = path.extname(file).toLowerCase();
    const size = statSync(file).size;
    const etag = etagOf(file);
    const headers = headersFor(extension, etag);

    if (req.headers['if-none-match'] === etag) {
        res.writeHead(304, headers);
        return res.end();
    }

    const algorithm = acceptedEncoding(req);

    if (algorithm && COMPRESSIBLE.has(extension) && size > MIN_COMPRESS_BYTES) {
        const body = compressed(file, algorithm, etag);
        res.writeHead(200, { ...headers, 'Content-Encoding': algorithm, 'Content-Length': body.length });
        return res.end(body);
    }

    res.writeHead(200, { ...headers, 'Content-Length': size });
    createReadStream(file).pipe(res);
}

/**
 * Fichier demandé dans dist/, ou null s'il n'existe pas ou sort de dist/.
 * Les adresses courtes (/regles, /admin) mènent à la page .html du même nom.
 *
 * @param {string} urlPath
 * @returns {string|null}
 */
function resolveFile(urlPath) {
    let relative = decodeURIComponent(urlPath.split('?')[0]);

    if (relative === '/' || relative === '') {
        relative = '/index.html';
    }
    if (/^\/[a-z-]+$/.test(relative) && existsSync(path.join(DIST, `${relative}.html`))) {
        relative = `${relative}.html`;
    }

    const file = path.normalize(path.join(DIST, relative));
    const isServable = file.startsWith(DIST) && existsSync(file) && statSync(file).isFile();

    return isServable ? file : null;
}

/** Version d'un fichier : taille et date de modification. */
function etagOf(file) {
    const stats = statSync(file);

    return `"${stats.size.toString(36)}-${Math.floor(stats.mtimeMs).toString(36)}"`;
}

/** En-têtes communs : les pages sont revalidées à chaque fois, le reste est gardé une semaine. */
function headersFor(extension, etag) {
    return {
        'Content-Type': MIME_TYPES[extension] ?? 'application/octet-stream',
        'Cache-Control': extension === '.html' ? 'no-cache' : 'public, max-age=604800',
        ETag: etag,
        Vary: 'Accept-Encoding',
    };
}

/** Compression acceptée par le navigateur : 'br', 'gzip' ou ''. */
function acceptedEncoding(req) {
    const accepted = String(req.headers['accept-encoding'] ?? '');

    if (/\bbr\b/.test(accepted)) {
        return 'br';
    }

    return /\bgzip\b/.test(accepted) ? 'gzip' : '';
}

/** Version compressée du fichier, prise dans le cache ou calculée. */
function compressed(file, algorithm, etag) {
    const key = `${file}|${algorithm}`;
    const cached = compressedCache.get(key);

    if (cached && cached.etag === etag) {
        return cached.body;
    }

    const body = compress(readFileSync(file), algorithm);

    compressedCache.delete(key);
    compressedCache.set(key, { etag, body });

    if (compressedCache.size > CACHE_MAX_ENTRIES) {
        compressedCache.delete(compressedCache.keys().next().value);
    }

    return body;
}

function compress(content, algorithm) {
    if (algorithm === 'gzip') {
        return zlib.gzipSync(content, { level: 9 });
    }

    return zlib.brotliCompressSync(content, {
        params: {
            [zlib.constants.BROTLI_PARAM_QUALITY]: 9,
            [zlib.constants.BROTLI_PARAM_SIZE_HINT]: content.length,
        },
    });
}
