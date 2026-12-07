// Routage HTTP, authentification et limites de tentatives.
import { tr, send, ipOf } from './respond.mjs';
import { serveStatic } from './static.mjs';
import { createRateLimit } from './rate-limit.mjs';
import { createAuthController } from '../controllers/auth.mjs';
import { createAccountController } from '../controllers/account.mjs';
import { createFriendsController } from '../controllers/friends.mjs';
import { createProfileController } from '../controllers/profile.mjs';
import { createEventsController } from '../controllers/events.mjs';
import { createRoomsController } from '../controllers/rooms.mjs';
import { createAdminController } from '../controllers/admin.mjs';

/**
 * Répond à la requête de disponibilité.
 * @param {object} request Requête HTTP.
 * @param {object} response Réponse HTTP.
 * @returns {Promise<*>} Résultat de la réponse.
 */
async function ping(request, response) {
    return send(response, 200, { ok: true });
}

/**
 * Ajoute une route pour chaque chemin fourni.
 * @param {Array} routes Routes à compléter.
 * @param {string} method Méthode HTTP.
 * @param {string[]} paths Chemins de la route.
 * @param {string} access Accès requis.
 * @param {boolean} rateLimit Indique si les tentatives sont limitées.
 * @param {Function} handler Gestionnaire de la route.
 * @returns {void} Aucun résultat.
 */
function addRoute(routes, method, paths, access, rateLimit, handler) {
    for (const path of paths) {
        routes.push({ method, path, auth: access, rateLimit, handler });
    }
}

/**
 * Ajoute les premières routes d’authentification et de compte.
 * @param {Function} add Fonction d'ajout d'une route.
 * @param {object} controllers Contrôleurs des routes.
 * @returns {void} Aucun résultat.
 */
function addAuthAndAccountRoutes(add, controllers) {
    const { auth, account } = controllers;

    add('*', ['ping'], 'none', false, ping);
    add('POST', ['register'], 'none', true, auth.register);
    add('POST', ['login'], 'none', true, auth.login);
    add('POST', ['forgot'], 'none', true, auth.forgot);
    add('POST', ['reset'], 'none', true, auth.reset);
    add('POST', ['question'], 'none', true, auth.question);
    add('POST', ['recover'], 'none', true, auth.recover);
    add('POST', ['available'], 'none', false, auth.available);
    add('GET', ['save'], 'user', false, account.load);
    add('PUT', ['save'], 'user', false, account.save);
    add('*', ['ver'], 'user', false, account.version);
    add('GET', ['account'], 'user', false, account.account);
    add('POST', ['verify'], 'user', true, auth.verify);
    add('POST', ['email'], 'user', true, auth.email);
    add('POST', ['password'], 'user', true, auth.password);
    add('POST', ['secret'], 'user', true, auth.secret);
}

/**
 * Ajoute les routes utilisateur et les premières routes de salon.
 * @param {Function} add Fonction d'ajout d'une route.
 * @param {object} controllers Contrôleurs des routes.
 * @returns {void} Aucun résultat.
 */
function addUserAndRoomRoutes(add, controllers) {
    const { auth, profile, friends, events, rooms } = controllers;

    add('POST', ['resend'], 'user', false, auth.resend);
    add('POST', ['logout'], 'user', false, auth.logout);
    add('POST', ['friends'], 'user', false, friends.friends);
    add('POST', ['friend'], 'user', false, friends.friend);
    add('POST', ['invite'], 'user', false, friends.invite);
    add('POST', ['decline'], 'user', false, friends.decline);
    add('POST', ['event'], 'user', false, events);
    add('GET', ['profile'], 'user', false, profile.profile);
    add('GET', ['ranking'], 'user', false, profile.ranking);
    add('POST', ['room/prepare'], 'user', false, rooms.prepare);
    add('POST', ['room/create'], 'user', false, rooms.create);
    add('POST', ['room/join'], 'user', false, rooms.join);
    add('POST', ['room/mulligan'], 'user', false, rooms.mulligan);
}

/**
 * Ajoute les dernières routes de salon et les routes d’administration.
 * @param {Function} add Fonction d'ajout d'une route.
 * @param {object} controllers Contrôleurs des routes.
 * @returns {void} Aucun résultat.
 */
