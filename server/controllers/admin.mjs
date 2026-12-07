// Contrôleur de l'administration.
import { send, sendResult, readBody } from '../http/respond.mjs';

const ADMIN_ERRORS = {
    account_missing: [404, null, 'Compte introuvable.', 'Compte introuvable.'],
    self_role: [409, null, 'Tu ne peux pas te retirer le rôle admin.', 'Tu ne peux pas te retirer le rôle admin.'],
    self_ban: [409, null, 'Tu ne peux pas te suspendre toi-même.', 'Tu ne peux pas te suspendre toi-même.'],
    self_delete: [
        409,
        null,
        'Tu ne peux pas supprimer ton propre compte ici.',
        'Tu ne peux pas supprimer ton propre compte ici.',
    ],
    password_invalid: [400, null, 'Mot de passe : au moins 6 caractères.', 'Mot de passe : au moins 6 caractères.'],
    gems_invalid: [
        400,
        null,
        'Nombre de gemmes invalide (de 0 à 99 999 999, chiffres seulement).',
        'Nombre de gemmes invalide (de 0 à 99 999 999, chiffres seulement).',
    ],
    no_save: [409, null, 'Ce compte n’a pas encore de sauvegarde.', 'Ce compte n’a pas encore de sauvegarde.'],
    unknown: [404, null, 'Inconnu.', 'Inconnu.'],
};

/**
 * Crée les gestionnaires d'administration.
 * @param {object} services Services du serveur.
 * @returns {object} Gestionnaires HTTP.
 */
export function createAdminController(services) {
    const admin = services.admin;

    async function read(req, res, operation) {
        return sendResult(req, res, await operation(), ADMIN_ERRORS);
    }

    async function write(req, res, { auth }, operation) {
        const body = await readBody(req);
        const result = await operation(auth.u, body, req.headers.authorization);
        return sendResult(req, res, result, ADMIN_ERRORS);
    }

    async function unknown(req, res, context) {
        if (req.method === 'GET') {
            return sendResult(req, res, { error: 'unknown' }, ADMIN_ERRORS);
        }
        if (req.method !== 'POST') {
            return send(res, 405, { error: 'Méthode.' });
        }
        return write(req, res, context, admin.unknown);
    }

    return {
        users: (req, res) => read(req, res, admin.users),
        user: (req, res, { url }) => read(req, res, () => admin.user(url.searchParams.get('pseudo'))),
        events: (req, res, { url }) =>
            read(req, res, () =>
                admin.events({
                    type: url.searchParams.get('type'),
                    pseudo: url.searchParams.get('pseudo'),
                    offset: url.searchParams.get('offset'),
                    limit: url.searchParams.get('limit'),
                }),
            ),
        stats: (req, res) => read(req, res, admin.stats),
        campaign: (req, res) => read(req, res, admin.campaign),
        challenges: (req, res) => read(req, res, admin.challenges),
        role: (req, res, context) => write(req, res, context, admin.setRole),
        ban: (req, res, context) => write(req, res, context, admin.ban),
        kick: (req, res, context) => write(req, res, context, admin.kick),
        password: (req, res, context) => write(req, res, context, admin.resetPassword),
        gems: (req, res, context) => write(req, res, context, admin.setGems),
        delete: (req, res, context) => write(req, res, context, admin.deleteAccount),
        unknown,
    };
}
