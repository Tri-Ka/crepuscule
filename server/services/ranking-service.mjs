// Trophées et classement. Le barème est dans domain/trophies.mjs ; ici, on l'applique aux comptes.

import { pseudoKey } from '../domain/pseudo.mjs';
import {
    addTrophies,
    botDelta,
    BOT_DAILY_MAX,
    BOT_LOSS,
    BOT_WIN,
    DAY_MS,
    ONLINE_LOSS,
    ONLINE_WIN,
    onlineDelta,
    SAFE_TROPHIES,
} from '../domain/trophies.mjs';

/** @typedef {import('../domain/types.mjs').User} User */

const RANKING_CACHE_MS = 30_000;
const MIGRATION_FLAG = 'migration-trophees-v1';

export class RankingService {
    /**
     * @param {{ repos: import('../repositories/index.mjs').Repos }} deps
     */
    constructor({ repos }) {
        this.users = repos.users;
        this.events = repos.events;
        this.flags = repos.flags;
        this.cache = { list: [], builtAt: 0 };
    }

    /**
     * Trophées d'une partie contre l'ordinateur, appliqués et enregistrés.
     *
     * @param {User} user
     * @param {{ result: string, turns: number|null }} game
     * @returns {Promise<object|null>} null si la partie n'est ni gagnée ni perdue (égalité, abandon…).
     */
    async applyBotGame(user, game) {
        if (game.result !== 'victoire' && game.result !== 'défaite') {
            return null;
        }

        const now = Date.now();
        const recent = (user.botRanked ?? []).filter((entry) => now - entry.at < DAY_MS);
        const gainedToday = recent.reduce((sum, entry) => sum + Math.max(0, entry.delta), 0);
        const lastAt = recent.at(-1)?.at ?? 0;

        const { delta, capped } = botDelta(game, user.trophies ?? 0, gainedToday, now - lastAt);
        const applied = addTrophies(user, delta);

        user.botRanked = [...recent, { at: now, delta: applied }];
        await this.users.save(user);
        this.#invalidate();

        return { delta: applied, total: user.trophies, capped, bot: true };
    }

    /**
     * Trophées d'une partie en ligne finie, appliqués aux deux joueurs.
     * Le serveur a joué chaque coup : le résultat est sûr.
     *
     * @param {import('../domain/types.mjs').Room} room
     * @returns {Promise<Record<string, object>|null>} Par pseudo : { delta, total, capped } ; null si égalité.
     */
    async applyOnlineGame(room) {
        const winnerSeat = room.g.winner;
        if (winnerSeat === 'draw' || winnerSeat === null) {
            return null;
        }

        const players = await Promise.all(room.players.map((player) => this.users.get(player.pseudo)));
        if (players.some((user) => !user)) {
            return null;
        }

        const before = players.map((user) => user.trophies ?? 0);
        const results = {};

        players.forEach((user, index) => {
            const won = room.seats[index] === winnerSeat;
            results[user.pseudo] = this.#recordOnlineGame(
                user,
                won,
                before[index],
                before[1 - index],
                players[1 - index],
            );
        });

        for (const user of players) {
            await this.users.save(user);
        }
        this.#invalidate();

