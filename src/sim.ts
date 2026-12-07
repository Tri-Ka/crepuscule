// Outils de simulation : decks aléatoires, parties bot contre bot, statistiques.

import { CONFIG } from './config.ts';
import { CARDS_OF } from './cards/index.ts';
import { applyAction, autoMulligan, newGame, shuffle, type Rng } from './engine.ts';
import type { Agent } from './agents.ts';
import type { Faction } from './types.ts';
import { CARD_BY_ID } from './cards/index.ts';
import { maxCopies } from './cards/rarity.ts';
import { EXCLUSIVE } from './cards/defis.ts';

export interface Deck {
    faction: Faction;
    cards: string[];
    /** Héros (src/heroes.ts) ; à défaut, le premier de la faction. */
    hero?: string;
}

/** Deck valide : DECK_SIZE cartes de la faction, au plus 2 exemplaires (1 pour une légendaire). */
export function isValidDeck(d: Deck): boolean {
    const n: Record<string, number> = {};
    for (const id of d.cards) n[id] = (n[id] ?? 0) + 1;
    return (
        d.cards.length === CONFIG.DECK_SIZE &&
        d.cards.every(
            (id) => CARD_BY_ID[id]?.faction === d.faction && CARD_BY_ID[id].collectible && n[id] <= maxCopies(id),
        )
    );
}

/** Deck au hasard parmi les cartes disponibles (`pool` : exemplaires possédés ; à défaut, toute la faction). */
export function randomDeck(faction: Faction, rng: Rng, pool?: Record<string, number>): Deck {
    const copies: string[] = [];
    for (const c of CARDS_OF[faction])
        if (!EXCLUSIVE.has(c.id))
            for (let k = 0; k < Math.min(maxCopies(c.id), pool ? (pool[c.id] ?? 0) : 2); k++) copies.push(c.id);
    return { faction, cards: shuffle(copies, rng).slice(0, CONFIG.DECK_SIZE) };
}

export interface GameResult {
    winner: 0 | 1 | 'draw';
    turns: number;
    reason: string;
}

export function runGame(a: Deck, b: Deck, agentA: Agent, agentB: Agent, rng: Rng): GameResult {
    const g = newGame(a.cards, b.cards, rng, [a.hero, b.hero]);
    autoMulligan(g, 0, rng);
    autoMulligan(g, 1, rng);
    const agents = [agentA, agentB];
    let guard = 0;
    while (g.winner === null && guard++ < 3000) applyAction(g, agents[g.active](g, rng));
    return { winner: (g.winner ?? 'draw') as 0 | 1 | 'draw', turns: g.turn, reason: g.endReason };
}

/** Taux de victoire de `a` contre `b` (parties jouées dans les deux sens, 1 pour victoire, 0.5 pour nul). */
export function matchRate(a: Deck, b: Deck, agent: Agent, games: number, rng: Rng): number {
    let pts = 0;
    for (let i = 0; i < games; i++) {
        const aFirst = i % 2 === 0;
        const r = aFirst ? runGame(a, b, agent, agent, rng) : runGame(b, a, agent, agent, rng);
        if (r.winner === 'draw') pts += 0.5;
        else if ((r.winner === 0) === aFirst) pts += 1;
    }
    return pts / games;
}
