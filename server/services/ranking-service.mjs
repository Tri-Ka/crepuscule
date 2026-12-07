// Calcul, migration et cache du classement des trophées.
import { keyOf } from '../domain/pseudo.mjs';

const BOT_WIN = 5;
const BOT_LOSS = 1;
const BOT_DAY_MAX = 50;
const DAY = 24 * 3600_000;
const SAFE = 100;

/**
 * Limite une valeur à un intervalle inclusif.
 * @param {number} value Valeur à limiter.
 * @param {number} min Borne inférieure.
 * @param {number} max Borne supérieure.
 * @returns {number} Valeur limitée.
 */
function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

/**
 * Calcule la variation de trophées contre un bot.
 * @param {object} event Résultat de la partie.
 * @param {number} trophies Trophées actuels du joueur.
 * @param {number} gained Trophées gagnés pendant la période.
 * @returns {number} Variation de trophées.
 */
function botDelta(event, trophies, gained) {
    if (event.result === 'victoire') {
        if (event.turns >= 3) {
            return Math.min(BOT_WIN, BOT_DAY_MAX - gained);
        }
        return 0;
    }
    return trophies < SAFE ? 0 : -BOT_LOSS;
}

/**
 * Calcule la variation de trophées d'une partie en ligne.
 * @param {boolean} won Indique si le joueur a gagné.
 * @param {number} trophies Trophées actuels du joueur.
 * @param {number} difference Écart de trophées avec l'adversaire.
 * @returns {number} Variation de trophées.
 */
function onlineDelta(won, trophies, difference) {
    if (won) {
        return clamp(Math.round(30 + difference / 20), 15, 45);
    }
    if (trophies < SAFE) {
        return 0;
    }
    return -clamp(Math.round(8 - difference / 60), 3, 12);
}

/**
 * Met à jour les trophées d'un joueur après une partie en ligne.
 * @param {object} player Joueur à modifier.
 * @param {object} opponent Adversaire du joueur.
 * @param {boolean} won Indique si le joueur a gagné.
 * @param {number} now Date de la partie en millisecondes.
 * @returns {object} Résultat de la mise à jour.
 */
function updateOnlinePlayer(player, opponent, won, now) {
    const trophies = player.trophies ?? 0;
    const difference = (opponent.trophies ?? 0) - trophies;
    const delta = onlineDelta(won, trophies, difference);

    player.trophies = Math.max(0, trophies + delta);
    player.bestTrophies = Math.max(player.bestTrophies ?? 0, player.trophies);
    player.ranked = [...recentEntries(player.ranked ?? [], now), { opp: opponent.pseudo, at: now, delta }];
    player.rankedGames = (player.rankedGames ?? 0) + 1;

    return { delta: player.trophies - trophies, total: player.trophies, capped: false };
}

/**
 * Indique si une entrée date de moins d'un jour.
 * @param {number} now Date actuelle en millisecondes.
 * @param {object} entry Entrée à examiner.
 * @returns {boolean} Vrai si l'entrée est récente.
 */
function isRecentEntry(now, entry) {
    return now - entry.at < DAY;
}

/**
 * Conserve les entrées de moins d'un jour, dans leur ordre initial.
 * @param {object[]} entries Entrées à filtrer.
 * @param {number} now Date actuelle en millisecondes.
 * @returns {object[]} Entrées récentes.
 */
function recentEntries(entries, now) {
    return entries.filter(isRecentEntry.bind(null, now));
}

/**
 * Ajoute le gain positif d'une entrée au total.
 * @param {number} gained Total des gains précédents.
 * @param {object} entry Entrée du journal.
 * @returns {number} Nouveau total des gains.
 */
function addPositiveGain(gained, entry) {
    return gained + Math.max(0, entry.delta);
}

/**
 * Calcule les trophées positifs gagnés dans les entrées.
 * @param {object[]} entries Entrées du journal.
 * @returns {number} Somme des gains positifs.
 */