function addRoomAndAdminRoutes(add, controllers) {
    const { rooms, admin } = controllers;

    add('POST', ['room/emote'], 'user', false, rooms.emote);
    add('POST', ['room/cancel'], 'user', false, rooms.cancel);
    add('POST', ['room/act'], 'user', false, rooms.act);
    add('GET', ['room/state'], 'user', false, rooms.state);
    add('GET', ['admin/users'], 'admin', false, admin.users);
    add('GET', ['admin/user'], 'admin', false, admin.user);
    add('GET', ['admin/events'], 'admin', false, admin.events);
    add('GET', ['admin/stats'], 'admin', false, admin.stats);
    add('GET', ['admin/campaign'], 'admin', false, admin.campaign);
    add('GET', ['admin/challenges'], 'admin', false, admin.challenges);
    add('POST', ['admin/role'], 'admin', false, admin.role);
    add('POST', ['admin/ban'], 'admin', false, admin.ban);
    add('POST', ['admin/kick'], 'admin', false, admin.kick);
    add('POST', ['admin/password'], 'admin', false, admin.password);
    add('POST', ['admin/gems'], 'admin', false, admin.gems);
    add('POST', ['admin/delete'], 'admin', false, admin.delete);
}

/**
 * Assemble les contrôleurs et leurs routes.
 * @param {object} services Services du serveur.
 * @returns {object} Table des routes et contrôleurs de secours.
 */
function routesFor(services) {
    const controllers = {
        auth: createAuthController(services),
        account: createAccountController(services),
        profile: createProfileController(services),
        friends: createFriendsController(services),
        events: createEventsController(services),
        rooms: createRoomsController(services),
        admin: createAdminController(services),
    };
    const routes = [];
    const add = addRoute.bind(null, routes);

    addAuthAndAccountRoutes(add, controllers);
    addUserAndRoomRoutes(add, controllers);
    addRoomAndAdminRoutes(add, controllers);
    return { routes, rooms: controllers.rooms, admin: controllers.admin };
}

/**
 * Répond à une demande sans authentification valide.
 * @param {object} request Requête HTTP.
 * @param {object} response Réponse HTTP.
 * @param {string} scope Catégorie de route.
 * @returns {*} Résultat de la réponse.
 */
function unauthorized(request, response, scope) {
    if (scope === 'admin') {
        return send(response, 401, { error: 'Session expirée : reconnecte-toi.' });
    }

    if (scope === 'room') {
        return send(response, 401, {
            error: tr(request, 'Connecte-toi pour jouer en ligne.', 'Log in to play online.'),
        });
    }

    return send(response, 401, {
        error: tr(request, 'Session expirée : reconnecte-toi.', 'Session expired: please log in again.'),
    });
}

/**
 * Traite une route absente de la table.
 * @param {object} request Requête HTTP.
 * @param {object} response Réponse HTTP.
 * @param {object} options Catégorie, table et contexte.
 * @returns {*} Résultat du gestionnaire ou de la réponse.
 */
function dispatchUnknown(request, response, { scope, table, context }) {
    if (scope === 'admin') {
        return table.admin.unknown(request, response, context);
    }
    if (scope === 'room') {
        return table.rooms.unknown(request, response, context);
    }
    return send(response, 404, { error: tr(request, 'Inconnu.', 'Unknown.') });
}

/**
 * Vérifie si une route correspond au chemin et à la méthode.
 * @param {string} path Chemin demandé.
 * @param {string} method Méthode demandée.
 * @param {object} entry Route à comparer.
 * @returns {boolean} Indique si la route correspond.
 */
function matchesRoute(path, method, entry) {
    return entry.path === path && (entry.method === '*' || entry.method === method);
}

/**
 * Applique la limite et transmet la requête au gestionnaire.
 * @param {object} request Requête HTTP.
 * @param {object} response Réponse HTTP.
 * @param {object} options Route, authentification et limiteur.
 * @returns {*} Résultat du traitement.
 */
