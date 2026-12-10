// Table de toutes les routes de l'API : c'est la carte du serveur.
// Pour ajouter une route : une méthode dans le contrôleur concerné, puis une ligne ici.
//
//   access   'public' : sans compte ; 'user' : session valide ; 'admin' : session d'un admin.
//   limited  10 essais par minute et par adresse (connexion, codes, mots de passe).

import { AccountController } from '../controllers/account-controller.mjs';
import { AdminController } from '../controllers/admin-controller.mjs';
import { AuthController } from '../controllers/auth-controller.mjs';
import { EconomyController } from '../controllers/economy-controller.mjs';
import { FriendsController } from '../controllers/friends-controller.mjs';
import { RoomsController } from '../controllers/rooms-controller.mjs';
import { send, sendResult } from './respond.mjs';

/**
 * @typedef {object} Route
 * @property {string} method   'GET', 'POST', 'PUT', ou '*' pour toutes.
 * @property {string} path     Chemin après /api/ (ex. 'room/join').
 * @property {'public'|'user'|'admin'} access
 * @property {boolean} [limited]
 * @property {Function} handle (req, res, { session, url }) => Promise<void>
 */

/**
 * Crée les contrôleurs et la table des routes.
 *
 * @param {import('../services/index.mjs').Services} services
 * @returns {{ routes: Route[], fallback: (scope: string, method: string) => Route|null }}
 */
export function buildRoutes(services) {
    const auth = new AuthController(services);
    const account = new AccountController(services);
    const economy = new EconomyController(services);
    const friends = new FriendsController(services);
    const rooms = new RoomsController(services);
    const admin = new AdminController(services);

    const routes = [
        ...publicRoutes(auth, services),
        ...accountRoutes(account),
        ...economyRoutes(economy),
        ...friendRoutes(friends),
        ...roomRoutes(rooms),
        ...adminRoutes(admin),
    ];

    return { routes, fallback: (scope, method) => fallbackRoute(scope, method, rooms, admin) };
}

/**
 * Une ligne de la table.
 *
 * @param {string} method
 * @param {string} path
 * @param {'public'|'user'|'admin'} access
 * @param {Function} handle
 * @param {{ limited?: boolean }} [options]
 * @returns {Route}
 */
function route(method, path, access, handle, { limited = false } = {}) {
    return { method, path, access, handle, limited };
}

function publicRoutes(auth, services) {
    const limited = { limited: true };

    return [
        route('*', 'ping', 'public', async (req, res) => send(res, 200, { ok: true })),
        // cartes modifiées dans l'espace admin, chargées par le jeu au lancement
        route('GET', 'cards', 'public', async (req, res) => sendResult(req, res, services.cards.publicOverrides(), {})),
        // campagnes réglées dans l'espace admin : script chargé par la page du jeu avant son code (src/game/faction-stories.ts)
        route('GET', 'campaigns', 'public', async (req, res) => {
            res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' });
            res.end(services.campaigns.publicScript());
        }),
        // peuples créés ou retirés dans l'espace admin : script chargé avant le code du jeu (src/factions.ts)
        route('GET', 'factions', 'public', async (req, res) => {
            res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' });
            res.end(services.cards.factionsScript());
        }),
        // textes corrigés dans l'espace admin : script chargé par la page du jeu avant son code (src/i18n.ts)
        route('GET', 'texts', 'public', async (req, res) => {
            res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' });
            res.end(services.texts.publicScript());
        }),
        route('POST', 'register', 'public', auth.register, limited),
        route('POST', 'login', 'public', auth.login, limited),
        route('POST', 'guest', 'public', auth.guest, limited),
        route('POST', 'available', 'public', auth.available),
        route('POST', 'forgot', 'public', auth.forgot, limited),
        route('POST', 'reset', 'public', auth.reset, limited),
        route('POST', 'question', 'public', auth.question, limited),
        route('POST', 'recover', 'public', auth.recover, limited),
    ];
}

function accountRoutes(account) {
    const limited = { limited: true };

    return [
        route('GET', 'save', 'user', account.loadSave),
        route('PUT', 'save', 'user', account.replaceSave),
        route('*', 'ver', 'user', account.saveVersion),
        route('POST', 'event', 'user', account.recordEvent),
        route('GET', 'account', 'user', account.info),
        route('POST', 'verify', 'user', account.verifyEmail, limited),
        route('POST', 'resend', 'user', account.resendCode),
        route('POST', 'email', 'user', account.changeEmail, limited),
        route('POST', 'password', 'user', account.changePassword, limited),
        route('POST', 'upgrade', 'user', account.upgradeGuest, limited),
        route('POST', 'secret', 'user', account.setSecretQuestion, limited),
        route('POST', 'logout', 'user', account.logout),
        route('POST', 'unregister', 'user', account.deleteOwnAccount, limited),
        route('GET', 'profile', 'user', account.profile),
        route('GET', 'ranking', 'user', account.ranking),
    ];
}

