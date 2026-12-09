// Routeur HTTP : préfixe d'URL, choix de la route, vérification de la session et des essais,
// puis appel du contrôleur. Tout ce qui n'est pas /api/… est un fichier du jeu.

import { createRateLimit } from './rate-limit.mjs';
import { BODY_INVALID, BODY_TOO_LARGE, ipOf, send, tr } from './respond.mjs';
import { buildRoutes } from './routes.mjs';
import { serveStatic } from './static.mjs';
import { SESSION_EXPIRED, TOO_MANY_TRIES, UNKNOWN } from '../controllers/messages.mjs';
import { noteTimezone } from '../domain/timezone.mjs';

/** /api/<nom>, /api/room/<nom>, /api/admin/<nom>, /api/shop/<nom> (barre finale et paramètres permis). */
const API_PATH = /\/api\/(?:(admin|room|shop)\/)?([a-z-]+)\/?(\?.*)?$/;

/**
 * Crée le gestionnaire de toutes les requêtes HTTP.
 *
 * @param {import('../services/index.mjs').Services} services
 * @param {string} base  Préfixe d'URL du site (ex. « /crepuscule »), ou chaîne vide.
 * @returns {(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => Promise<void>}
 */
export function createRouter(services, base) {
    const { routes, fallback } = buildRoutes(services);
    const tooManyTries = createRateLimit({ windowMs: 60_000, max: 10 });

    const api = { routes, fallback, auth: services.auth, tooManyTries };

    return async (req, res) => {
        setSecurityHeaders(res);

        try {
            await handleRequest(req, res, base, api);
        } catch (error) {
            sendFailure(req, res, error);
        }
    };
}

/**
 * En-têtes de sécurité de toutes les réponses : le jeu ne s'affiche pas dans le cadre d'un autre site, le navigateur
 * ne devine pas le type d'un fichier, l'adresse des pages ne part pas vers d'autres sites, pas de plugin ni de
 * formulaire envoyé ailleurs. (Pas de liste stricte des scripts : les pages du jeu ont des scripts intégrés.)
 *
 * @param {import('node:http').ServerResponse} res
 */
function setSecurityHeaders(res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader(
        'Content-Security-Policy',
        "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'",
    );
    res.setHeader('Strict-Transport-Security', 'max-age=15552000');
}

/**
 * Retire le préfixe du site, puis aiguille vers l'API ou les fichiers du jeu.
 */
async function handleRequest(req, res, base, api) {
    let url = req.url ?? '/';

    if (base && url === base) {
        res.writeHead(301, { Location: `${base}/` });
        return res.end();
    }
    if (base && url.startsWith(`${base}/`)) {
        url = url.slice(base.length);
    }

    const match = API_PATH.exec(url);

    if (match) {
        const [, scope = 'api', name] = match;
        return handleApi(req, res, new URL(url, 'http://x'), scope, name, api);
    }

    if (req.method === 'GET' || req.method === 'HEAD') {
        return serveStatic(req, res, url);
    }

    res.writeHead(405);
    res.end();
}

/**
 * Trouve la route, vérifie l'accès et la limite d'essais, puis appelle le contrôleur.
 */
async function handleApi(req, res, url, scope, name, api) {
    const path = scope === 'api' ? name : `${scope}/${name}`;
    const found = api.routes.find(
        (route) => route.path === path && (route.method === '*' || route.method === req.method),
    );
    const route = found ?? api.fallback(scope, req.method);
    const access = route?.access ?? 'user';

    const session = access === 'public' ? null : await api.auth.authenticate(req.headers.authorization);

    if (access !== 'public' && !session) {
        return send(res, 401, { error: sessionExpiredMessage(req, scope) });
    }
    if (access === 'admin' && session.user.role !== 'admin') {
        return send(res, 403, { error: 'Réservé aux admins.' });
    }
    if (route?.limited && api.tooManyTries(ipOf(req))) {
        return send(res, 429, { error: tr(req, TOO_MANY_TRIES.fr, TOO_MANY_TRIES.en) });
    }

    if (session) {
        noteTimezone(session.user, req.headers['x-tz']);
    }

    if (!route) {
        return send(res, UNKNOWN.status, { error: tr(req, UNKNOWN.fr, UNKNOWN.en) });
    }

    return route.handle(req, res, { session, url });
}

/**
 * Message quand la session manque : l'admin est en français seulement, les parties en ligne ont le leur.
 */
function sessionExpiredMessage(req, scope) {
    if (scope === 'admin') {
        return SESSION_EXPIRED.fr;
    }
    if (scope === 'room') {
        return tr(req, 'Connecte-toi pour jouer en ligne.', 'Log in to play online.');
    }

    return tr(req, SESSION_EXPIRED.fr, SESSION_EXPIRED.en);
}

/**
 * Erreur inattendue pendant le traitement : 400 avec un message lisible (si rien n'est encore parti).
 */
function sendFailure(req, res, error) {
    if (res.headersSent) {
        return;
    }

    let message = String(error?.message ?? error);

    if (message === BODY_TOO_LARGE) {
        message = tr(req, 'Requête trop grosse.', 'Request too large.');
    } else if (message === BODY_INVALID) {
        message = tr(req, 'Requête invalide.', 'Invalid request.');
    }

    send(res, 400, { error: message });
}
