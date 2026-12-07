// Fabrique les decks des 18 héros de la campagne (src/campaign-decks.ts) par escalade (hill-climbing) au simulateur :
// chaque deck est taillé pour le pouvoir de SON héros, contre une série d'adversaires de toutes les factions.
//   héros 1 (niveau 1) : classiques seulement, peu optimisé  → un adversaire « normal »
//   héros 2 (niveau 2) : classiques + rares, bien optimisé
//   héros 3 (niveau 3) : toutes les cartes (légendaires comprises), très optimisé  → le deck « vénère »
// Usage : node src/campaign-build.ts   (WORKERS=n pour le parallélisme ; quelques minutes)
//         MISSING=1 node src/campaign-build.ts   : ne construit que les héros absents de campaign-decks.ts (les decks
//                                                  existants sont recopiés tels quels : campagne 2, nouveaux peuples)
//         node src/campaign-build.ts boss        : deck du boss 1 (src/campaign-boss.ts)
//         node src/campaign-build.ts boss2 [n]   : deck du boss 2, le Reflet (src/campaign-boss2.ts), contre les 12 héros de la campagne 2
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { lookaheadAgent } from './agents.ts';
import { CONFIG } from './config.ts';
import { mulberry32, shuffle, type Rng } from './engine.ts';
import { CARD_BY_ID, CARDS_OF } from './cards/index.ts';
import { maxCopies, rarityOf } from './cards/rarity.ts';
import { matchRate, randomDeck, type Deck } from './sim.ts';
import { FACTION_IDS } from './factions.ts';
import { HEROES, HEROES_OF } from './heroes.ts';
import type { Faction } from './types.ts';
/** Les quatre peuples de la campagne 2. */
const FACTIONS2: Faction[] = ['fees', 'sauriens', 'pirates', 'dragons'];

const ITERS = [120, 260, 520];
const FIT_GAMES = 4;

/** Cartes permises au niveau `lvl` (0, 1, 2), avec leur nombre maximum d'exemplaires. */
function poolOf(f: Faction, lvl: number): Record<string, number> {
    const out: Record<string, number> = {};
    for (const c of CARDS_OF[f]) {
        if (!c.collectible) continue;
        const r = rarityOf(c.id);
        if (lvl === 0 && r !== 'commune') continue;
        if (lvl === 1 && r === 'legendaire') continue;
        out[c.id] = Math.min(maxCopies(c.id), 3);
    }
    return out;
}

function mutate(d: Deck, pool: Record<string, number>, r: Rng): Deck {
    const cards = d.cards.slice();
    const swaps = r() < 0.3 ? 2 : 1;
    for (let k = 0; k < swaps; k++) {
        const n: Record<string, number> = {};
        for (const id of cards) n[id] = (n[id] ?? 0) + 1;
        const cands = Object.keys(pool).filter((id) => (n[id] ?? 0) < pool[id]);
        if (!cands.length) break;
        cards[Math.floor(r() * cards.length)] = cands[Math.floor(r() * cands.length)];
    }
    return { ...d, cards };
}

function fitness(d: Deck, gauntlet: Deck[], rng: Rng) {
    let s = 0;
    for (const o of gauntlet) s += matchRate(d, o, lookaheadAgent, FIT_GAMES, rng);
    return s / gauntlet.length;
}

function build(hero: string, lvl: number, seed: number): { cards: string[]; fit: number } {
    const rng = mulberry32(seed);
    const f = HEROES.find((h) => h.id === hero)!.faction;
    const pool = poolOf(f, lvl);
    // adversaires : 3 decks au hasard de chaque faction, avec un héros au hasard
    const gauntlet: Deck[] = FACTION_IDS.flatMap((x) =>
        Array.from({ length: 3 }, () => {
            const hs = HEROES_OF(x);
            return { ...randomDeck(x, rng), hero: hs[Math.floor(rng() * hs.length)].id };
        }),
    );
    let cur: Deck = { ...randomDeck(f, rng, pool), hero };
    let cf = fitness(cur, gauntlet, rng);
    for (let i = 0; i < ITERS[lvl]; i++) {
        const cand = mutate(cur, pool, rng);
        const cfit = fitness(cand, shuffle(gauntlet, rng), rng);
        if (cfit >= cf) {
            cur = cand;
            cf = cfit;
        }
    }
    return {
        cards: cur.cards.slice().sort((a, b) => CARD_BY_ID[a].cost - CARD_BY_ID[b].cost || a.localeCompare(b)),
        fit: cf,
    };
}

