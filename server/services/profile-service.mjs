// Profils : profil public d'un joueur (vu par les autres), classement, fiches de compte pour l'admin.

import { fail, ok } from '../domain/result.mjs';
import { titleEarnedBy } from '../../src/game/challenges.ts';
import { statsOf } from '../domain/player-stats.mjs';
import { claimsFromSave } from '../domain/rewards.mjs';
import { gameHistory, ownedCards, readSaveJson, readSaveText, SAVE_KEYS, savedDecks } from '../domain/save.mjs';
import { walletOf } from '../domain/wallet.mjs';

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
        const claims = claimsOfUser(user);
        const friends = (user.friends ?? []).length;
        const title = readSaveText(save, SAVE_KEYS.title, 40);

        // tout ce qui se gagne est lu dans ce que le serveur a noté (récompenses, compteurs, porte-monnaie) :
        // une sauvegarde bricolée ne change rien au profil vu par les autres
        return ok({
            pseudo: user.pseudo,
            trophies: user.trophies ?? 0,
            created: user.created ?? null,
            friends,
            stats: publicStats(user, friends),
            journal: await this.stats.playerGames(user.pseudo),
            beaten: claimed(claims, 'campaign'),
            owned: walletOf(user).owned,
            showcase: readSaveText(save, SAVE_KEYS.showcase, 80),
            title: title && titleEarnedBy(title, wonBy(claims, 'challenge'), wonBy(claims, 'story'), wonBy(claims, 'campaign')) ? title : null,
            challenges: claimed(claims, 'challenge'),
            stories: claimed(claims, 'story'),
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
 * Compteurs des hauts faits tenus par le serveur, sans les paliers déjà vus (inutiles aux autres joueurs).
 *
 * @param {User} user
 * @param {number} friends  Nombre d'amis actuel (record « amis »).
 */
function publicStats(user, friends) {
    const stats = { ...statsOf(user), maxFriends: Math.max(statsOf(user).maxFriends, friends) };
    delete stats.seen;

    return stats;
}

/**
 * Récompenses uniques du joueur, notées par le serveur (clé → date).
 *
 * @param {User} user
 * @returns {Record<string, string>}
 */
function claimsOfUser(user) {
    return user.claims ?? claimsFromSave(user.save);
}

/**
 * Récompenses d'un genre (« campaign », « challenge », « story »), par identifiant → date.
 *
 * @param {Record<string, string>} claims
 * @param {string} prefix
 */
function claimed(claims, prefix) {
    const start = `${prefix}:`;

    return Object.fromEntries(
        Object.entries(claims)
            .filter(([key]) => key.startsWith(start))
            .map(([key, at]) => [key.slice(start.length), at]),
    );
}

/** Test « gagné ? » pour un genre de récompense. */
function wonBy(claims, prefix) {
    return (id) => Boolean(claims[`${prefix}:${id}`]);
}
