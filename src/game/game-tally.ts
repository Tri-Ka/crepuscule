// Ce que compte une partie pour les quêtes et les hauts faits : créatures posées, sorts lancés, pouvoirs utilisés,
// dégâts au Cœur adverse, créatures ennemies détruites, et le résultat final.
//
// Commun au jeu et au serveur : le jeu compte coup par coup (pour annoncer une quête accomplie aussitôt), le serveur
// rejoue la partie qu'il a arbitrée (replayGame) et obtient exactement les mêmes nombres.

import { CARD_BY_ID } from '../cards/index.ts';
import { CONFIG } from '../config.ts';
import { applyAction, cloneState } from '../engine.ts';
import { HERO_BY_ID } from '../heroes.ts';
import type { Action, Faction, GameState } from '../types.ts';
import { foeOf } from './campaign.ts';

/** Compteurs d'un coup ou d'une partie. */
export interface MoveCounts {
    creatures: number;
    spells: number;
    power: number;
    heart: number;
    kills: number;
}

/** État relevé juste avant un coup, pour mesurer ce qu'il a fait. */
export interface MoveSnapshot {
    /** Genre de la carte jouée par le joueur (créature, sort…), sinon undefined. */
    kind?: string;
    /** Le joueur utilise le pouvoir de son héros. */
    power: boolean;
    foeHeart: number;
    foeUids: number[];
}

/** Résultat de la partie vu par le joueur. */
export interface EndTally {
    won: boolean;
    draw: boolean;
    /** Le joueur a capitulé (ne compte pas comme une partie jouée). */
    quit: boolean;
    faction: Faction;
    hero: string;
    heart: number;
    heartMax: number;
    /** Nombre de tours du joueur. */
    turns: number;
    /** Gagnée en détruisant le Cœur adverse. */
    byHeart: boolean;
    /** Contre un autre joueur. */
    online: boolean;
}

/** Une partie entière : compteurs cumulés, résultat, et si elle compte pour les quêtes « hardcore ». */
export interface GameTally {
    moves: MoveCounts;
    end: EndTally;
    hardOk: boolean;
}

/** Coup enregistré par le serveur (la capitulation n'est pas un coup du moteur). */
export interface RecordedMove {
    seat: number;
    action: Action | { type: 'concede' };
}

export const noCounts = (): MoveCounts => ({ creatures: 0, spells: 0, power: 0, heart: 0, kills: 0 });

/**
 * Relevé avant un coup.
 *
 * @param g     Partie, avant le coup.
 * @param me    Place du joueur dont on compte la progression.
 * @param action
 */
export function beforeMove(g: GameState, me: 0 | 1, action: Action): MoveSnapshot {
    const mine = g.active === me;
    const foe = g.players[1 - me];

    return {
        kind: mine && action.type === 'play' ? CARD_BY_ID[g.players[me].hand[action.handIdx]]?.kind : undefined,
        power: mine && action.type === 'power',
        foeHeart: foe.heart,
        foeUids: foe.board.map((creature) => creature.uid),
    };
}

/**
 * Ce qu'a fait le coup, d'après le relevé d'avant.
 * Dégâts au Cœur et créatures détruites comptent quel que soit le joueur qui a agi (comme dans le jeu).
 *
 * @param g     Partie, après le coup.
 * @param me
 * @param before
 */
export function afterMove(g: GameState, me: 0 | 1, before: MoveSnapshot): MoveCounts {
    const foe = g.players[1 - me];
    const stillThere = new Set(foe.board.map((creature) => creature.uid));

    return {
        creatures: before.kind === 'creature' ? 1 : 0,
        spells: before.kind === 'spell' ? 1 : 0,
        power: before.power ? 1 : 0,
        heart: Math.max(0, before.foeHeart - foe.heart),
        kills: before.foeUids.filter((uid) => !stillThere.has(uid)).length,
    };
}

/**
 * Résultat de la partie finie, vu par le joueur.
 *
 * @param g
 * @param me
 * @param online  Contre un autre joueur.
 */
export function endTally(g: GameState, me: 0 | 1, online: boolean): EndTally {
    const player = g.players[me];
    const won = g.winner === me;

    return {
        won,
        draw: g.winner === 'draw',
        quit: !won && g.endReason === 'abandon',
        faction: HERO_BY_ID[player.hero]?.faction,
        hero: player.hero,
        heart: player.heart,
        heartMax: CONFIG.HEART,
        turns: Math.ceil(g.turn / 2),
        byHeart: g.endReason === 'cœur',
        online,
    };
}

/**
 * Les quêtes « hardcore » ne progressent pas en défi ni contre les héros faciles de la campagne (niveaux 0 et 1).
 *
 * @param start  Mode de la partie contre l'ordinateur (vide pour une partie libre ou en ligne).
 */
export function countsForHardQuests(start: { campaign?: string; challenge?: string }): boolean {
    return !start.challenge && (!start.campaign || (foeOf(start.campaign)?.level ?? 0) >= 2);
}

/**
 * Rejoue une partie arbitrée par le serveur et compte ce qu'elle rapporte au joueur `me`.
 *
 * @param start    État au début de la partie (mains choisies).
 * @param moves    Coups dans l'ordre.
 * @param me
 * @param options  Contre un joueur (`online`), et si elle compte pour les quêtes « hardcore ».
 */
export function replayGame(
    start: GameState,
    moves: RecordedMove[],
    me: 0 | 1,
    options: { online: boolean; hardOk: boolean },
): GameTally {
    const g = cloneState(start);
    const counts = noCounts();

    for (const { seat, action } of moves) {
        if (action.type === 'concede') {
            g.winner = (1 - seat) as 0 | 1;
            g.endReason = 'abandon';
            break;
        }

        const before = beforeMove(g, me, action);
        applyAction(g, action);
        addCounts(counts, afterMove(g, me, before));
    }

    return { moves: counts, end: endTally(g, me, options.online), hardOk: options.hardOk };
}

/** Ajoute les compteurs `more` à `total`. */
export function addCounts(total: MoveCounts, more: MoveCounts): MoveCounts {
    for (const key of Object.keys(total) as (keyof MoveCounts)[]) {
        total[key] += more[key];
    }

    return total;
}
