// Compare deux bots (decks aléatoires, sièges alternés). Usage : node src/agentcmp.ts [parties=1000]
import { greedyAgent, lookaheadAgent, randomAgent } from './agents.ts';
import { mulberry32 } from './engine.ts';
import { randomDeck, runGame } from './sim.ts';
import type { Agent } from './agents.ts';

const N = Number(process.argv[2] ?? 1000);
const rng = mulberry32(7);
function duel(name: string, A: Agent, B: Agent) {
    let a = 0;
    for (let i = 0; i < N; i++) {
        const f = i % 2 === 0 ? 'humains' : 'orcs';
        const g = f === 'humains' ? 'orcs' : 'humains';
        const d1 = randomDeck(f, rng),
            d2 = randomDeck(g, rng);
        const aFirst = (i >> 1) % 2 === 0;
        const r = aFirst ? runGame(d1, d2, A, B, rng) : runGame(d2, d1, B, A, rng);
        if (r.winner === 'draw') a += 0.5;
        else if ((r.winner === 0) === aFirst) a++;
    }
    console.log(`${name}: ${((100 * a) / N).toFixed(1)}% pour le premier bot`);
}
duel('glouton vs aléatoire   ', greedyAgent, randomAgent);
duel('prudent vs glouton     ', lookaheadAgent, greedyAgent);
