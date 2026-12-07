// Compteurs des hauts faits (profil) : calculs purs, communs au jeu et au serveur.
//
// Le jeu tient ses compteurs dans sa sauvegarde (stats.ts) ; sur un compte en ligne, le serveur tient aussi les
// siens (ceux que voient les autres joueurs), avec les mêmes fonctions : une sauvegarde bricolée ne gonfle pas le
// profil public.

import type { Faction } from '../types.ts';
import type { EndTally, GameTally } from './game-tally.ts';

export interface Stats {
    games: number;
    wins: number;
    losses: number;
    onlineWins: number;
    /** Série de victoires en cours, et la meilleure. */
    streak: number;
    bestStreak: number;
    /** Victoires par faction jouée. */
    factionWins: Partial<Record<Faction, number>>;
    /** Victoires en 6 tours ou moins ; victoires avec 2 PV de Cœur ou moins. */
    fastWins: number;
    clutchWins: number;
    packs: number;
    quests: number;
    daily: number;
    /** Actions en partie (les tiennes) : créatures posées, sorts lancés, pouvoirs utilisés, créatures ennemies tuées. */
    creatures: number;
    spells: number;
    power: number;
    kills: number;
    /** Cartes revendues ; victoires sans perdre un PV de Cœur ; héros avec lesquels tu as gagné. */
    sold: number;
    flawless: number;
    heroWins: Record<string, number>;
    /** Records gardés (ils ne redescendent pas) : gemmes possédées d'un coup, nombre d'amis. */
    maxGems: number;
    maxFriends: number;
    /** Palier déjà montré dans le profil, par haut fait (pour marquer les nouveaux). */
    seen: Record<string, number>;
}

/** Résultat d'une partie, tel que le compte le profil. */
export interface GameResult {
    result: 'victoire' | 'défaite' | 'égalité';
    faction: Faction;
    hero: string;
    online: boolean;
    turns: number;
    heart: number;
    heartMax: number;
    byHeart: boolean;
}

/** Compteurs qui s'additionnent un par un. */
export type StatKey = 'packs' | 'quests' | 'daily' | 'creatures' | 'spells' | 'power' | 'kills' | 'sold';

export const emptyStats = (): Stats => ({
    games: 0,
    wins: 0,
    losses: 0,
    onlineWins: 0,
    streak: 0,
    bestStreak: 0,
    factionWins: {},
    fastWins: 0,
    clutchWins: 0,
    packs: 0,
    quests: 0,
    daily: 0,
    creatures: 0,
    spells: 0,
    power: 0,
    kills: 0,
    sold: 0,
    flawless: 0,
    heroWins: {},
    maxGems: 0,
    maxFriends: 0,
    seen: {},
});

/**
 * Compteurs lus d'une sauvegarde (champs manquants complétés), ou null s'ils sont absents ou abîmés.
 *
 * @param raw  Objet lu dans la sauvegarde.
 */
export function readStats(raw: unknown): Stats | null {
    const s = raw as Stats | null;
    if (!s || typeof s !== 'object' || typeof s.games !== 'number') return null;

    return { ...emptyStats(), ...s, factionWins: s.factionWins ?? {}, heroWins: s.heroWins ?? {}, seen: s.seen ?? {} };
}

/** Ajoute une partie finie aux compteurs. */
export function addGame(s: Stats, r: GameResult): void {
    s.games++;
    if (r.result === 'victoire') {
        s.wins++;
        s.streak++;
        s.bestStreak = Math.max(s.bestStreak, s.streak);
        s.factionWins[r.faction] = (s.factionWins[r.faction] ?? 0) + 1;
        s.heroWins[r.hero] = (s.heroWins[r.hero] ?? 0) + 1;
        if (r.online) s.onlineWins++;
        if (r.heart >= r.heartMax) s.flawless++;
        if (r.byHeart && r.turns <= 6) s.fastWins++;
        if (r.heart <= 2) s.clutchWins++;
    } else {
        if (r.result === 'défaite') s.losses++;
        s.streak = 0;
    }
}

/** Résultat d'une partie finie (game-tally.ts). */
export function resultOf(end: EndTally): GameResult {
    return {
        result: end.draw ? 'égalité' : end.won ? 'victoire' : 'défaite',
        faction: end.faction,
        hero: end.hero,
        online: end.online,
        turns: end.turns,
        heart: end.heart,
        heartMax: end.heartMax,
        byHeart: end.byHeart,
    };
}

/** Ajoute une partie arbitrée par le serveur : son résultat et ses compteurs d'actions. */
export function addTally(s: Stats, tally: GameTally): void {
    addGame(s, resultOf(tally.end));
    for (const key of ['creatures', 'spells', 'power', 'kills'] as const) s[key] += tally.moves[key];
}

/** Fusion de plusieurs sources (compteurs, journal du serveur, historique) : le plus haut de chaque compteur. */
export function mergeStats(base: Stats, ...more: (Partial<Stats> | null | undefined)[]): Stats {
    const out: Stats = {
        ...emptyStats(),
        ...base,
        factionWins: { ...base.factionWins },
        heroWins: { ...base.heroWins },
    };
    const numbers = out as unknown as Record<string, number>;

    for (const m of more) {
        if (!m) continue;
        for (const [k, v] of Object.entries(m)) {
            if (typeof v === 'number' && typeof numbers[k] === 'number' && k !== 'streak')
                numbers[k] = Math.max(numbers[k], v);
        }
        for (const [f, n] of Object.entries(m.factionWins ?? {}))
            out.factionWins[f as Faction] = Math.max(out.factionWins[f as Faction] ?? 0, n ?? 0);
        for (const [h, n] of Object.entries(m.heroWins ?? {})) out.heroWins[h] = Math.max(out.heroWins[h] ?? 0, n ?? 0);
    }

    return out;
}
