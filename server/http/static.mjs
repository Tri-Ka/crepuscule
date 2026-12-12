// Fichiers du jeu (dist/) : ETag pour éviter de retélécharger, texte compressé en brotli ou gzip.
// Les versions compressées sont gardées en mémoire tant que le fichier ne change pas (200 au plus).

import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { DATA, DIST } from '../config.mjs';

/** Illustrations de cartes envoyées depuis l'espace admin (adresse art/custom/…), rangées avec les données. */
const CUSTOM_ART = path.join(DATA, 'cards', 'art');
const CUSTOM_ART_URL = '/art/custom/';
/** Icônes du site envoyées depuis l'admin : elles remplacent art/favicon-*.png et art/icon-*.png du jeu. */
const SITE_ICONS_DIR = path.join(CUSTOM_ART, 'site');
const SITE_ICON_URL = /^\/art\/((?:favicon|icon)-[a-z0-9-]+)\.png$/;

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
    '.ttf': 'font/ttf',
    '.otf': 'font/otf',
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
    const headers = headersFor(extension, etag, file);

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
    // Le fichier peut disparaître entre la vérification et la lecture (dist/ reconstruit, déploiement en cours) :
    // sans ce garde-fou, l'erreur non interceptée arrêterait tout le serveur.
    createReadStream(file)
        .on('error', () => res.destroy())
        .pipe(res);
}

/**
 * Fichier demandé dans dist/ (ou parmi les illustrations envoyées depuis l'admin), ou null s'il n'existe pas.
 * Les adresses courtes (/regles, /admin) mènent à la page .html du même nom.
 *
 * @param {string} urlPath
 * @returns {string|null}
 */
function resolveFile(urlPath) {
    let relative = decodeURIComponent(urlPath.split('?')[0]);

    if (relative.startsWith(CUSTOM_ART_URL)) {
        return fileInside(CUSTOM_ART, relative.slice(CUSTOM_ART_URL.length));
    }

    const siteIcon = SITE_ICON_URL.exec(relative);
    if (siteIcon) {
        const custom = fileInside(SITE_ICONS_DIR, `${siteIcon[1]}.png`);
        if (custom) return custom;
    }

    if (relative === '/' || relative === '') {
        relative = '/index.html';
    }
    if (/^\/[a-z-]+$/.test(relative) && existsSync(path.join(DIST, `${relative}.html`))) {
        relative = `${relative}.html`;
    }

    return fileInside(DIST, relative);
}

/**
 * Fichier `relative` du dossier `root`, ou null s'il n'existe pas ou sort du dossier.
 *
 * @param {string} root
 * @param {string} relative
 * @returns {string|null}
 */
function fileInside(root, relative) {
    const file = path.normalize(path.join(root, relative));
    const isServable = file.startsWith(root + path.sep) && existsSync(file) && statSync(file).isFile();

    return isServable ? file : null;
}

/** Version d'un fichier : taille et date de modification. */
function etagOf(file) {
    const stats = statSync(file);

    return `"${stats.size.toString(36)}-${Math.floor(stats.mtimeMs).toString(36)}"`;
}

/** En-têtes communs : les pages sont revalidées à chaque fois, le reste est gardé une semaine. */
function headersFor(extension, etag, file) {
    return {
        'Content-Type': MIME_TYPES[extension] ?? 'application/octet-stream',
        // pages, et icônes du site (remplaçables depuis l'admin, sous la même adresse) : revalidées à chaque fois
        'Cache-Control':
            extension === '.html' || /[/\\](favicon|icon)-[^/\\]+\.png$/.test(file)
                ? 'no-cache'
                : 'public, max-age=604800',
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