function positiveGains(entries) {
    return entries.reduce(addPositiveGain, 0);
}

/**
 * Calcule la variation historique d'une victoire contre un bot.
 * @param {object} event Événement historique.
 * @param {string} key Clé du joueur.
 * @param {Map} days Gains déjà enregistrés par jour.
 * @returns {number} Variation de trophées.
 */
function replayBotWin(event, key, days) {
    const dayKey = `${key}|${String(event.at).slice(0, 10)}`;
    const gained = days.get(dayKey) ?? 0;
    const delta = (event.turns ?? 0) >= 3 ? Math.min(BOT_WIN, BOT_DAY_MAX - gained) : 0;
    days.set(dayKey, gained + Math.max(0, delta));
    return delta;
}

/**
 * Rejoue un événement dans les états de migration.
 * @param {object} event Événement historique.
 * @param {Map} states États des joueurs.
 * @param {Map} days Gains contre les bots par jour.
 * @returns {void} Aucun résultat.
 */
function replayEvent(event, states, days) {
    if (event.result !== 'victoire' && event.result !== 'défaite') {
        return;
    }
    const key = keyOf(event.pseudo);
    const state = states.get(key) ?? { trophies: 0, best: 0, games: 0 };
    const online = event.mode === 'en ligne';
    let delta;

    if (event.result === 'victoire' && online) {
        delta = 30;
    } else if (event.result === 'victoire') {
        delta = replayBotWin(event, key, days);
    } else if (state.trophies < SAFE) {
        delta = 0;
    } else {
        delta = online ? -8 : -BOT_LOSS;
    }
    state.trophies = Math.max(0, state.trophies + delta);
    state.best = Math.max(state.best, state.trophies);
    if (online) {
        state.games++;
    }
    states.set(key, state);
}

/**
 * Applique les trophées d'une partie contre un bot et sauvegarde le joueur.
 * @param {object} repos Dépôts de données.
 * @param {object} cache Cache du classement.
 * @param {object} user Joueur à modifier.
 * @param {object} event Résultat de la partie.
 * @returns {Promise<object|null>} Résultat ou absence de changement.
 */
async function botTrophies(repos, cache, user, event) {
    if (event.result !== 'victoire' && event.result !== 'défaite') {
        return null;
    }
    const now = Date.now();
    const trophies = user.trophies ?? 0;
    const log = recentEntries(user.botRanked ?? [], now);
    const gained = positiveGains(log);
    const last = log.at(-1)?.at ?? 0;
    let delta = botDelta(event, trophies, gained);
    const capped = event.result === 'victoire' && delta <= 0;
    if (now - last < 60_000) {
        delta = Math.min(0, delta);
    }

    user.trophies = Math.max(0, trophies + delta);
    user.bestTrophies = Math.max(user.bestTrophies ?? 0, user.trophies);
    user.botRanked = [...log, { at: now, delta: user.trophies - trophies }];
    await repos.users.save(user);
    cache.at = 0;

    return { delta: user.trophies - trophies, total: user.trophies, capped, bot: true };
}

/**
 * Charge les joueurs d'un salon dans leur ordre initial.
 * @param {object} repos Dépôts de données.
 * @param {object} room Salon de jeu.
 * @returns {Promise<object[]>} Joueurs chargés.
 */
async function loadRoomUsers(repos, room) {
    const users = [];
    for (const player of room.players) {
        users.push(await repos.users.get(player.pseudo));
    }
    return users;
}

/**
 * Indique si un joueur chargé est absent.
 * @param {object|null} user Joueur chargé.
 * @returns {boolean} Vrai si le joueur est absent.
 */
function missingUser(user) {
    return !user;
}

/**
 * Applique les trophées d'une partie en ligne aux joueurs du salon.
 * @param {object} repos Dépôts de données.
 * @param {object} cache Cache du classement.
 * @param {object} room Salon de jeu.
 * @returns {Promise<void>} Aucun résultat.
 */