/** Boss final : cartes de toutes les factions, contre les 18 decks de la campagne (la 1re carte reste démoniaque :
 *  le moteur déduit la faction du deck de sa 1re carte, et le boss est rangé chez les démons). */
async function buildBoss(seed: number, iters: number) {
    const { CAMPAIGN_DECKS } = await import('./campaign-decks.ts');
    const rng = mulberry32(seed);
    const pool: Record<string, number> = {};
    for (const f of FACTION_IDS)
        for (const c of CARDS_OF[f]) if (c.collectible) pool[c.id] = Math.min(maxCopies(c.id), 2);
    const gauntlet: Deck[] = HEROES.map((h) => ({ faction: h.faction, cards: CAMPAIGN_DECKS[h.id], hero: h.id }));
    const all = Object.keys(pool);
    let cur: Deck = { faction: 'demons', cards: shuffle(all, rng).slice(0, CONFIG.DECK_SIZE), hero: 'x_eclipse' };
    const fix = (d: Deck) => {
        const i = d.cards.findIndex((id) => CARD_BY_ID[id].faction === 'demons');
        if (i < 0)
            d.cards[0] = 'de_diablotin' in CARD_BY_ID ? 'de_diablotin' : CARDS_OF.demons.find((c) => c.collectible)!.id;
        else if (i > 0) [d.cards[0], d.cards[i]] = [d.cards[i], d.cards[0]];
        return d;
    };
    cur = fix(cur);
    let cf = fitness(cur, gauntlet, rng);
    for (let i = 0; i < iters; i++) {
        const cand = fix(mutate(cur, pool, rng));
        const c2 = fitness(cand, shuffle(gauntlet, rng), rng);
        if (c2 >= cf) {
            cur = cand;
            cf = c2;
        }
        if (i % 50 === 0) console.log(`  boss ${i}/${iters} : ${(100 * cf).toFixed(0)} %`);
    }
    const first = cur.cards[0],
        rest = cur.cards.slice(1).sort((a, b) => CARD_BY_ID[a].cost - CARD_BY_ID[b].cost || a.localeCompare(b));
    return { cards: [first, ...rest], fit: cf };
}

/** Boss de la campagne 2 : cartes des quatre peuples lointains seulement, contre les 12 decks de la campagne 2. La 1re
 *  carte est une carte de fées (faction du deck pour le moteur ; le Reflet est rangé chez les fées). */
async function buildBoss2(seed: number, iters: number) {
    const { CAMPAIGN_DECKS } = await import('./campaign-decks.ts');
    const rng = mulberry32(seed);
    const pool: Record<string, number> = {};
    for (const f of FACTIONS2)
        for (const c of CARDS_OF[f]) if (c.collectible) pool[c.id] = Math.min(maxCopies(c.id), 2);
    const gauntlet: Deck[] = HEROES.filter((h) => FACTIONS2.includes(h.faction)).map((h) => ({
        faction: h.faction,
        cards: CAMPAIGN_DECKS[h.id],
        hero: h.id,
    }));
    const all = Object.keys(pool);
    let cur: Deck = { faction: 'fees', cards: shuffle(all, rng).slice(0, CONFIG.DECK_SIZE), hero: 'x_reflet' };
    const fix = (d: Deck) => {
        const i = d.cards.findIndex((id) => CARD_BY_ID[id].faction === 'fees');
        if (i < 0) d.cards[0] = CARDS_OF.fees.find((c) => c.collectible)!.id;
        else if (i > 0) [d.cards[0], d.cards[i]] = [d.cards[i], d.cards[0]];
        return d;
    };
    cur = fix(cur);
    let cf = fitness(cur, gauntlet, rng);
    for (let i = 0; i < iters; i++) {
        const cand = fix(mutate(cur, pool, rng));
        const c2 = fitness(cand, shuffle(gauntlet, rng), rng);
        if (c2 >= cf) {
            cur = cand;
            cf = c2;
        }
        if (i % 50 === 0) console.log(`  boss2 ${i}/${iters} : ${(100 * cf).toFixed(0)} %`);
    }
    const first = cur.cards[0],
        rest = cur.cards.slice(1).sort((a, b) => CARD_BY_ID[a].cost - CARD_BY_ID[b].cost || a.localeCompare(b));
    return { cards: [first, ...rest], fit: cf };
}

