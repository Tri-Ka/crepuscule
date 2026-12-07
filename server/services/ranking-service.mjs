// Calcul, migration et cache du classement des trophées.
import { keyOf } from '../domain/pseudo.mjs';

const BOT_WIN = 5;
const BOT_LOSS = 1;
const BOT_DAY_MAX = 50;
const DAY = 24 * 3600_000;
const SAFE = 100;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function botDelta(event, mine, gained) {
    if (event.result === 'victoire') {
        if (event.turns >= 3) {
            return Math.min(BOT_WIN, BOT_DAY_MAX - gained);
        }
        return 0;
    }
    return mine < SAFE ? 0 : -BOT_LOSS;
}

function onlineDelta(won, mine, difference) {
    if (won) {
        return clamp(Math.round(30 + difference / 20), 15, 45);
    }
    if (mine < SAFE) {
        return 0;
    }
    return -clamp(Math.round(8 - difference / 60), 3, 12);
}

function updateOnlinePlayer(player, opponent, won, now) {
    const mine = player.trophies ?? 0;
    const difference = (opponent.trophies ?? 0) - mine;
    const delta = onlineDelta(won, mine, difference);
    player.trophies = Math.max(0, mine + delta);
    player.bestTrophies = Math.max(player.bestTrophies ?? 0, player.trophies);
    player.ranked = [
        ...(player.ranked ?? []).filter((entry) => now - entry.at < DAY),
        { opp: opponent.pseudo, at: now, delta },
    ];
    player.rankedGames = (player.rankedGames ?? 0) + 1;
    return { delta: player.trophies - mine, total: player.trophies, capped: false };
}

function replayEvent(event, states, days) {
    if (event.result !== 'victoire' && event.result !== 'défaite') {
        return;
    }
    const key = keyOf(event.pseudo);
    const state = states.get(key) ?? { t: 0, best: 0, n: 0 };
    const online = event.mode === 'en ligne';
    let delta;
    if (event.result === 'victoire' && online) {
        delta = 30;
    } else if (event.result === 'victoire') {
        const dayKey = `${key}|${String(event.at).slice(0, 10)}`;
        const gained = days.get(dayKey) ?? 0;
        delta = (event.turns ?? 0) >= 3 ? Math.min(BOT_WIN, BOT_DAY_MAX - gained) : 0;
        days.set(dayKey, gained + Math.max(0, delta));
    } else if (state.t < SAFE) {
        delta = 0;
    } else {
        delta = online ? -8 : -BOT_LOSS;
    }
    state.t = Math.max(0, state.t + delta);
    state.best = Math.max(state.best, state.t);
    if (online) {
        state.n++;
    }
    states.set(key, state);
}

/**
 * Crée le service de classement et son cache.
 * @param {object} deps Dépendances contenant les dépôts.
 * @returns {object} Méthodes asynchrones du classement.
 */
export function createRankingService({ repos }) {
    let ranking = [];
    let rankingAt = 0;

    async function botTrophies(user, event) {
        if (event.result !== 'victoire' && event.result !== 'défaite') {
            return null;
        }
        const now = Date.now();
        const mine = user.trophies ?? 0;
        const log = (user.botRanked ?? []).filter((entry) => now - entry.at < DAY);
        const gained = log.reduce((sum, entry) => sum + Math.max(0, entry.delta), 0);
        const last = log.at(-1)?.at ?? 0;
        let delta = botDelta(event, mine, gained);
        const capped = event.result === 'victoire' && delta <= 0;
        if (now - last < 60_000) {
            delta = Math.min(0, delta);
        }
        user.trophies = Math.max(0, mine + delta);
        user.bestTrophies = Math.max(user.bestTrophies ?? 0, user.trophies);
        user.botRanked = [...log, { at: now, delta: user.trophies - mine }];
        await repos.users.save(user);
        rankingAt = 0;
        return { delta: user.trophies - mine, total: user.trophies, capped, bot: true };
    }

    async function applyTrophies(room) {
        const winner = room.g.winner;
        if (winner === 'draw' || winner === null) {
            return;
        }
        const users = [];
        for (const player of room.players) {
            users.push(await repos.users.get(player.pseudo));
        }
        if (users.some((user) => !user)) {
            return;
        }
        const now = Date.now();
        const result = {};
        users.forEach((user, index) => {
            result[user.pseudo] = updateOnlinePlayer(user, users[1 - index], room.seats[index] === winner, now);
        });
        for (const user of users) {
            await repos.users.save(user);
        }
        room.trophies = result;
        rankingAt = 0;
    }

    async function getRanking() {
        if (Date.now() - rankingAt > 30_000) {
            const users = await repos.users.list();
            ranking = users
                .filter(
                    (user) =>
                        ((user.rankedGames ?? 0) > 0 ||
                            (user.bestTrophies ?? 0) > 0 ||
                            (user.botRanked ?? []).length > 0) &&
                        !user.banned,
                )
                .map((user) => ({
                    pseudo: user.pseudo,
                    trophies: user.trophies ?? 0,
                    games: user.rankedGames ?? 0,
                }))
                .sort((a, b) => b.trophies - a.trophies || a.pseudo.localeCompare(b.pseudo));
            rankingAt = Date.now();
        }
        return ranking;
    }

    async function migrateTrophies() {
        const mark = 'migration-trophees-v1';
        if (await repos.flags.has(mark)) {
            return;
        }
        const states = new Map();
        const days = new Map();
        for (const event of await repos.events.eventsAsc('game')) {
            replayEvent(event, states, days);
        }
        let count = 0;
        for (const user of await repos.users.list()) {
            const state = states.get(keyOf(user.pseudo));
            if (!state) {
                continue;
            }
            user.trophies = state.t;
            user.bestTrophies = state.best;
            user.rankedGames = Math.max(user.rankedGames ?? 0, state.n);
            await repos.users.save(user);
            count++;
        }
        await repos.flags.set(mark);
        console.log(`migration trophées : ${count} comptes`);
    }

    return { botTrophies, applyTrophies, getRanking, migrateTrophies };
}
