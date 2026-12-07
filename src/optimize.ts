// Recherche de decks forts par escalade (hill-climbing) en co-évolution, puis bilan d'équilibrage.
// Usage : node src/optimize.ts [restarts=6] [iterations=80] [graine=1]
//   SEEDS=8 node src/optimize.ts       → 8 graines (graine, graine+1…) en parallèle, moyenne ± erreur type.
//   WORKERS=4 node src/optimize.ts     → nombre max de workers (moitié des cœurs par défaut).
//   FIT_GAMES=8 node src/optimize.ts   → parties par adversaire pendant l'escalade (4 par défaut).
// Une seule graine est très bruitée (±5 points) : pour trancher un équilibrage, utiliser SEEDS ≥ 8.
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { lookaheadAgent } from './agents.ts';
import { CONFIG } from './config.ts';
import { mulberry32, shuffle, type Rng } from './engine.ts';
import { CARD_BY_ID, CARDS_OF } from './cards/index.ts';
import { isValidDeck, matchRate, randomDeck, type Deck } from './sim.ts';
import type { Faction } from './types.ts';

const RESTARTS = Number(process.argv[2] ?? 6);
const ITERS = Number(process.argv[3] ?? 80);
const SEED = Number(process.argv[4] ?? 1);
const SEEDS = Number(process.env.SEEDS ?? 1);
const FIT_GAMES = Number(process.env.FIT_GAMES ?? 4);
// Plafonné à la moitié des cœurs pour ne pas saturer la machine ; WORKERS=n pour forcer.
const WORKERS = Number(process.env.WORKERS ?? Math.max(1, Math.floor(availableParallelism() / 2)));
const FACTIONS: Faction[] = ['humains', 'orcs'];

interface RunResult {
    seed: number;
    humRate: number; // Humains optimisés contre Orcs optimisés
    champions: Deck[];
}

function fitness(d: Deck, gauntlet: Deck[], games: number, rng: Rng): number {
    let s = 0;
    for (const opp of gauntlet) s += matchRate(d, opp, lookaheadAgent, games, rng);
    return s / gauntlet.length;
}

function mutate(d: Deck, r: Rng): Deck | null {
    for (let tries = 0; tries < 30; tries++) {
        const cards = d.cards.slice();
        const swaps = r() < 0.3 ? 2 : 1;
        for (let k = 0; k < swaps; k++) {
            const out = Math.floor(r() * cards.length);
            const candidates = CARDS_OF[d.faction].filter((c) => !cards.includes(c.id));
            cards[out] = candidates[Math.floor(r() * candidates.length)].id;
        }
        const nd = { faction: d.faction, cards };
        if (isValidDeck(nd)) return nd;
    }
    return null;
}

function climb(faction: Faction, gauntlet: Deck[], rng: Rng): Deck {
    let cur = randomDeck(faction, rng);
    let curFit = fitness(cur, gauntlet, FIT_GAMES, rng);
    for (let i = 0; i < ITERS; i++) {
        const cand = mutate(cur, rng);
        if (!cand) continue;
        const f = fitness(cand, gauntlet, FIT_GAMES, rng);
        if (f >= curFit) {
            cur = cand;
            curFit = f;
        }
    }
    return cur;
}

