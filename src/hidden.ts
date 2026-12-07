// Cartes cachées des parties arbitrées par le serveur (en ligne et contre l'ordinateur).
//
// Chaque joueur reçoit une vue de la partie où ce qu'il ne doit pas voir est remplacé par HIDDEN_CARD : la main et la
// pioche de l'adversaire, l'ordre de sa propre pioche (il en connaît le contenu, pas l'ordre). Le jeu continue de
// rejouer chaque coup avec le moteur (pour les animations) : avant un coup, le serveur dévoile seulement ce que ce coup
// rend utile (la carte jouée par l'adversaire, les cartes que le joueur pioche) ; après, le jeu se recale sur la vue
// envoyée par le serveur, qui fait foi.

import { cloneState, HIDDEN_CARD } from './engine.ts';
import type { Action, GameState } from './types.ts';

/** Ce qu'un coup dévoile à un joueur, juste avant d'être rejoué chez lui (positions d'avant le coup). */
export interface Reveal {
    /** Sa propre pioche : position → carte (les cartes qu'il va piocher ou sortir de sa pioche). */
    deck?: Record<number, string>;
    /** Main de l'adversaire : position → carte (la carte qu'il joue ou défausse). */
    hand?: Record<number, string>;
}

/** Mains et pioches des deux joueurs, relevées avant un coup. */
export interface HiddenZones {
    decks: [string[], string[]];
    hands: [string[], string[]];
}

/** Relève les mains et les pioches (copie). */
export function hiddenZones(g: GameState): HiddenZones {
    return {
        decks: [g.players[0].deck.slice(), g.players[1].deck.slice()],
        hands: [g.players[0].hand.slice(), g.players[1].hand.slice()],
    };
}

/**
 * Vue de la partie pour le joueur `viewer` : main et pioche adverses cachées, sa pioche triée (contenu sans l'ordre).
 *
 * @param g
 * @param viewer  Place du joueur.
 */
export function redactFor(g: GameState, viewer: 0 | 1): GameState {
    const view = cloneState(g);
    const me = view.players[viewer];
    const foe = view.players[1 - viewer];

    me.deck = me.deck.slice().sort();
    foe.deck = foe.deck.map(() => HIDDEN_CARD);
    foe.hand = foe.hand.map(() => HIDDEN_CARD);
    // marques des cartes en main qui comptent les morts : elles diraient quelles cartes l'adversaire a en main
    delete foe.deadMarks;

    return view;
}

/**
 * Positions de `before` qui ont disparu dans `after` (`after` doit être `before` moins quelques cartes, dans l'ordre).
 *
 * @returns Les positions retirées, ou null si `after` n'est pas une sous-suite de `before` (pioche mélangée…).
 */
function removedPositions(before: string[], after: string[]): number[] | null {
    const removed: number[] = [];
    let j = 0;

    for (let i = 0; i < before.length; i++) {
        if (j < after.length && before[i] === after[j]) {
            j++;
        } else {
            removed.push(i);
        }
    }

    return j === after.length ? removed : null;
}

/**
 * Ce que le coup dévoile à chacun des deux joueurs.
 *
 * @param before  Mains et pioches avant le coup.
 * @param g       Partie après le coup.
 * @param actor   Joueur qui a joué le coup.
 * @param action
 * @returns Dévoilements pour la place 0 et la place 1.
 */
export function revealsOf(before: HiddenZones, g: GameState, actor: 0 | 1, action: Action): [Reveal, Reveal] {
    const reveals: [Reveal, Reveal] = [{}, {}];

    for (const viewer of [0, 1] as const) {
        const taken = removedPositions(before.decks[viewer], g.players[viewer].deck) ?? [];
        if (taken.length) {
            reveals[viewer].deck = Object.fromEntries(taken.map((i) => [i, before.decks[viewer][i]]));
        }

        // la carte que l'adversaire joue ou défausse devient publique
        if (viewer !== actor && (action.type === 'play' || action.type === 'discard')) {
            const id = before.hands[actor][action.handIdx];
            if (id !== undefined) {
                reveals[viewer].hand = { [action.handIdx]: id };
            }
        }
    }

    return reveals;
}

/**
 * Pose dans la vue du joueur les cartes que le coup suivant dévoile, juste avant de le rejouer.
 *
 * @param g       Vue du joueur (modifiée sur place).
 * @param viewer
 * @param reveal
 */
export function applyReveal(g: GameState, viewer: 0 | 1, reveal: Reveal | undefined): void {
    if (!reveal) {
        return;
    }

    // sa pioche : la carte voulue est échangée avec une copie d'elle-même ailleurs (le contenu reste juste)
    const deck = g.players[viewer].deck;
    const placed = new Set<number>();
    for (const [at, id] of Object.entries(reveal.deck ?? {})) {
        const i = Number(at);
        const from = deck.findIndex((other, k) => other === id && !placed.has(k));
        if (from >= 0 && i < deck.length) {
            [deck[i], deck[from]] = [deck[from], deck[i]];
        }
        placed.add(i);
    }

    const hand = g.players[1 - viewer].hand;
    for (const [at, id] of Object.entries(reveal.hand ?? {})) {
        if (Number(at) < hand.length) {
            hand[Number(at)] = id;
        }
    }
}
