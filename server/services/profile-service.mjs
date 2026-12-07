// Lecture des profils publics et des fiches d'administration.
import { COLL, HIST, STATS, CAMPAGNE, CAMPAGNE2, VITRINE, TITRE, DEFIS, HISTOIRES } from '../domain/save-keys.mjs';

/**
 * Additionne les cartes possédées.
 * @param {number} total Nombre de cartes déjà comptées.
 * @param {*} count Nombre de cartes d'un type.
 * @returns {number} Nombre total de cartes.
 */
function addCardCount(total, count) {
    return total + (Number(count) || 0);
}

/**
 * Indique si un type de carte est possédé.
 * @param {*} count Nombre de cartes d'un type.
 * @returns {boolean} Présence du type de carte.
 */
function isOwned(count) {
    return count > 0;
}

/**
 * Indique si une partie est gagnée.
 * @param {object} entry Entrée de l'historique.
 * @returns {boolean} Victoire enregistrée.
 */
function isWin(entry) {
    return entry.result === 'victoire';
}

/**
 * Ne conserve que la date d'un jeton.
 * @param {object} token Jeton de session.
 * @returns {object} Date du jeton.
 */
function tokenDate(token) {
    return { at: token.at };
}

/**
 * Construit les données de collection et de parties du résumé.
 * @param {*} collection Collection enregistrée.
 * @param {*} history Historique enregistré.
 * @param {object} owned Cartes possédées.
 * @returns {object} Statistiques du résumé.
 */
function summaryStats(collection, history, owned) {
    return {
        gems: collection?.gems ?? null,
        cards: Object.values(owned).reduce(addCardCount, 0),
        distinct: Object.values(owned).filter(isOwned).length,
        games: Array.isArray(history) ? history.length : 0,
        wins: Array.isArray(history) ? history.filter(isWin).length : 0,
    };
}

/**
 * Lit le résumé administratif d'un utilisateur.
 * @param {object} save Service de sauvegarde.
 * @param {object} user Utilisateur à consulter.
 * @returns {Promise<object>} Résumé du profil.
 */
async function summary(save, user) {
    const collection = await save.parse(user.save?.[COLL], null);
    const history = await save.parse(user.save?.[HIST], []);
    const owned = collection?.owned ?? {};

    return {
        pseudo: user.pseudo,
        role: user.role ?? 'joueur',
        banned: user.banned ?? null,
        created: user.created,
        lastSeen: user.lastSeen ?? null,
        lastIp: user.lastIp ?? null,
        savedAt: user.savedAt ?? null,
        sessions: (user.tokens ?? []).length,
        secret: !!user.secretQ,
        email: user.email ?? null,
        emailOk: !!user.emailOk,
        trophies: user.trophies ?? 0,
        ...summaryStats(collection, history, owned),
    };
}

/**
 * Lit les decks enregistrés d'un utilisateur.
 * @param {object} save Service de sauvegarde.
 * @param {object} user Utilisateur à consulter.
 * @returns {Promise<object>} Decks indexés par leur identifiant.
 */
async function readDecks(save, user) {
    const decks = {};

    for (const [key, value] of Object.entries(user.save ?? {})) {
        if (key.startsWith('duel-deck-')) {
            decks[key.slice(10)] = await save.parse(value, []);
        }
    }

    return decks;
}

/**
 * Lit la fiche administrative complète d'un utilisateur.
 * @param {object} save Service de sauvegarde.
 * @param {object} user Utilisateur à consulter.
 * @returns {Promise<object>} Fiche détaillée du profil.
 */
async function detail(save, user) {
    const decks = await readDecks(save, user);

    return {
        ...(await summary(save, user)),
        owned: (await save.parse(user.save?.[COLL], null))?.owned ?? {},
        decks,
        tokens: (user.tokens ?? []).map(tokenDate),
        history: await save.parse(user.save?.[HIST], []),
    };
}

/**
 * Lit les adversaires battus dans les deux campagnes.
 * @param {object} save Service de sauvegarde.
 * @param {object} data Données enregistrées de l'utilisateur.
 * @returns {Promise<object>} Adversaires battus.
 */
async function readBeaten(save, data) {
    return {
        ...((await save.parse(data[CAMPAGNE], {}))?.beaten ?? {}),
        ...((await save.parse(data[CAMPAGNE2], {}))?.beaten ?? {}),
    };
}

/**
 * Assemble les données publiques après leur validation.
 * @param {object} repos Dépôts de données.
 * @param {object} save Service de sauvegarde.
 * @param {object} user Utilisateur à consulter.
 * @param {object} data Données enregistrées de l'utilisateur.
 * @param {*} stats Statistiques publiques.
 * @param {object} beaten Adversaires battus.
 * @returns {Promise<object>} Profil public.
 */
async function publicData(repos, save, user, data, stats, beaten) {
    return {
        pseudo: user.pseudo,
        trophies: user.trophies ?? 0,
        created: user.created ?? null,
        friends: (user.friends ?? []).length,
        stats,
        journal: await repos.events.playerGameStats(user.pseudo),
        history: await save.parse(data[HIST], []),
        beaten,
        owned: (await save.parse(data[COLL], null))?.owned ?? {},
        showcase: typeof data[VITRINE] === 'string' ? data[VITRINE].slice(0, 80) : null,
        title: typeof data[TITRE] === 'string' ? data[TITRE].slice(0, 40) : null,
        challenges: (await save.parse(data[DEFIS], {}))?.won ?? {},
        stories: (await save.parse(data[HISTOIRES], {})) ?? {},
    };
}

/**
 * Lit le profil public d'un utilisateur non banni.
 * @param {object} repos Dépôts de données.
 * @param {object} save Service de sauvegarde.
 * @param {*} pseudo Pseudo recherché.
 * @returns {Promise<object|null>} Profil public ou absence de profil.
 */
async function publicProfile(repos, save, pseudo) {
    const user = await repos.users.get(String(pseudo ?? ''));

    if (!user || user.banned) {
        return null;
    }

    const data = user.save ?? {};
    const stats = await save.parse(data[STATS], null);

    if (stats) {
        delete stats.seen;
    }

    const beaten = await readBeaten(save, data);

    return publicData(repos, save, user, data, stats, beaten);
}

/**
 * Crée le service des profils.
 * @param {object} deps Dépôts et service de sauvegarde.
 * @param {object} deps.repos Dépôts de données.
 * @param {object} deps.save Service de sauvegarde.
 * @returns {object} Méthodes de lecture des profils.
 */
export function createProfileService({ repos, save }) {
    return {
        summary: summary.bind(null, save),
        detail: detail.bind(null, save),
        publicProfile: publicProfile.bind(null, repos, save),
    };
}