if (process.argv[2] === 'boss2') {
    const t0 = Date.now();
    const r = await buildBoss2(4343, Number(process.argv[3] ?? 600));
    writeFileSync(
        new URL('./campaign-boss2.ts', import.meta.url),
        `// Deck du boss final de la campagne 2 (le Reflet de l'Éclipse), fabriqué par « node src/campaign-build.ts boss2 » : cartes des
// quatre peuples lointains (Fées, Sauriens, Pirates, Dragons), optimisé contre les 12 decks de la campagne 2. La 1re carte
// est une carte de fées (faction du deck pour le moteur).
export const BOSS_DECK2: string[] = ${JSON.stringify(r.cards)};
`,
    );
    console.log(
        `boss2 : ${(100 * r.fit).toFixed(0)} % contre la campagne 2 · src/campaign-boss2.ts écrit en ${((Date.now() - t0) / 1000).toFixed(0)} s`,
    );
} else if (process.argv[2] === 'boss') {
    const t0 = Date.now();
    const r = await buildBoss(4242, Number(process.argv[3] ?? 600));
    writeFileSync(
        new URL('./campaign-boss.ts', import.meta.url),
        `// Deck du boss final de la campagne (L'Éclipse), fabriqué par « node src/campaign-build.ts boss » : cartes des six
// peuples, optimisé contre les 18 decks de la campagne. La 1re carte est démoniaque (faction du deck pour le moteur).
export const BOSS_DECK: string[] = ${JSON.stringify(r.cards)};
`,
    );
    console.log(
        `boss : ${(100 * r.fit).toFixed(0)} % contre la campagne · src/campaign-boss.ts écrit en ${((Date.now() - t0) / 1000).toFixed(0)} s`,
    );
} else if (!isMainThread) {
    const { hero, lvl, seed } = workerData as { hero: string; lvl: number; seed: number };
    parentPort!.postMessage(build(hero, lvl, seed));
} else {
    const t0 = Date.now();
    const { CAMPAIGN_DECKS: OLD } = await import('./campaign-decks.ts');
    const only = !!process.env.MISSING; // seulement les héros sans deck : les autres sont recopiés tels quels
    const jobs = FACTION_IDS.flatMap((f) =>
        HEROES_OF(f).map((h, lvl) => ({ hero: h.id, lvl, seed: 1000 + HEROES.indexOf(h) })),
    ).filter((j) => !only || !OLD[j.hero]);
    // les plus longs d'abord
    jobs.sort((a, b) => b.lvl - a.lvl);
    const out: Record<string, { cards: string[]; fit: number }> = {};
    const W = Number(process.env.WORKERS ?? Math.max(1, Math.floor(availableParallelism() / 2)));
    const queue = jobs.slice();
    await Promise.all(
        Array.from({ length: Math.min(W, jobs.length) }, async () => {
            for (let j = queue.shift(); j; j = queue.shift()) {
                const r = await new Promise<{ cards: string[]; fit: number }>((res, rej) => {
                    const w = new Worker(new URL(import.meta.url), { workerData: j });
                    w.once('message', res);
                    w.once('error', rej);
                });
                out[j.hero] = r;
                console.log(
                    `${j.hero.padEnd(14)} niveau ${j.lvl + 1} : ${(100 * r.fit).toFixed(0)} % contre la série  (${((Date.now() - t0) / 1000).toFixed(0)} s)`,
                );
            }
        }),
    );
    const lines = HEROES.map((h) => `  ${h.id}: ${JSON.stringify(out[h.id]?.cards ?? OLD[h.id])},`).join('\n');
    writeFileSync(
        new URL('./campaign-decks.ts', import.meta.url),
        `// Decks des héros de la campagne, fabriqués par src/campaign-build.ts (ne pas modifier à la main : relancer le script).
// Héros 1 de chaque faction : classiques ; héros 2 : + rares ; héros 3 : toutes les cartes, très optimisé.
// ${CONFIG.DECK_SIZE} cartes chacun.
export const CAMPAIGN_DECKS: Record<string, string[]> = {
${lines}
};
`,
    );
    console.log(`src/campaign-decks.ts écrit en ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
