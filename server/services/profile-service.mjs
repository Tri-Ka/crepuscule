// Lecture des profils publics et des fiches d'administration.
import { COLL, HIST, STATS, CAMPAGNE, CAMPAGNE2, VITRINE, TITRE, DEFIS, HISTOIRES } from '../domain/save-keys.mjs';

/**
 * Crée le service des profils.
 * @param {object} deps Dépôts et service de sauvegarde.
 * @returns {object} Méthodes de lecture des profils.
 */
export function createProfileService({ repos, save }) {
    async function summary(user) {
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
            gems: collection?.gems ?? null,
            cards: Object.values(owned).reduce((total, count) => total + (Number(count) || 0), 0),
            distinct: Object.values(owned).filter((count) => count > 0).length,
            games: Array.isArray(history) ? history.length : 0,
            wins: Array.isArray(history) ? history.filter((entry) => entry.result === 'victoire').length : 0,
        };
    }

    async function detail(user) {
        const decks = {};
        for (const [key, value] of Object.entries(user.save ?? {})) {
            if (key.startsWith('duel-deck-')) {
                decks[key.slice(10)] = await save.parse(value, []);
            }
        }
        return {
            ...(await summary(user)),
            owned: (await save.parse(user.save?.[COLL], null))?.owned ?? {},
            decks,
            tokens: (user.tokens ?? []).map((token) => ({ at: token.at })),
            history: await save.parse(user.save?.[HIST], []),
        };
    }

    async function publicProfile(pseudo) {
        const user = await repos.users.get(String(pseudo ?? ''));
        if (!user || user.banned) {
            return null;
        }
        const data = user.save ?? {};
        const stats = await save.parse(data[STATS], null);
        if (stats) {
            delete stats.seen;
        }
        const beaten = {
            ...((await save.parse(data[CAMPAGNE], {}))?.beaten ?? {}),
            ...((await save.parse(data[CAMPAGNE2], {}))?.beaten ?? {}),
        };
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
    return { summary, detail, publicProfile };
}