        return results;
    }

    /**
     * Classement de tous les joueurs qui ont joué au moins une partie classée (recalculé toutes les 30 s au plus).
     *
     * @returns {Promise<{ pseudo: string, trophies: number, games: number }[]>}
     */
    async ranking() {
        if (Date.now() - this.cache.builtAt > RANKING_CACHE_MS) {
            const users = await this.users.list();

            this.cache.list = users
                .filter((user) => isRanked(user) && !user.banned)
                .map((user) => ({ pseudo: user.pseudo, trophies: user.trophies ?? 0, games: user.rankedGames ?? 0 }))
                .sort((a, b) => b.trophies - a.trophies || a.pseudo.localeCompare(b.pseudo));
            this.cache.builtAt = Date.now();
        }

        return this.cache.list;
    }

    /**
     * Migration unique : trophées recalculés pour les comptes existants en rejouant le journal des parties,
     * du plus ancien au plus récent, avec les règles de base (sans les écarts de niveau).
     */
    async migrateOnce() {
        if (await this.flags.has(MIGRATION_FLAG)) {
            return;
        }

        const totals = replayGames(await this.events.listOldestFirst('game'));
        let updated = 0;

        for (const user of await this.users.list()) {
            const total = totals.get(pseudoKey(user.pseudo));
            if (!total) {
                continue;
            }

            user.trophies = total.trophies;
            user.bestTrophies = total.best;
            user.rankedGames = Math.max(user.rankedGames ?? 0, total.online);
            await this.users.save(user);
            updated++;
        }

        await this.flags.set(MIGRATION_FLAG);
        console.log(`migration trophées : ${updated} comptes`);
    }

    // ---------- aides internes ----------

    /** Applique une partie en ligne à un joueur et renvoie ce qu'il en verra. */
    #recordOnlineGame(user, won, mine, theirs, opponent) {
        const delta = onlineDelta(won, mine, theirs);
        const now = Date.now();

        addTrophies(user, delta);
        user.ranked = [
            ...(user.ranked ?? []).filter((entry) => now - entry.at < DAY_MS),
            { opp: opponent.pseudo, at: now, delta },
        ];
        user.rankedGames = (user.rankedGames ?? 0) + 1;

        return { delta: user.trophies - mine, total: user.trophies, capped: false };
    }

    /** Le classement sera recalculé à la prochaine demande. */
    #invalidate() {
        this.cache.builtAt = 0;
    }
}

/**
 * Le joueur apparaît-il au classement ?
 *
 * @param {User} user
 */
function isRanked(user) {
    return (user.rankedGames ?? 0) > 0 || (user.bestTrophies ?? 0) > 0 || (user.botRanked ?? []).length > 0;
}

/**
 * Rejoue les parties du journal et renvoie, par clé de pseudo, les trophées obtenus.
 *
 * @param {object[]} games  Événements 'game', du plus ancien au plus récent.
 * @returns {Map<string, { trophies: number, best: number, online: number }>}
 */
function replayGames(games) {
    const totals = new Map();
    const botGainsPerDay = new Map();

    for (const game of games) {
        if (game.result !== 'victoire' && game.result !== 'défaite') {
            continue;
        }

        const key = pseudoKey(game.pseudo);
        const total = totals.get(key) ?? { trophies: 0, best: 0, online: 0 };
        const online = game.mode === 'en ligne';
        const delta = replayDelta(game, total.trophies, online, botGainsPerDay, key);

        total.trophies = Math.max(0, total.trophies + delta);
        total.best = Math.max(total.best, total.trophies);
        if (online) {
            total.online++;
        }

        totals.set(key, total);
    }

    return totals;
}

/**
 * Variation d'une partie rejouée par la migration (barème de base, plafond journalier contre l'ordinateur).
 *
 * @param {object} game
 * @param {number} trophies   Trophées du joueur avant cette partie.
 * @param {boolean} online
 * @param {Map<string, number>} botGainsPerDay  Gains contre l'ordinateur par « joueur|jour » (mis à jour ici).
 * @param {string} key        Clé du pseudo.
 * @returns {number}
 */
function replayDelta(game, trophies, online, botGainsPerDay, key) {
    if (game.result !== 'victoire') {
        if (trophies < SAFE_TROPHIES) {
            return 0;
        }
        return online ? -ONLINE_LOSS : -BOT_LOSS;
    }

    if (online) {
        return ONLINE_WIN;
    }

    const dayKey = `${key}|${String(game.at).slice(0, 10)}`;
    const gained = botGainsPerDay.get(dayKey) ?? 0;
    const delta = (game.turns ?? 0) >= 3 ? Math.min(BOT_WIN, BOT_DAILY_MAX - gained) : 0;

    botGainsPerDay.set(dayKey, gained + Math.max(0, delta));

    return delta;
}
