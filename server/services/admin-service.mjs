// Lectures et actions de l'espace d'administration.
import { keyOf } from '../domain/pseudo.mjs';

/**
 * Compare les résumés par dernière activité décroissante.
 * @param {object} first Premier résumé.
 * @param {object} second Second résumé.
 * @returns {number} Ordre des résumés.
 */
function compareLastSeen(first, second) {
    return String(second.lastSeen ?? '').localeCompare(String(first.lastSeen ?? ''));
}

/**
 * Produit le résumé d'un compte.
 * @param {object} profile Service des profils.
 * @param {object} account Compte à résumer.
 * @returns {Promise<object>} Résumé du compte.
 */
function summarize(profile, account) {
    return profile.summary(account);
}

/**
 * Indique si un compte est administrateur.
 * @param {object} account Compte à examiner.
 * @returns {boolean} Présence du rôle administrateur.
 */
function isAdmin(account) {
    return account.role === 'admin';
}

/**
 * Indique si un compte est suspendu.
 * @param {object} account Compte à examiner.
 * @returns {boolean} Présence d'une suspension.
 */
function isBanned(account) {
    return Boolean(account.banned);
}

/**
 * Liste les résumés des comptes.
 * @param {object} deps Dépendances du service.
 * @returns {Promise<object>} Liste des utilisateurs.
 */
async function users(deps) {
    const accounts = await deps.repos.users.list();
    const summaries = await Promise.all(accounts.map(summarize.bind(null, deps.profile)));
    summaries.sort(compareLastSeen);

    return { data: { users: summaries } };
}

/**
 * Lit le détail et les totaux d'un compte.
 * @param {object} deps Dépendances du service.
 * @param {string} pseudo Pseudo recherché.
 * @returns {Promise<object>} Détail ou erreur.
 */
async function user(deps, pseudo) {
    const account = await deps.repos.users.get(String(pseudo ?? ''));
    if (!account) {
        return { error: 'account_missing' };
    }

    const detail = await deps.profile.detail(account);
    const totals = await deps.repos.events.playerTotals(account.pseudo);

    return { data: { user: detail, totals } };
}

/**
 * Recherche les événements correspondant aux paramètres.
 * @param {object} deps Dépendances du service.
 * @param {object} params Filtres et pagination.
 * @returns {Promise<object>} Événements trouvés.
 */
async function events(deps, params) {
    const type = params.type;
    const data = await deps.repos.events.query({
        pseudo: params.pseudo || undefined,
        types: type ? type.split(',') : undefined,
        offset: Math.max(0, Number(params.offset) || 0),
        limit: Math.min(100, Math.max(1, Number(params.limit) || 10)),
    });

    return { data };
}

/**
 * Calcule les statistiques de l'administration.
 * @param {object} deps Dépendances du service.
 * @returns {Promise<object>} Statistiques des événements et des comptes.
 */
async function stats(deps) {
    const accounts = await deps.repos.users.list();
    const eventStats = await deps.repos.events.stats(14);

    return {
        data: {
            ...eventStats,
            accounts: accounts.length,
            admins: accounts.filter(isAdmin).length,
            banned: accounts.filter(isBanned).length,
        },
    };
}

/**
 * Lit les statistiques de campagne.
 * @param {object} deps Dépendances du service.
 * @returns {Promise<object>} Statistiques des héros.
 */
async function campaign(deps) {
    return { data: { heroes: await deps.repos.events.campaignStats() } };
}

/**
 * Lit les statistiques des défis.
 * @param {object} deps Dépendances du service.
 * @returns {Promise<object>} Statistiques des défis.
 */
async function challenges(deps) {
    return { data: { challenges: await deps.repos.events.challengeStats() } };
}

/**
 * Journalise une action administrative.
 * @param {object} deps Dépendances du service.
 * @param {object} account Compte concerné.
 * @param {object} admin Administrateur auteur.
 * @param {string} action Action effectuée.
 * @param {object} extra Données supplémentaires.
 * @returns {Promise<void>} Fin de l'écriture du journal.
 */
async function note(deps, account, admin, action, extra = {}) {
    await deps.repos.events.log('admin', account.pseudo, { by: admin.pseudo, action, ...extra });
}

/**
 * Modifie le rôle d'un compte.
 * @param {object} deps Dépendances du service.
 * @param {object} account Compte concerné.
 * @param {object} admin Administrateur auteur.
 * @param {object} body Données de l'action.
 * @param {boolean} self Indique si le compte est celui de l'administrateur.
 * @returns {Promise<object|undefined>} Erreur éventuelle.
 */
async function role(deps, account, admin, body, self) {
    const newRole = body.role === 'admin' ? 'admin' : 'joueur';
    if (self && newRole !== 'admin') {
        return { error: 'self_role' };
    }

    if (newRole === 'admin') {
        account.role = 'admin';
    } else {
        delete account.role;
    }

    await deps.repos.users.save(account);
    await note(deps, account, admin, 'rôle', { role: newRole });
}

/**
 * Suspend ou réactive un compte.
 * @param {object} deps Dépendances du service.
 * @param {object} account Compte concerné.
 * @param {object} admin Administrateur auteur.
 * @param {object} body Données de l'action.
 * @param {boolean} self Indique si le compte est celui de l'administrateur.
 * @returns {Promise<object|undefined>} Erreur éventuelle.
 */