function economyRoutes(economy) {
    return [
        route('POST', 'shop/pack', 'user', economy.buyPack),
        route('POST', 'shop/daily', 'user', economy.openDailyGift),
        route('POST', 'shop/pending', 'user', economy.openPendingPack),
        route('POST', 'shop/sell', 'user', economy.sell),
        route('POST', 'reward', 'user', economy.claim),
        route('POST', 'quests', 'user', economy.quests),
        route('POST', 'quest/reroll', 'user', economy.rerollQuest),
    ];
}

function friendRoutes(friends) {
    return [
        route('POST', 'friends', 'user', friends.overview),
        route('POST', 'friend', 'user', friends.change),
        route('POST', 'invite', 'user', friends.invite),
        route('POST', 'decline', 'user', friends.decline),
    ];
}

function roomRoutes(rooms) {
    return [
        route('POST', 'room/create', 'user', rooms.create),
        route('POST', 'room/bot', 'user', rooms.bot),
        route('POST', 'room/join', 'user', rooms.join),
        route('POST', 'room/prepare', 'user', rooms.prepare),
        route('POST', 'room/mulligan', 'user', rooms.mulligan),
        route('GET', 'room/state', 'user', rooms.state),
        route('POST', 'room/act', 'user', rooms.act),
        route('POST', 'room/emote', 'user', rooms.emote),
        route('POST', 'room/cancel', 'user', rooms.cancel),
    ];
}

function adminRoutes(admin) {
    return [
        route('GET', 'admin/users', 'admin', admin.users),
        route('GET', 'admin/user', 'admin', admin.user),
        route('GET', 'admin/events', 'admin', admin.events),
        route('GET', 'admin/stats', 'admin', admin.stats),
        route('GET', 'admin/campaign', 'admin', admin.campaign),
        route('GET', 'admin/challenges', 'admin', admin.challenges),
        route('GET', 'admin/stories', 'admin', admin.stories),
        route('POST', 'admin/role', 'admin', admin.setRole),
        route('POST', 'admin/ban', 'admin', admin.ban),
        route('POST', 'admin/kick', 'admin', admin.kick),
        route('POST', 'admin/password', 'admin', admin.resetPassword),
        route('POST', 'admin/gems', 'admin', admin.setGems),
        route('POST', 'admin/delete', 'admin', admin.deleteAccount),
        route('POST', 'admin/give', 'admin', admin.giveCards),
        route('GET', 'admin/overview', 'admin', admin.overview),
        route('GET', 'admin/balance', 'admin', admin.balance),
        route('GET', 'admin/economy', 'admin', admin.economy),
        route('GET', 'admin/cards', 'admin', admin.cardOverrides),
        route('GET', 'admin/card-stats', 'admin', admin.cardStats),
        route('POST', 'admin/card', 'admin', admin.updateCard),
        route('POST', 'admin/hero', 'admin', admin.updateHero),
        route('POST', 'admin/card-create', 'admin', admin.createCard),
        route('POST', 'admin/frame', 'admin', admin.updateFrame),
        route('POST', 'admin/challenge', 'admin', admin.updateChallenge),
        route('POST', 'admin/card-delete', 'admin', admin.deleteCard),
        route('POST', 'admin/faction', 'admin', admin.updateFaction),
        route('POST', 'admin/faction-font', 'admin', admin.uploadFont),
        route('POST', 'admin/card-art', 'admin', admin.uploadCardArt),
        route('POST', 'admin/card-art-reset', 'admin', admin.resetCardArt),
        route('POST', 'admin/visual', 'admin', admin.uploadVisual),
        route('GET', 'admin/texts', 'admin', admin.listTexts),
        route('GET', 'admin/campaigns', 'admin', admin.listCampaigns),
        route('POST', 'admin/campaign', 'admin', admin.saveCampaign),
        route('POST', 'admin/campaign-remove', 'admin', admin.removeCampaign),
        route('POST', 'admin/campaign-art', 'admin', admin.uploadCampaignArt),
        route('POST', 'admin/campaign-sound', 'admin', admin.uploadCampaignSound),
        route('POST', 'admin/text', 'admin', admin.saveText),
        route('POST', 'admin/text-reset', 'admin', admin.resetText),
        route('POST', 'admin/visual-reset', 'admin', admin.resetVisual),
        route('GET', 'admin/card-labels', 'admin', admin.cardLabels),
        route('POST', 'admin/card-labels', 'admin', admin.setCardLabels),
    ];
}

/**
 * Route inconnue : la session est quand même vérifiée, puis chaque espace répond à sa façon.
 *
 * @param {'api'|'room'|'admin'} scope
 * @param {string} method
 * @returns {Route|null} null : simple « Inconnu » après vérification de la session.
 */
function fallbackRoute(scope, method, rooms, admin) {
    if (scope === 'room') {
        return route(method, '', 'user', rooms.unknown);
    }
    if (scope !== 'admin') {
        return null;
    }

    if (method === 'GET') {
        return route(method, '', 'admin', admin.unknownRead);
    }

    return route(method, '', 'admin', method === 'POST' ? admin.unknownAction : admin.wrongMethod);
}
