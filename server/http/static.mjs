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

/**
 * Compresse le contenu avec l'algorithme demandé.
 * @param {Buffer} content Contenu du fichier.
 * @param {string} algorithm Algorithme de compression.
 * @returns {Buffer} Contenu compressé.
 */
function compressContent(content, algorithm) {
    if (algorithm === 'br') {
        return zlib.brotliCompressSync(content, {
            params: {
                [zlib.constants.BROTLI_PARAM_QUALITY]: 9,
                [zlib.constants.BROTLI_PARAM_SIZE_HINT]: content.length,
            },
        });
    }

    return zlib.gzipSync(content, { level: 9 });
}

/**
 * Obtient une version compressée et actualise son entrée dans le cache.
 * @param {string} file Chemin du fichier.
 * @param {string} algorithm Algorithme de compression.
 * @param {string} etag Version du fichier.
 * @returns {Buffer} Contenu compressé.
 */
function compressedFile(file, algorithm, etag) {
    const key = `${file}|${algorithm}`;
    let entry = ZCACHE.get(key);

    if (!entry || entry.etag !== etag) {
        const content = readFileSync(file);
        const body = compressContent(content, algorithm);
        ZCACHE.delete(key);
        entry = { etag, body };
        ZCACHE.set(key, entry);
        if (ZCACHE.size > 200) {
            ZCACHE.delete(ZCACHE.keys().next().value);
        }
    }

    ZCACHE.delete(key);
    ZCACHE.set(key, entry);
    return entry.body;
}

/**
 * Résout le chemin demandé en prenant en charge les pages HTML implicites.
 * @param {string} urlPath Chemin demandé.
 * @returns {string} Chemin normalisé du fichier.
 */
function resolveFile(urlPath) {
    let relativePath = decodeURIComponent(urlPath.split('?')[0]);

    if (relativePath === '/' || relativePath === '') {
        relativePath = '/index.html';
    }
    if (/^\/[a-z-]+$/.test(relativePath) && existsSync(path.join(DIST, `${relativePath}.html`))) {
        relativePath = `${relativePath}.html`;
    }

    return path.normalize(path.join(DIST, relativePath));
}

/**
 * Construit les en-têtes communs aux réponses pour un fichier.
 * @param {string} extension Extension du fichier.
 * @param {string} etag Version du fichier.
 * @returns {object} En-têtes HTTP.
 */
function createHeaders(extension, etag) {
    return {
        'Content-Type': MIME[extension] ?? 'application/octet-stream',
        'Cache-Control': extension === '.html' ? 'no-cache' : 'public, max-age=604800',
        ETag: etag,
        Vary: 'Accept-Encoding',
    };
}

/**
 * Choisit l'algorithme accepté par la requête.
 * @param {object} request Requête HTTP.
 * @returns {string} Algorithme choisi ou chaîne vide.
 */
function selectEncoding(request) {
    const encoding = String(request.headers['accept-encoding'] ?? '');

    if (/\bbr\b/.test(encoding)) {
        return 'br';
    }
    if (/\bgzip\b/.test(encoding)) {
        return 'gzip';
    }

    return '';
}

/**
 * Envoie le contenu du fichier, compressé lorsque les conditions le permettent.
 * @param {object} response Réponse HTTP.
 * @param {string} file Chemin du fichier.
 * @param {string} extension Extension du fichier.
 * @param {object} stats Statistiques du fichier.
 * @param {string} etag Version du fichier.
 * @param {object} headers En-têtes HTTP communs.
 * @param {string} algorithm Algorithme accepté par le client.
 * @returns {object|undefined} Résultat de la réponse si elle est terminée.
 */
function sendFile(response, file, extension, stats, etag, headers, algorithm) {
    if (algorithm && COMPRESSIBLE.has(extension) && stats.size > 1024) {
        const body = compressedFile(file, algorithm, etag);
        response.writeHead(200, { ...headers, 'Content-Encoding': algorithm, 'Content-Length': body.length });
        return response.end(body);
    }

    response.writeHead(200, { ...headers, 'Content-Length': stats.size });
    createReadStream(file).pipe(response);
}

/**
 * Sert un fichier statique, éventuellement compressé.
 * @param {object} request Requête HTTP.
 * @param {object} response Réponse HTTP.
 * @param {string} urlPath Chemin demandé.
 * @returns {object|undefined} Résultat de la réponse si elle est terminée.
 */
export function serveStatic(request, response, urlPath) {
    const file = resolveFile(urlPath);

    if (!file.startsWith(DIST) || !existsSync(file) || !statSync(file).isFile()) {
        response.writeHead(404);
        return response.end('Introuvable');
    }

    const extension = path.extname(file).toLowerCase();
    const stats = statSync(file);
    const etag = `"${stats.size.toString(36)}-${Math.floor(stats.mtimeMs).toString(36)}"`;
    const headers = createHeaders(extension, etag);

    if (request.headers['if-none-match'] === etag) {
        response.writeHead(304, headers);
        return response.end();
    }

    const algorithm = selectEncoding(request);
    return sendFile(response, file, extension, stats, etag, headers, algorithm);
}
