// Équilibrage à 4 factions : parties bot contre bot entre deux factions tirées au hasard (miroirs exclus),
// decks et héros aléatoires. Affiche le taux de victoire de chaque faction, du 1er joueur, de chaque héros,
// puis l'écart de chaque carte au taux moyen de sa faction (trop fortes en haut, trop faibles en bas).
// Usage : node src/cardstats.ts [parties=10000] [graine=1] [faction à détailler, sinon toutes]
import { lookaheadAgent } from './agents.ts';
import { mulberry32 } from './engine.ts';
import { randomDeck, runGame } from './sim.ts';
import { ALL_CARDS } from './cards/index.ts';
import { HEROES, HEROES_OF } from './heroes.ts';
import { FACTION, FACTION_IDS } from './factions.ts';
import type { Faction } from './types.ts';

const N = Number(process.argv[2] ?? 10000);
const rng = mulberry32(Number(process.argv[3] ?? 1));
const ONLY = process.argv[4] as Faction | undefined;
type Stat = { games: number; pts: number };
const add = (m: Record<string, Stat>, k: string, pts: number) => {
    (m[k] ??= { games: 0, pts: 0 }).games++;
    m[k].pts += pts;
};
const inc: Record<string, Stat> = {},
    fac: Record<string, Stat> = {},
    heroStat: Record<string, Stat> = {},
    pair: Record<string, Stat> = {};
let first = 0,
    decided = 0,
    turns = 0;
for (let i = 0; i < N; i++) {
    const fa = FACTION_IDS[Math.floor(rng() * FACTION_IDS.length)];
    let fb = FACTION_IDS[Math.floor(rng() * (FACTION_IDS.length - 1))];
    if (fb === fa) fb = FACTION_IDS[FACTION_IDS.length - 1];
    const a = randomDeck(fa, rng),
        b = randomDeck(fb, rng);
    const ha = HEROES_OF(fa),
        hb = HEROES_OF(fb);
    a.hero = ha[Math.floor(rng() * ha.length)].id;
    b.hero = hb[Math.floor(rng() * hb.length)].id;
    const r = runGame(a, b, lookaheadAgent, lookaheadAgent, rng);
    turns += r.turns;
    const pa = r.winner === 'draw' ? 0.5 : r.winner === 0 ? 1 : 0;
    if (r.winner !== 'draw') {
        decided++;
        if (r.winner === 0) first++;
    }
    add(fac, fa, pa);
    add(fac, fb, 1 - pa);
    add(heroStat, a.hero, pa);
    add(heroStat, b.hero, 1 - pa);
    add(pair, `${fa}>${fb}`, pa);
    add(pair, `${fb}>${fa}`, 1 - pa);
    for (const id of new Set(a.cards)) add(inc, id, pa);
    for (const id of new Set(b.cards)) add(inc, id, 1 - pa);
}
const pct = (x: number) => (100 * x).toFixed(1) + '%';
const wr = (s?: Stat) => (s && s.games ? s.pts / s.games : NaN);
console.log(
    `${N} parties · ${FACTION_IDS.map((f) => `${FACTION[f].name} ${pct(wr(fac[f]))}`).join(' · ')} · 1er joueur ${pct(first / decided)} · ${(turns / N / 2).toFixed(1)} tours/joueur`,
);
console.log('Héros : ' + HEROES.map((x) => `${x.name} ${pct(wr(heroStat[x.id]))}`).join(' · '));
console.log(
    'Duels : ' +
        FACTION_IDS.flatMap((a, i) =>
            FACTION_IDS.slice(i + 1).map((b) => `${FACTION[a].name}–${FACTION[b].name} ${pct(wr(pair[`${a}>${b}`]))}`),
        ).join(' · '),
);
const rows = ALL_CARDS.filter((c) => c.collectible && inc[c.id] && (!ONLY || c.faction === ONLY)).map((c) => ({
    c,
    w: wr(inc[c.id]),
}));
const mean = (f: string) => {
    const r = rows.filter((x) => x.c.faction === f);
    return r.reduce((t, x) => t + x.w, 0) / (r.length || 1);
};
const m = Object.fromEntries(FACTION_IDS.map((f) => [f, mean(f)]));
rows.map((x) => ({ ...x, d: 100 * (x.w - m[x.c.faction]) }))
    .sort((a, b) => b.d - a.d)
    .forEach(({ c, d }) =>
        console.log(
            `${(d >= 0 ? '+' : '') + d.toFixed(1)}`.padStart(6) +
                `  ${FACTION[c.faction].prefix.toUpperCase().padEnd(2)} c${c.cost} ${c.name}`,
        ),
    );
