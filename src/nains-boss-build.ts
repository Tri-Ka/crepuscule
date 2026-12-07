// Recherche d'un deck démon dédié visant 75 % contre les decks nains moyens.
import { writeFileSync } from 'node:fs';
import { lookaheadAgent } from './agents.ts';
import { CONFIG } from './config.ts';
import { applyAction, autoMulligan, mulberry32, newGame } from './engine.ts';
import { randomDeck } from './sim.ts';
const rng = mulberry32(897342),
    heroes = ['na_durgan', 'na_brunhilde', 'na_helga'];
function rate(deck: string[], games: number, seed: number) {
    const r = mulberry32(seed);
    let wins = 0;
    for (let i = 0; i < games; i++) {
        const side = (i % 2) as 0 | 1,
            hero = heroes[i % 3],
            opponent = randomDeck('nains', r).cards;
        const g =
            side === 0
                ? newGame(deck, opponent, r, ['de_tharok', hero])
                : newGame(opponent, deck, r, [hero, 'de_tharok']);
        g.players[side].heart = g.players[side].maxHeart = 18;
        g.players[side].manaCap = CONFIG.MAX_MANA + 1;
        autoMulligan(g, 0, r);
        autoMulligan(g, 1, r);
        let guard = 0;
        while (g.winner === null && guard++ < 3000) applyAction(g, lookaheadAgent(g, r));
        if (g.winner === side) wins++;
    }
    return wins / games;
}
let best: string[] = [];
let delta = 1;
for (let i = 0; i < 32; i++) {
    const deck = randomDeck('demons', rng).cards;
    const score = rate(deck, 80, 9814 + i);
    const d = Math.abs(score - 0.75);
    if (d < delta) {
        best = deck;
        delta = d;
        console.log(i, score);
        writeFileSync('/tmp/nains-boss-deck.json', JSON.stringify(best));
    }
}
