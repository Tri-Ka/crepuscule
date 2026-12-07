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

function routesFor(services) {
    const auth = createAuthController(services);
    const account = createAccountController(services);
    const profile = createProfileController(services);
    const friends = createFriendsController(services);
    const events = createEventsController(services);
    const rooms = createRoomsController(services);
    const admin = createAdminController(services);
    const routes = [];
    function add(method, paths, access, rateLimit, handler) {
        for (const path of paths) {
            routes.push({ method, path, auth: access, rateLimit, handler });
        }
    }
    add('*', ['ping'], 'none', false, async (req, res) => send(res, 200, { ok: true }));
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
    return { routes, rooms, admin };
}

function unauthorized(req, res, scope) {
    if (scope === 'admin') {
        return send(res, 401, { error: 'Session expirée : reconnecte-toi.' });
    }
    if (scope === 'room') {
        return send(res, 401, { error: tr(req, 'Connecte-toi pour jouer en ligne.', 'Log in to play online.') });
    }
    return send(res, 401, {
        error: tr(req, 'Session expirée : reconnecte-toi.', 'Session expired: please log in again.'),
    });
}

async function dispatch(req, res, { url, scope, route, table, services, tooMany }) {
    const path = scope === 'api' ? route : `${scope}/${route}`;
    const entry = table.routes.find(
        (item) => item.path === path && (item.method === '*' || item.method === req.method),
    );
    const access = entry?.auth ?? (scope === 'admin' ? 'admin' : 'user');
    let auth;
    if (access !== 'none') {
        auth = await services.auth.userFromAuth(req.headers.authorization);
        if (!auth) {
            return unauthorized(req, res, scope);
        }
        if (access === 'admin' && auth.u.role !== 'admin') {
            return send(res, 403, { error: 'Réservé aux admins.' });
        }
    }
    if (entry?.rateLimit && tooMany(ipOf(req))) {
        return send(res, 429, {
            error: tr(req, 'Trop d’essais, réessaie dans une minute.', 'Too many tries, try again in a minute.'),
        });
    }
    const context = { auth, route, url: new URL(url, 'http://x'), matched: Boolean(entry) };
    if (entry) {
        return entry.handler(req, res, context);
    }
    if (scope === 'admin') {
        return table.admin.unknown(req, res, context);
    }
    if (scope === 'room') {
        return table.rooms.unknown(req, res, context);
    }
    return send(res, 404, { error: tr(req, 'Inconnu.', 'Unknown.') });
}

function errorResponse(req, res, error) {
    if (res.headersSent) {
        return;
    }
    let message = String(error?.message ?? error);
    if (error?.message === 'trop gros') {
        message = tr(req, 'Requête trop grosse.', 'Request too large.');
    } else if (error?.message === 'JSON invalide') {
        message = tr(req, 'Requête invalide.', 'Invalid request.');
    }
    send(res, 400, { error: message });
}

/**
 * Crée le routeur HTTP.
 * @param {object} services Services.
 * @param {string} base Préfixe.
 * @returns {Function} Routeur.
 */
export function createRouter(services, base) {
    const table = routesFor(services);
    const tooMany = createRateLimit();
    return async (req, res) => {
        try {
            let url = req.url ?? '/';
            if (base && url === base) {
                res.writeHead(301, { Location: `${base}/` });
                return res.end();
            }
            if (base && url.startsWith(`${base}/`)) {
                url = url.slice(base.length);
            }
            const match = /\/api\/(admin|room)\/([a-z]+)\/?(\?.*)?$/.exec(url);
            const api = /\/api\/([a-z]+)\/?(\?.*)?$/.exec(url);
            if (match) {
                return await dispatch(req, res, { url, scope: match[1], route: match[2], table, services, tooMany });
            }
            if (api) {
                return await dispatch(req, res, { url, scope: 'api', route: api[1], table, services, tooMany });
            }
            if (req.method === 'GET' || req.method === 'HEAD') {
                return serveStatic(req, res, url);
            }
            res.writeHead(405);
            return res.end();
        } catch (error) {
            return errorResponse(req, res, error);
        }
    };
}
