// Statistiques sur decks aléatoires légaux, joueurs gloutons.
// Usage : node src/simulate.ts [parties=2000] [graine=1]
import { lookaheadAgent } from './agents.ts';
import { CONFIG } from './config.ts';
import { mulberry32 } from './engine.ts';
import { randomDeck, runGame } from './sim.ts';
import { ALL_CARDS as ALL } from './cards/index.ts';
const ALL_CARDS = ALL.filter((c) => c.collectible);

const N = Number(process.argv[2] ?? 2000);
const rng = mulberry32(Number(process.argv[3] ?? 1));
const t0 = Date.now();

let humWins = 0,
    orcWins = 0,
    draws = 0,
    firstWins = 0,
    turnsSum = 0;
const reasons: Record<string, number> = {};
const inc: Record<string, { games: number; pts: number }> = {};
for (const c of ALL_CARDS) inc[c.id] = { games: 0, pts: 0 };

for (let i = 0; i < N; i++) {
    const humFirst = i % 2 === 0;
    const h = randomDeck('humains', rng);
    const o = randomDeck('orcs', rng);
    const r = humFirst
        ? runGame(h, o, lookaheadAgent, lookaheadAgent, rng)
        : runGame(o, h, lookaheadAgent, lookaheadAgent, rng);
    turnsSum += r.turns;
    reasons[r.reason] = (reasons[r.reason] ?? 0) + 1;
    let humPts = 0.5;
    if (r.winner === 'draw') draws++;
    else {
        const humWon = (r.winner === 0) === humFirst;
        humPts = humWon ? 1 : 0;
        if (humWon) humWins++;
        else orcWins++;
        if (r.winner === 0) firstWins++;
    }
    for (const id of h.cards) {
        inc[id].games++;
        inc[id].pts += humPts;
    }
    for (const id of o.cards) {
        inc[id].games++;
        inc[id].pts += 1 - humPts;
    }
}

const pct = (x: number) => (100 * x).toFixed(1) + '%';
console.log(
    `\n${N} parties en ${((Date.now() - t0) / 1000).toFixed(1)} s — réglages : Cœur ${CONFIG.HEART}, Lueur max ${CONFIG.MAX_MANA}, plateau ${CONFIG.BOARD_SIZE}, limite ${CONFIG.MAX_TURNS_EACH} tours/joueur`,
);
console.log(`Humains ${pct(humWins / N)}  Orcs ${pct(orcWins / N)}  nuls ${pct(draws / N)}`);
console.log(`Avantage du 1er joueur : ${pct(firstWins / (N - draws))} des victoires`);
console.log(
    `Durée moyenne : ${(turnsSum / N).toFixed(1)} tours au total (${(turnsSum / N / 2).toFixed(1)} par joueur)`,
);
console.log('Fins de partie :', reasons);

const rows = ALL_CARDS.map((c) => ({ c, wr: inc[c.id].pts / Math.max(1, inc[c.id].games) }));
rows.sort((a, b) => b.wr - a.wr);
const show = (label: string, list: typeof rows) => {
    console.log(`\n${label}`);
    for (const { c, wr } of list)
        console.log(`  ${pct(wr).padStart(6)}  ${c.faction === 'humains' ? 'H' : 'O'} c${c.cost} ${c.name}`);
};
show('Cartes les plus gagnantes (decks aléatoires)', rows.slice(0, Number(process.env.SHOW ?? 8)));
show('Cartes les moins gagnantes', rows.slice(-Number(process.env.SHOW ?? 8)));