function dispatchAuthorized(request, response, { url, scope, route, table, tooMany, entry, auth }) {
    if (entry?.rateLimit && tooMany(ipOf(request))) {
        return send(response, 429, {
            error: tr(request, 'Trop d’essais, réessaie dans une minute.', 'Too many tries, try again in a minute.'),
        });
    }

    const context = { auth, route, url: new URL(url, 'http://x'), matched: Boolean(entry) };
    if (entry) {
        return entry.handler(request, response, context);
    }
    return dispatchUnknown(request, response, { scope, table, context });
}

/**
 * Authentifie et transmet une requête à son gestionnaire.
 * @param {object} request Requête HTTP.
 * @param {object} response Réponse HTTP.
 * @param {object} options Route, table, services et limiteur.
 * @returns {Promise<*>} Résultat du traitement.
 */
async function dispatch(request, response, { url, scope, route, table, services, tooMany }) {
    const path = scope === 'api' ? route : `${scope}/${route}`;
    const entry = table.routes.find(matchesRoute.bind(null, path, request.method));
    const access = entry?.auth ?? (scope === 'admin' ? 'admin' : 'user');
    let auth;

    if (access !== 'none') {
        auth = await services.auth.userFromAuth(request.headers.authorization);
        if (!auth) {
            return unauthorized(request, response, scope);
        }
        if (access === 'admin' && auth.u.role !== 'admin') {
            return send(response, 403, { error: 'Réservé aux admins.' });
        }
    }

    return dispatchAuthorized(request, response, { url, scope, route, table, tooMany, entry, auth });
}

/**
 * Traduit une erreur de traitement en réponse HTTP.
 * @param {object} request Requête HTTP.
 * @param {object} response Réponse HTTP.
 * @param {Error} error Erreur rencontrée.
 * @returns {void} Aucun résultat.
 */
function errorResponse(request, response, error) {
    if (response.headersSent) {
        return;
    }

    let message = String(error?.message ?? error);
    if (error?.message === 'trop gros') {
        message = tr(request, 'Requête trop grosse.', 'Request too large.');
    } else if (error?.message === 'JSON invalide') {
        message = tr(request, 'Requête invalide.', 'Invalid request.');
    }

    send(response, 400, { error: message });
}

/**
 * Recherche une route API ou sert une ressource statique.
 * @param {object} request Requête HTTP.
 * @param {object} response Réponse HTTP.
 * @param {object} options Préfixe, table, services et limiteur.
 * @returns {Promise<*>} Résultat du traitement.
 */
async function handleRequest(request, response, { base, table, services, tooMany }) {
    let url = request.url ?? '/';
    if (base && url === base) {
        response.writeHead(301, { Location: `${base}/` });
        return response.end();
    }
    if (base && url.startsWith(`${base}/`)) {
        url = url.slice(base.length);
    }

    const match = /\/api\/(admin|room)\/([a-z]+)\/?(\?.*)?$/.exec(url);
    const api = /\/api\/([a-z]+)\/?(\?.*)?$/.exec(url);
    if (match) {
        return await dispatch(request, response, { url, scope: match[1], route: match[2], table, services, tooMany });
    }
    if (api) {
        return await dispatch(request, response, { url, scope: 'api', route: api[1], table, services, tooMany });
    }

    if (request.method === 'GET' || request.method === 'HEAD') {
        return serveStatic(request, response, url);
    }
    response.writeHead(405);
    return response.end();
}

/**
 * Protège le traitement d'une requête contre les erreurs.
 * @param {object} options Configuration du routeur.
 * @param {object} request Requête HTTP.
 * @param {object} response Réponse HTTP.
 * @returns {Promise<*>} Résultat du traitement.
 */
async function handleSafely(options, request, response) {
    try {
        return await handleRequest(request, response, options);
    } catch (error) {
        return errorResponse(request, response, error);
    }
}

/**
 * Crée le routeur HTTP.
 * @param {object} services Services du serveur.
 * @param {string} base Préfixe des chemins.
 * @returns {Function} Routeur HTTP.
 */
export function createRouter(services, base) {
    const table = routesFor(services);
    const tooMany = createRateLimit();
    return handleSafely.bind(null, { base, table, services, tooMany });
}