async function ban(deps, account, admin, body, self) {
    if (self) {
        return { error: 'self_ban' };
    }

    const reason = String(body.reason ?? '').slice(0, 200);
    if (body.banned) {
        account.banned = { at: new Date().toISOString(), by: admin.pseudo, reason };
        account.tokens = [];
    } else {
        delete account.banned;
    }

    await deps.repos.users.save(account);
    await note(deps, account, admin, body.banned ? 'suspension' : 'réactivation', body.banned ? { reason } : {});
}

/**
 * Vérifie si un jeton correspond à l'autorisation courante.
 * @param {string} authorization Autorisation courante.
 * @param {object} token Jeton à examiner.
 * @returns {boolean|undefined} Résultat de la vérification.
 */
function matchesAuthorization(authorization, token) {
    return authorization?.endsWith(token.t);
}

/**
 * Déconnecte les sessions d'un compte.
 * @param {object} deps Dépendances du service.
 * @param {object} account Compte concerné.
 * @param {object} admin Administrateur auteur.
 * @param {object} body Données de l'action.
 * @param {boolean} self Indique si le compte est celui de l'administrateur.
 * @param {string} authorization Autorisation courante.
 * @returns {Promise<void>} Fin de l'action.
 */
async function kick(deps, account, admin, body, self, authorization) {
    account.tokens = self ? (account.tokens ?? []).filter(matchesAuthorization.bind(null, authorization)) : [];

    await deps.repos.users.save(account);
    await note(deps, account, admin, 'déconnexion forcée');
}

/**
 * Réinitialise le mot de passe d'un compte.
 * @param {object} deps Dépendances du service.
 * @param {object} account Compte concerné.
 * @param {object} admin Administrateur auteur.
 * @param {object} body Données de l'action.
 * @param {boolean} self Indique si le compte est celui de l'administrateur.
 * @returns {Promise<object|undefined>} Erreur éventuelle.
 */
async function password(deps, account, admin, body, self) {
    const passwordValue = String(body.mdp ?? '');
    if (!(await deps.auth.validPassword(passwordValue))) {
        return { error: 'password_invalid' };
    }

    await deps.auth.setPassword(account, passwordValue);
    if (!self) {
        account.tokens = [];
    }

    await deps.repos.users.save(account);
    await note(deps, account, admin, 'mot de passe');
}

/**
 * Modifie le nombre de gemmes d'un compte.
 * @param {object} deps Dépendances du service.
 * @param {object} account Compte concerné.
 * @param {object} admin Administrateur auteur.
 * @param {object} body Données de l'action.
 * @param {boolean} self Indique si le compte est celui de l'administrateur.
 * @returns {Promise<object|undefined>} Erreur éventuelle.
 */
async function gems(deps, account, admin, body, self) {
    const value = Number(body.gems);
    const amount = Number.isFinite(value) ? Math.round(value) : null;
    if (amount === null || amount < 0 || amount > 99_999_999) {
        return { error: 'gems_invalid' };
    }

    const result = await deps.save.setGems(account, amount, self);
    if (result.error) {
        return { error: 'no_save' };
    }

    await note(deps, account, admin, 'gemmes', { before: result.before, after: amount });
}

/**
 * Supprime un compte.
 * @param {object} deps Dépendances du service.
 * @param {object} account Compte concerné.
 * @param {object} admin Administrateur auteur.
 * @param {object} body Données de l'action.
 * @param {boolean} self Indique si le compte est celui de l'administrateur.
 * @returns {Promise<object>} Confirmation ou erreur.
 */
async function remove(deps, account, admin, body, self) {
    if (self) {
        return { error: 'self_delete' };
    }

    await deps.repos.users.delete(account.pseudo);
    await note(deps, account, admin, 'suppression');

    return { data: { ok: true } };
}

/**
 * Signale une action administrative inconnue.
 * @returns {object} Code d'erreur.
 */
function unknown() {
    return { error: 'unknown' };
}

/**
 * Applique une action à un compte et prépare sa réponse.
 * @param {object} deps Dépendances du service.
 * @param {Function} operation Action à appliquer.
 * @param {object} admin Administrateur auteur.
 * @param {object} body Données de l'action.
 * @param {string} authorization Autorisation courante.
 * @returns {Promise<object>} Résultat de l'action.
 */
async function apply(deps, operation, admin, body, authorization) {
    const account = await deps.repos.users.get(String(body.pseudo ?? ''));
    if (!account) {
        return { error: 'account_missing' };
    }

    const self = keyOf(account.pseudo) === keyOf(admin.pseudo);
    const result = await operation(deps, account, admin, body, self, authorization);
    if (result?.error || result?.data) {
        return result;
    }

    return { data: { ok: true, user: await deps.profile.summary(account) } };
}

/**
 * Crée le service d'administration.
 * @param {object} deps Dépôts et services nécessaires.
 * @returns {object} Méthodes de lecture et d'administration.
 */
export function createAdminService({ repos, profile, save, auth }) {
    const deps = { repos, profile, save, auth };

    return {
        users: users.bind(null, deps),
        user: user.bind(null, deps),
        events: events.bind(null, deps),
        stats: stats.bind(null, deps),
        campaign: campaign.bind(null, deps),
        challenges: challenges.bind(null, deps),
        setRole: apply.bind(null, deps, role),
        ban: apply.bind(null, deps, ban),
        kick: apply.bind(null, deps, kick),
        resetPassword: apply.bind(null, deps, password),
        setGems: apply.bind(null, deps, gems),
        deleteAccount: apply.bind(null, deps, remove),
        unknown: apply.bind(null, deps, unknown),
    };
}
