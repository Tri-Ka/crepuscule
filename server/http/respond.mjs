// Outils HTTP partagés par le routeur et les contrôleurs : lire une requête, répondre en JSON, traduire.

import { BASE, SITE_URL } from '../config.mjs';
import { MAX_SAVE_BYTES } from '../domain/save.mjs';

/** Taille maximale d'un corps de requête : une sauvegarde complète, plus une marge. */
const MAX_BODY_BYTES = MAX_SAVE_BYTES + 4096;

/** Erreurs de lecture du corps, reconnues par le routeur. */
export const BODY_TOO_LARGE = 'trop gros';
export const BODY_INVALID = 'JSON invalide';

/**
 * Le joueur a-t-il le jeu en anglais ? (en-tête X-Lang envoyé par le jeu ; français par défaut)
 *
 * @param {import('node:http').IncomingMessage} req
 */
export function isEnglish(req) {
    return String(req.headers['x-lang'] ?? '').toLowerCase() === 'en';
}

/**
 * Texte dans la langue du joueur.
 *
 * @param {import('node:http').IncomingMessage} req
 * @param {string} french
 * @param {string} english
 */
export function tr(req, french, english) {
    return isEnglish(req) ? english : french;
}

/**
 * Répond en JSON, sans cache.
 *
 * @param {import('node:http').ServerResponse} res
 * @param {number} status
 * @param {object} body
 */
export function send(res, status, body) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body));
}

/**
 * Lit le corps JSON d'une requête (objet vide si le corps est vide).
 * Échoue avec BODY_TOO_LARGE ou BODY_INVALID.
 *
 * @param {import('node:http').IncomingMessage} req
 * @param {number} [maxBytes]  taille maximale (par défaut : celle d'une sauvegarde)
 * @returns {Promise<object>}
 */
export function readBody(req, maxBytes = MAX_BODY_BYTES) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;

        req.on('data', (chunk) => {
            size += chunk.length;

            if (size > maxBytes) {
                reject(new Error(BODY_TOO_LARGE));
                req.destroy();
            } else {
                chunks.push(chunk);
            }
        });

        req.on('end', () => {
            try {
                resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
            } catch {
                reject(new Error(BODY_INVALID));
            }
        });

        req.on('error', reject);
    });
}

/**
 * Adresse du joueur.
 *
 * Chaque proxy ajoute à DROITE de X-Forwarded-For l'adresse qui l'a contacté ; tout ce qui est à gauche peut avoir
 * été écrit par le joueur lui-même (pour échapper à la limite d'essais). On part donc de la droite (en finissant par
 * l'adresse qui nous parle directement) et on saute les adresses privées : celles des proxys d'alwaysdata.
 * La première adresse publique rencontrée est celle du joueur. Tout est privé (jeu en local, tests) : la plus à gauche.
 *
 * @param {import('node:http').IncomingMessage} req
 * @returns {string}
 */
export function ipOf(req) {
    const forwarded = String(req.headers['x-forwarded-for'] ?? '')
        .split(',')
        .map((address) => address.trim())
        .filter(Boolean);
    const chain = [...forwarded, normalizeAddress(req.socket.remoteAddress ?? '')].filter(Boolean);

    for (let i = chain.length - 1; i >= 0; i--) {
        if (!isPrivateAddress(chain[i])) {
            return chain[i];
        }
    }

    return chain[0] ?? '';
}

/** « ::ffff:1.2.3.4 » (IPv4 vue en IPv6) → « 1.2.3.4 ». */
function normalizeAddress(address) {
    return address.startsWith('::ffff:') ? address.slice(7) : address;
}

/**
 * Adresse de réseau privé, locale ou de proxy (jamais celle d'un joueur sur Internet) ?
 *
 * @param {string} address
 */
export function isPrivateAddress(address) {
    const ip = normalizeAddress(address);

    return (
        /^(10\.|127\.|192\.168\.|169\.254\.)/.test(ip) ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ||
        /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ip) ||
        ip === '::1' ||
        /^f[cd][0-9a-f]{2}:/i.test(ip) ||
        /^fe80:/i.test(ip)
    );
}

/**
 * Appareil, en clair et court (« Chrome · Windows »), pour l'historique de connexion.
 *
 * @param {import('node:http').IncomingMessage} req
 */
export function deviceOf(req) {
    const agent = String(req.headers['user-agent'] ?? '');

    return `${browserOf(agent)} · ${systemOf(agent)}`;
}

/** Navigateurs reconnus, dans l'ordre où les tester (Edge se présente aussi comme Chrome et Safari). */
const BROWSERS = [
    [/Edg\//, 'Edge'],
    [/Firefox\//, 'Firefox'],
    [/Chrome\//, 'Chrome'],
    [/Safari\//, 'Safari'],
];

/** Systèmes reconnus, dans l'ordre où les tester (Android se présente aussi comme Linux). */
const SYSTEMS = [
    [/iPhone|iPad/, 'iOS'],
    [/Android/, 'Android'],
    [/Windows/, 'Windows'],
    [/Mac OS X/, 'macOS'],
    [/Linux/, 'Linux'],
];

function browserOf(agent) {
    return BROWSERS.find(([pattern]) => pattern.test(agent))?.[1] ?? '?';
}

function systemOf(agent) {
    return SYSTEMS.find(([pattern]) => pattern.test(agent))?.[1] ?? '?';
}

/**
 * Adresse publique du site (liens et images des e-mails).
 *
 * @param {import('node:http').IncomingMessage} req
 */
export function siteOf(req) {
    if (SITE_URL) {
        return SITE_URL;
    }

    const protocol = req.headers['x-forwarded-proto'] ?? 'https';

    return `${protocol}://${req.headers.host}${BASE}`;
}

/**
 * Ce que les services ont besoin de savoir de la requête.
 *
 * @param {import('node:http').IncomingMessage} req
 * @returns {import('../services/auth-service.mjs').RequestContext}
 */
export function contextOf(req) {
    return { ip: ipOf(req), device: deviceOf(req), english: isEnglish(req), site: siteOf(req) };
}

/**
 * Message d'erreur affichable : une table de messages par code d'erreur.
 *
 * @typedef {object} ErrorMessage
 * @property {number} status                 Statut HTTP.
 * @property {string|Function} fr            Message en français (ou fonction des paramètres).
 * @property {string|Function} [en]          Message en anglais (absent : français seulement, ex. l'admin).
 * @property {string} [field]                Champ du formulaire concerné.
 */

/**
 * Répond avec le résultat d'un service : ses données, ou le message correspondant à son code d'erreur.
 *
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @param {import('../domain/types.mjs').ServiceResult} result
 * @param {Record<string, ErrorMessage>} messages
 */
export function sendResult(req, res, result, messages) {
    if (!result.error) {
        return send(res, 200, result.data);
    }

    const message = messages[result.error];
    if (!message) {
        throw new Error(`message manquant pour l'erreur « ${result.error} »`);
    }

    const french = render(message.fr, result.params);
    const text = message.en === undefined ? french : tr(req, french, render(message.en, result.params));
    const body = { error: text, ...(message.field ? { field: message.field } : {}), ...result.extra };

    return send(res, message.status, body);
}

function render(template, params) {
    return typeof template === 'function' ? template(params ?? {}) : template;
}
