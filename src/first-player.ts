// Taux de victoire du 1er joueur selon l'IA (decks et factions aléatoires). Usage : node src/first-player.ts [n] [agent]
import { greedyAgent, lookaheadAgent, tacticianAgent, strategistAgent } from './agents.ts';
import { mulberry32 } from './engine.ts';
import { randomDeck, runGame } from './sim.ts';
import { HEROES_OF } from './heroes.ts';
import { FACTION_IDS } from './factions.ts';
const N = Number(process.argv[2] ?? 2000);
const AG: Record<string, any> = {
    greedy: greedyAgent,
    lookahead: lookaheadAgent,
    tactician: tacticianAgent,
    strategist: strategistAgent,
};
const ag = AG[process.argv[3] ?? 'lookahead'];
const rng = mulberry32(11);
let w = 0,
    d = 0,
    t = 0;
for (let i = 0; i < N; i++) {
    const fa = FACTION_IDS[Math.floor(rng() * FACTION_IDS.length)],
        fb = FACTION_IDS[Math.floor(rng() * FACTION_IDS.length)];
    const a = randomDeck(fa, rng),
        b = randomDeck(fb, rng);
    a.hero = HEROES_OF(fa)[Math.floor(rng() * 3)].id;
    b.hero = HEROES_OF(fb)[Math.floor(rng() * 3)].id;
    const r = runGame(a, b, ag, ag, rng);
    t += r.turns;
    if (r.winner === 0) w++;
    else if (r.winner === 'draw') d++;
}
console.log(
    `${process.argv[3] ?? 'lookahead'} SECOND_FIRST=${process.env.SECOND_FIRST ?? 1} SECOND_MANA=${process.env.SECOND_MANA ?? 0}: 1er joueur ${((100 * (w + d / 2)) / N).toFixed(1)} % (${N} parties, ${(t / N / 2).toFixed(1)} tours/joueur)`,
);
