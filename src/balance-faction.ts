// Équilibrage d'une faction : taux de victoire contre chacune des autres (decks aléatoires légaux, IA « tacticien »
// des deux côtés, chacun commence une partie sur deux), puis les cartes qui font le plus gagner ou perdre.
// Usage : npx tsx src/balance-faction.ts <faction> [parties par adversaire=200] [graine=1]
import { tacticianAgent } from './agents.ts';
import { mulberry32 } from './engine.ts';
import { randomDeck, runGame } from './sim.ts';
import { CARDS_OF } from './cards/index.ts';
import { FACTION_IDS } from './factions.ts';
import type { Faction } from './types.ts';

const me = process.argv[2] as Faction;
if (!FACTION_IDS.includes(me)) {
    console.error('faction inconnue :', me, FACTION_IDS.join(', '));
    process.exit(1);
}
const N = Number(process.argv[3] ?? 200),
    rng = mulberry32(Number(process.argv[4] ?? 1));
const foes = FACTION_IDS.filter((f) => f !== me && CARDS_OF[f].length >= 30);
const inc: Record<string, { g: number; w: number }> = {};
let all = 0,
    allW = 0,
    turns = 0;
const row: string[] = [];
for (const f of foes) {
    let w = 0;
    for (let i = 0; i < N; i++) {
        const a = randomDeck(me, rng),
            b = randomDeck(f, rng),
            first = i % 2 === 0;
        const r = first
            ? runGame(a, b, tacticianAgent, tacticianAgent, rng)
            : runGame(b, a, tacticianAgent, tacticianAgent, rng);
        const pts = r.winner === 'draw' ? 0.5 : (r.winner === 0) === first ? 1 : 0;
        w += pts;
        turns += r.turns;
        for (const id of new Set(a.cards)) {
            const s = (inc[id] ??= { g: 0, w: 0 });
            s.g++;
            s.w += pts;
        }
    }
    all += N;
    allW += w;
    row.push(`${f} ${((100 * w) / N).toFixed(0)}%`);
}
console.log(
    `${me} : ${((100 * allW) / all).toFixed(1)} % de victoires sur ${all} parties (${(turns / all).toFixed(1)} tours en moyenne)`,
);
console.log('  ' + row.join(' · '));
const base = allW / all;
const stats = Object.entries(inc)
    .filter(([, s]) => s.g >= 20)
    .map(([id, s]) => [id, s.w / s.g - base, s.g] as const)
    .sort((x, y) => y[1] - x[1]);
const fmt = (x: readonly [string, number, number]) => `${x[0]} ${x[1] >= 0 ? '+' : ''}${(100 * x[1]).toFixed(0)}`;
console.log('  trop fortes ? ' + stats.slice(0, 8).map(fmt).join(', '));
console.log('  trop faibles ? ' + stats.slice(-8).reverse().map(fmt).join(', '));
