// Compteurs du joueur pour les hauts faits (profil) : parties, victoires, séries, packs, quêtes, cadeaux du jour…
// Sauvegarde « crepuscule.stats » (synchronisée avec le compte comme toutes les clés « crepuscule.* »).
// À la première lecture, les parties sont reprises de l'historique (100 dernières : un minimum, pas un total exact).
// Module sans dépendance vers la collection ou la campagne (ils l'importent : pas de boucle).

import { addGame, emptyStats, mergeStats, readStats, type GameResult, type StatKey, type Stats } from './stats-core.ts';
import { scheduleSync } from './account.ts';
import { history, type GameRecord } from './session.ts';

const KEY = 'crepuscule.stats';

export type { GameResult, StatKey, Stats } from './stats-core.ts';
export { emptyStats, mergeStats } from './stats-core.ts';

/** Compteurs rejoués depuis un historique de parties (du plus récent au plus ancien, comme il est rangé). */
export function statsFromHistory(list: GameRecord[]): Stats {
    const s = emptyStats();
    for (const r of [...list].reverse()) {
        s.games++;
        if (r.result === 'victoire') {
            s.wins++;
            s.streak++;
            s.bestStreak = Math.max(s.bestStreak, s.streak);
            s.factionWins[r.faction] = (s.factionWins[r.faction] ?? 0) + 1;
            s.heroWins[r.hero] = (s.heroWins[r.hero] ?? 0) + 1;
            if (r.opp) s.onlineWins++;
            if (r.turns <= 6 && r.reason === 'cœur') s.fastWins++;
        } else {
            if (r.result === 'défaite') s.losses++;
            s.streak = 0;
        }
    }
    return s;
}

let cache: Stats | null = null;
export function stats(): Stats {
    if (cache) return cache;
    try {
        const s = readStats(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
        if (s) return (cache = s);
    } catch {
        /* ignoré */
    }
    cache = statsFromHistory(history());
    save();
    return cache;
}
function save() {
    try {
        localStorage.setItem(KEY, JSON.stringify(cache));
    } catch {
        /* ignoré */
    }
    scheduleSync();
}
/** Relit les compteurs (après chargement de la sauvegarde d'un compte). */
export function reloadStats() {
    cache = null;
}

/** Fin de partie (hors tutoriel). */
export function recordGame(r: GameResult) {
    addGame(stats(), r);
    save();
}

export function bumpStat(k: StatKey, n = 1) {
    if (n > 0) {
        stats()[k] += n;
        save();
    }
}
export function markBadgeSeen(id: string, tier: number) {
    const s = stats();
    if ((s.seen[id] ?? 0) !== tier) {
        s.seen[id] = tier;
        save();
    }
}
/** Ton profil : reprend les compteurs du journal du serveur s'ils sont plus hauts (parties d'avant les hauts faits). */
export function absorbStats(j: Partial<Stats> | null | undefined) {
    if (!j) return;
    const s = stats(),
        m = mergeStats(s, j);
    m.seen = s.seen;
    m.streak = s.streak;
    cache = m;
    save();
}

/** Records : ne retiennent que le plus haut. */
export function recordMax(k: 'maxGems' | 'maxFriends', v: number) {
    const s = stats();
    if (v > s[k]) {
        s[k] = v;
        save();
    }
}