/** Une passe complète pour une graine : 2 tours de co-évolution, puis Humains optimisés contre Orcs optimisés. */
function run(seed: number, rng: Rng, verbose: boolean, t0: number): RunResult {
    // Tour 1 : contre des decks aléatoires. Tour 2 : contre les champions du tour 1 + aléatoires.
    let meta: Deck[] = FACTIONS.flatMap((f) => Array.from({ length: 10 }, () => randomDeck(f, rng)));
    let champions: Deck[] = [];
    for (let round = 1; round <= 2; round++) {
        champions = [];
        for (const f of FACTIONS)
            for (let r = 0; r < RESTARTS; r++) champions.push(climb(f, shuffle(meta, rng).slice(0, 10), rng));
        if (verbose) console.log(`tour ${round} terminé (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
        meta = [...champions, ...FACTIONS.flatMap((f) => Array.from({ length: 4 }, () => randomDeck(f, rng)))];
    }
    const hum = champions.filter((d) => d.faction === 'humains');
    const orc = champions.filter((d) => d.faction === 'orcs');
    let hs = 0,
        n = 0;
    for (const h of hum)
        for (const o of orc) {
            hs += matchRate(h, o, lookaheadAgent, 200, rng);
            n++;
        }
    return { seed, humRate: hs / n, champions };
}

const pct = (x: number) => (100 * x).toFixed(1) + '%';

/** Présence de chaque carte dans les champions (toutes graines confondues). */
function presence(champions: Deck[], label: string) {
    for (const f of FACTIONS) {
        const ds = champions.filter((d) => d.faction === f);
        const freq: Record<string, number> = {};
        for (const d of ds) for (const id of d.cards) freq[id] = (freq[id] ?? 0) + 1;
        const rows = CARDS_OF[f].map((c) => ({ c, share: (freq[c.id] ?? 0) / ds.length }));
        rows.sort((a, b) => b.share - a.share);
        console.log(`\n${f.toUpperCase()} — présence dans les ${ds.length} decks optimisés${label}`);
        console.log(
            '  Cartes quasi incontournables (≥ 80 %) :',
            rows
                .filter((r) => r.share >= 0.8)
                .map((r) => `${r.c.name} (${pct(r.share)})`)
                .join(', ') || '—',
        );
        if (ds.length > RESTARTS) {
            console.log(
                '  Cartes rares (< 10 %) :',
                rows
                    .filter((r) => r.share < 0.1)
                    .map((r) => `${r.c.name} (${pct(r.share)})`)
                    .join(', ') || '—',
            );
        } else {
            console.log(
                '  Cartes jamais jouées (0 %) :',
                rows
                    .filter((r) => r.share === 0)
                    .map((r) => `${r.c.name} (coût ${r.c.cost})`)
                    .join(', ') || '—',
            );
        }
        const avgCost =
            ds.reduce((t, d) => t + d.cards.reduce((u, id) => u + CARD_BY_ID[id].cost, 0) / d.cards.length, 0) /
            ds.length;
        const spells =
            ds.reduce((t, d) => t + d.cards.filter((id) => CARD_BY_ID[id].kind === 'spell').length, 0) / ds.length;
        console.log(`  Coût moyen ${avgCost.toFixed(2)}, sorts par deck ${spells.toFixed(1)}`);
    }
}

const settings = `Cœur ${CONFIG.HEART}, Lueur max ${CONFIG.MAX_MANA}, plateau ${CONFIG.BOARD_SIZE}`;

if (!isMainThread) {
    // ----- worker : une graine -----
    const { seed } = workerData as { seed: number };
    parentPort!.postMessage(run(seed, mulberry32(seed), false, Date.now()));
} else if (SEEDS <= 1) {
    // ----- une seule graine : sortie historique -----
    const t0 = Date.now();
    const rng = mulberry32(SEED);
    const { humRate, champions } = run(SEED, rng, true, t0);
    console.log(`\nBilan sur ${champions.length} decks optimisés (${settings}) :`);
    console.log(`  Humains optimisés contre Orcs optimisés : ${pct(humRate)} de victoires pour les Humains`);
    presence(champions, '');

    // Meilleur deck de chaque faction contre tous les champions adverses
    console.log('\nMeilleurs decks :');
    for (const f of FACTIONS) {
        const foes = champions.filter((d) => d.faction !== f);
        let best: Deck | null = null,
            bestS = -1;
        for (const d of champions.filter((x) => x.faction === f)) {
            const s = foes.reduce((t, o) => t + matchRate(d, o, lookaheadAgent, 100, rng), 0) / foes.length;
            if (s > bestS) {
                bestS = s;
                best = d;
            }
        }
        const names = best!.cards
            .map((id) => CARD_BY_ID[id])
            .sort((a, b) => a.cost - b.cost)
            .map((c) => `${c.name} (${c.cost})`);
        console.log(`  ${f} — ${pct(bestS)} contre l'autre faction : ${names.join(', ')}`);
    }
    console.log(`\nTerminé en ${((Date.now() - t0) / 1000).toFixed(0)} s`);
} else {
    // ----- plusieurs graines en parallèle -----
    const t0 = Date.now();
    const seeds = Array.from({ length: SEEDS }, (_, i) => SEED + i);
    const pool = Math.max(1, Math.min(SEEDS, WORKERS));
    console.log(
        `${SEEDS} graines (${seeds[0]}…${seeds[seeds.length - 1]}), ${pool} en parallèle — ${RESTARTS} redémarrages × ${ITERS} itérations, ${FIT_GAMES} parties/adversaire`,
    );
    const results: RunResult[] = [];
    const queue = seeds.slice();
    const runOne = (seed: number) =>
        new Promise<RunResult>((resolve, reject) => {
            const w = new Worker(new URL(import.meta.url), { workerData: { seed }, argv: process.argv.slice(2) });
            w.once('message', resolve);
            w.once('error', reject);
        });
    await Promise.all(
        Array.from({ length: pool }, async () => {
            for (let s = queue.shift(); s !== undefined; s = queue.shift()) {
                const r = await runOne(s);
                results.push(r);
                console.log(
                    `  graine ${String(r.seed).padStart(3)} : Humains ${pct(r.humRate)}  (${((Date.now() - t0) / 1000).toFixed(0)} s)`,
                );
            }
        }),
    );
    results.sort((a, b) => a.seed - b.seed);
    const xs = results.map((r) => r.humRate);
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
    const sd = Math.sqrt(xs.reduce((a, x) => a + (x - mean) ** 2, 0) / (xs.length - 1));
    const se = sd / Math.sqrt(xs.length);
    console.log(`\nBilan sur ${SEEDS} graines × ${2 * RESTARTS} decks optimisés (${settings}) :`);
    console.log(
        `  Humains optimisés contre Orcs optimisés : ${pct(mean)} ± ${(100 * se).toFixed(1)} (erreur type ; écart-type entre graines ${(100 * sd).toFixed(1)})`,
    );
    console.log(`  Intervalle à 95 % : ${pct(mean - 2 * se)} – ${pct(mean + 2 * se)}`);
    presence(
        results.flatMap((r) => r.champions),
        `, ${SEEDS} graines`,
    );
    console.log(`\nTerminé en ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
