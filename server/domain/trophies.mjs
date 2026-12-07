// Barème des trophées (classement).
//   En ligne : gain 30 (15 à 45 selon l'écart de trophées), perte 8 (3 à 12).
//   Contre l'ordinateur : +5 / −1, victoire comptée à partir du 3e tour, 50 trophées gagnés par jour au plus,
//   une partie classée par minute au plus (la partie est jouée dans le navigateur, d'où ces garde-fous).
//   Partout : aucune perte sous 100 trophées (on encourage les débutants), jamais sous 0.

import { clamp } from './text.mjs';

/** Sous ce seuil, une défaite ne coûte rien. */
export const SAFE_TROPHIES = 100;

export const ONLINE_WIN = 30;
export const ONLINE_LOSS = 8;

export const BOT_WIN = 5;
export const BOT_LOSS = 1;
export const BOT_DAILY_MAX = 50;

export const DAY_MS = 24 * 3600_000;
const BOT_MIN_TURNS = 3;
const BOT_MIN_INTERVAL_MS = 60_000;

/**
 * Variation de trophées après une partie en ligne.
 *
 * @param {boolean} won
 * @param {number} mine    Trophées du joueur avant la partie.
 * @param {number} theirs  Trophées de l'adversaire avant la partie.
 * @returns {number}
 */
export function onlineDelta(won, mine, theirs) {
    const gap = theirs - mine;

    if (won) {
        return clamp(Math.round(ONLINE_WIN + gap / 20), 15, 45);
    }

    if (mine < SAFE_TROPHIES) {
        return 0;
    }

    return -clamp(Math.round(ONLINE_LOSS - gap / 60), 3, 12);
}

/**
 * Variation de trophées après une partie contre l'ordinateur.
 *
 * @param {object} game
 * @param {'victoire'|'défaite'} game.result
 * @param {number|null} game.turns
 * @param {number} mine          Trophées du joueur avant la partie.
 * @param {number} gainedToday   Trophées déjà gagnés contre l'ordinateur sur 24 h.
 * @param {number} sinceLastMs   Temps écoulé depuis sa dernière partie classée contre l'ordinateur.
 * @returns {{ delta: number, capped: boolean }}
 *          `capped` : victoire qui ne rapporte rien (plafond atteint ou partie trop courte).
 */
export function botDelta({ result, turns }, mine, gainedToday, sinceLastMs) {
    let delta;

    if (result === 'victoire') {
        delta = turns >= BOT_MIN_TURNS ? Math.min(BOT_WIN, BOT_DAILY_MAX - gainedToday) : 0;
    } else {
        delta = mine < SAFE_TROPHIES ? 0 : -BOT_LOSS;
    }

    const capped = result === 'victoire' && delta <= 0;

    if (sinceLastMs < BOT_MIN_INTERVAL_MS) {
        delta = Math.min(0, delta);
    }

    return { delta, capped };
}

/**
 * Applique une variation au compte : jamais sous 0, record mis à jour.
 *
 * @param {import('./types.mjs').User} user
 * @param {number} delta
 * @returns {number} La variation réellement appliquée.
 */
export function addTrophies(user, delta) {
    const before = user.trophies ?? 0;

    user.trophies = Math.max(0, before + delta);
    user.bestTrophies = Math.max(user.bestTrophies ?? 0, user.trophies);

    return user.trophies - before;
}
