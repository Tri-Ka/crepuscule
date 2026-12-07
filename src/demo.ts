// Une partie commentée : Humains (J1) contre Orcs (J2), decks aléatoires, bots prudents.
import { lookaheadAgent } from './agents.ts';
import { applyAction, describeState, mulberry32, newGame, setLogger } from './engine.ts';
import { randomDeck } from './sim.ts';

const seed = Number(process.argv[2] ?? 1);
const rng = mulberry32(seed);
const a = randomDeck('humains', rng);
const b = randomDeck('orcs', rng);
const g = newGame(a.cards, b.cards, rng);

setLogger((m) => console.log(m));
let lastTurn = -1;
while (g.winner === null) {
    if (g.turn !== lastTurn) {
        console.log(`\n=== Tour ${g.turn + 1} (J${g.active + 1}) ===`);
        lastTurn = g.turn;
    }
    const act = lookaheadAgent(g, rng);
    applyAction(g, act);
    if (act.type === 'endTurn') console.log(describeState(g));
}
console.log(
    `\nVainqueur : ${g.winner === 'draw' ? 'égalité' : 'J' + (Number(g.winner) + 1)} (${g.endReason}) au tour ${g.turn + 1}`,
);