async function applyTrophies(repos, cache, room) {
    const winner = room.g.winner;
    if (winner === 'draw' || winner === null) {
        return;
    }
    const users = await loadRoomUsers(repos, room);
    if (users.some(missingUser)) {
        return;
    }
    const now = Date.now();
    const result = {};
    for (let index = 0; index < users.length; index++) {
        const user = users[index];
        result[user.pseudo] = updateOnlinePlayer(user, users[1 - index], room.seats[index] === winner, now);
    }

    for (const user of users) {
        await repos.users.save(user);
    }
    room.trophies = result;
    cache.at = 0;
}

/**
 * Indique si un joueur doit figurer dans le classement.
 * @param {object} user Joueur à examiner.
 * @returns {boolean} Vrai si le joueur est classé.
 */
function isRanked(user) {
    return (
        ((user.rankedGames ?? 0) > 0 || (user.bestTrophies ?? 0) > 0 || (user.botRanked ?? []).length > 0) &&
        !user.banned
    );
}

/**
 * Prépare les données publiques d'un joueur classé.
 * @param {object} user Joueur à présenter.
 * @returns {object} Entrée publique du classement.
 */
function rankingEntry(user) {
    return { pseudo: user.pseudo, trophies: user.trophies ?? 0, games: user.rankedGames ?? 0 };
}

/**
 * Compare deux entrées selon les trophées puis le pseudo.
 * @param {object} first Première entrée.
 * @param {object} second Seconde entrée.
 * @returns {number} Ordre relatif des entrées.
 */
function compareRanking(first, second) {
    return second.trophies - first.trophies || first.pseudo.localeCompare(second.pseudo);
}

/**
 * Retourne le classement en actualisant son cache si nécessaire.
 * @param {object} repos Dépôts de données.
 * @param {object} cache Cache du classement.
 * @returns {Promise<object[]>} Classement des joueurs.
 */
async function getRanking(repos, cache) {
    if (Date.now() - cache.at > 30_000) {
        const users = await repos.users.list();
        cache.ranking = users.filter(isRanked).map(rankingEntry).sort(compareRanking);
        cache.at = Date.now();
    }
    return cache.ranking;
}

/**
 * Sauvegarde les états migrés des joueurs présents dans l'historique.
 * @param {object} repos Dépôts de données.
 * @param {Map} states États issus de l'historique.
 * @returns {Promise<number>} Nombre de comptes sauvegardés.
 */
async function saveMigratedUsers(repos, states) {
    let count = 0;
    for (const user of await repos.users.list()) {
        const state = states.get(keyOf(user.pseudo));
        if (!state) {
            continue;
        }
        user.trophies = state.trophies;
        user.bestTrophies = state.best;
        user.rankedGames = Math.max(user.rankedGames ?? 0, state.games);
        await repos.users.save(user);
        count++;
    }
    return count;
}

/**
 * Migre une seule fois les trophées à partir des événements historiques.
 * @param {object} repos Dépôts de données.
 * @returns {Promise<void>} Aucun résultat.
 */
async function migrateTrophies(repos) {
    const mark = 'migration-trophees-v1';
    if (await repos.flags.has(mark)) {
        return;
    }
    const states = new Map();
    const days = new Map();
    for (const event of await repos.events.eventsAsc('game')) {
        replayEvent(event, states, days);
    }

    const count = await saveMigratedUsers(repos, states);
    await repos.flags.set(mark);
    console.log(`migration trophées : ${count} comptes`);
}

/**
 * Crée le service de classement et son cache.
 * @param {object} deps Dépendances contenant les dépôts.
 * @returns {object} Méthodes asynchrones du classement.
 */
export function createRankingService({ repos }) {
    const cache = { ranking: [], at: 0 };
    return {
        botTrophies: botTrophies.bind(null, repos, cache),
        applyTrophies: applyTrophies.bind(null, repos, cache),
        getRanking: getRanking.bind(null, repos, cache),
        migrateTrophies: migrateTrophies.bind(null, repos),
    };
}
