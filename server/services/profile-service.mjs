// Profils : profil public d'un joueur (vu par les autres), classement, fiches de compte pour l'admin.

import { fail, ok } from '../domain/result.mjs';
import { gameHistory, ownedCards, readSaveJson, readSaveText, SAVE_KEYS, savedDecks } from '../domain/save.mjs';

/** @typedef {import('../domain/types.mjs').User} User */

const RANKING_TOP = 100;

export class ProfileService {
    /**
     * @param {object} deps
     * @param {import('../repositories/index.mjs').Repos} deps.repos
     * @param {import('./stats-service.mjs').StatsService} deps.stats
     * @param {import('./ranking-service.mjs').RankingService} deps.ranking
     */
    constructor({ repos, stats, ranking }) {
        this.users = repos.users;
        this.stats = stats;
        this.ranking = ranking;
    }

    /**
     * Profil public d'un joueur : hauts faits, trophées de campagne, héros battus, cartes possédées.
     *
     * @param {string} pseudo
     * @returns {Promise<import('../domain/types.mjs').ServiceResult>}
     */
    async publicProfile(pseudo) {
        const user = await this.users.get(pseudo);
        if (!user || user.banned) {
            return fail('player_missing');
        }

        const save = user.save ?? {};

        return ok({
            pseudo: user.pseudo,
            trophies: user.trophies ?? 0,
            created: user.created ?? null,
            friends: (user.friends ?? []).length,
            stats: publicStats(save),
            journal: await this.stats.playerGames(user.pseudo),
            history: gameHistory(save),
            beaten: beatenHeroes(save),
            owned: ownedCards(save),
            showcase: readSaveText(save, SAVE_KEYS.showcase, 80),
            title: readSaveText(save, SAVE_KEYS.title, 40),
            challenges: readSaveJson(save, SAVE_KEYS.challenges, {})?.won ?? {},
            stories: readSaveJson(save, SAVE_KEYS.stories, {}) ?? {},
        });
    }

    /**
     * Les 100 premiers du classement, et la place du joueur.
     *
     * @param {User} user
     */
    async rankingFor(user) {
        const all = await this.ranking.ranking();
        const position = all.findIndex((entry) => entry.pseudo === user.pseudo);

        return {
            top: all.slice(0, RANKING_TOP),
            total: all.length,
            me: {
                pseudo: user.pseudo,
                trophies: user.trophies ?? 0,
                best: user.bestTrophies ?? 0,
                rank: position >= 0 ? position + 1 : null,
            },
        };
    }

    /**
     * Résumé d'un compte pour la liste de l'admin.
     *
     * @param {User} user
     */
    summary(user) {
        const owned = ownedCards(user.save);
        const history = gameHistory(user.save);
        const games = Array.isArray(history) ? history : [];

        return {
            pseudo: user.pseudo,
            role: user.role ?? 'joueur',
            banned: user.banned ?? null,
            created: user.created,
            lastSeen: user.lastSeen ?? null,
            lastIp: user.lastIp ?? null,
            savedAt: user.savedAt ?? null,
            sessions: (user.tokens ?? []).length,
            secret: Boolean(user.secretQ),
            email: user.email ?? null,
            emailOk: Boolean(user.emailOk),
            trophies: user.trophies ?? 0,
            gems: readSaveJson(user.save, SAVE_KEYS.collection, null)?.gems ?? null,
            cards: Object.values(owned).reduce((sum, count) => sum + (Number(count) || 0), 0),
            distinct: Object.values(owned).filter((count) => count > 0).length,
            games: games.length,
            wins: games.filter((game) => game.result === 'victoire').length,
        };
    }

    /**
     * Fiche détaillée d'un compte pour l'admin : résumé, cartes, decks, sessions, historique.
     *
     * @param {User} user
     */
    detail(user) {
        return {
            ...this.summary(user),
            owned: ownedCards(user.save),
            decks: savedDecks(user.save),
            tokens: (user.tokens ?? []).map((session) => ({ at: session.at })),
            history: gameHistory(user.save),
        };
    }
}

/**
 * Statistiques du jeu, sans la liste des cartes déjà vues (inutile aux autres joueurs).
 *
 * @param {Record<string, string>} save
 */
function publicStats(save) {
    const stats = readSaveJson(save, SAVE_KEYS.stats, null);

    if (stats) {
        delete stats.seen;
    }

    return stats;
}

/**
 * Héros battus dans les deux campagnes.
 *
 * @param {Record<string, string>} save
 */
function beatenHeroes(save) {
    return {
        ...(readSaveJson(save, SAVE_KEYS.campaign, {})?.beaten ?? {}),
        ...(readSaveJson(save, SAVE_KEYS.campaign2, {})?.beaten ?? {}),
    };
}
