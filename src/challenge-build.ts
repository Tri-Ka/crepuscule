// Fabrique les decks imposés du mode Défi (src/challenge-decks.ts) et règle la difficulté au simulateur.
// Pour chaque défi (src/challenges.ts) :
//   1. deck du joueur : escalade (hill-climbing) parmi les cartes du thème, contre le deck de campagne de l'adversaire ;
//   2. Cœur de l'adversaire : le plus petit (parmi HEARTS) qui fait passer le taux de victoire de l'IA joueuse sous la
//      cible (normal 65 %, moyen 45 %, dur 30 %) ; en dur, l'adversaire a aussi Lueur max +1.
// Usage : node src/challenge-build.ts   (WORKERS=n ; quelques minutes)
//         ONLY=orcs_2,fees_0 node src/challenge-build.ts : ne refait que ces défis, les autres sont recopiés tels quels.
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { lookaheadAgent } from './agents.ts';
import { CONFIG } from './config.ts';
import { applyAction, autoMulligan, mulberry32, newGame, shuffle, type Rng } from './engine.ts';
import { CARD_BY_ID, CARDS_OF } from './cards/index.ts';
import { maxCopies } from './cards/rarity.ts';
import { EXCLUSIVE } from './cards/defis.ts';
import { HEROES_OF } from './heroes.ts';
import { CAMPAIGN_DECKS } from './campaign-decks.ts';
import { CHALLENGES, MIN_HEART, type ChallengeDef } from './challenges.ts';
import { CHALLENGE_DECKS } from './challenge-decks.ts';

const ITERS = 500,
    FIT_GAMES = 8,
    MEASURE = 200;
const TARGET = [0.65, 0.45, 0.3];
/**
 * Réglages essayés, du plus facile au plus dur : [Cœur adverse, Lueur max en plus].
 * On commence par retirer de la Lueur max à l'adversaire (au Cœur minimum) quand son deck de campagne est trop fort
 * pour le thème imposé ; viennent ensuite les Cœurs croissants, puis (moyen et dur) Lueur max +1.
 */
const STEPS = (d: number) =>
    [
        [MIN_HEART[d], -3],
        [MIN_HEART[d], -2],
        [MIN_HEART[d], -1],
        ...[3, 4, 5, 6, 7, 8, 10, 12, 14, 16, 18, 20, 25].map((h) => [h, 0]),
        ...(d >= 1 ? [10, 12, 15, 18, 20, 25].map((h) => [h, 1]) : []),
    ].filter(([h]) => h >= MIN_HEART[d]);

export function themePool(c: ChallengeDef): Record<string, number> {
    const out: Record<string, number> = {};
    for (const x of CARDS_OF[c.faction]) {
        if (!x.collectible || EXCLUSIVE.has(x.id)) continue;
        const ok = x.kind === 'spell' ? !c.noSpells : x.tags.some((t) => c.tags.includes(t));
        if (ok) out[x.id] = Math.min(maxCopies(x.id), 2);
    }
    return out;
}

/** Taux de victoire du joueur (deck `me`, héros `hero`) contre l'adversaire du défi, Cœur `heart`, Lueur max +`mana`. */
function rate(me: string[], hero: string, c: ChallengeDef, heart: number, mana: number, games: number, rng: Rng) {
    let pts = 0;
    const foe = CAMPAIGN_DECKS[c.foe];
    for (let i = 0; i < games; i++) {
        const meFirst = i % 2 === 0,
            side = meFirst ? 0 : 1;
        const g = newGame(meFirst ? me : foe, meFirst ? foe : me, rng, meFirst ? [hero, c.foe] : [c.foe, hero]);
        const op = g.players[1 - side];
        op.heart = op.maxHeart = heart;
        if (mana) op.manaCap = CONFIG.MAX_MANA + mana;
        autoMulligan(g, 0, rng);
        autoMulligan(g, 1, rng);
        let guard = 0;
        while (g.winner === null && guard++ < 3000) applyAction(g, lookaheadAgent(g, rng));
        if (g.winner === null) pts += 0.5;
        else if (g.winner === side) pts += 1;
    }
    return pts / games;
}

function build(c: ChallengeDef, seed: number) {
    const rng = mulberry32(seed);
    const hero = HEROES_OF(c.faction)[c.diff].id,
        pool = themePool(c);
    const copies = Object.entries(pool).flatMap(([id, n]) => Array.from({ length: n }, () => id));
    if (copies.length < CONFIG.DECK_SIZE) throw new Error(`${c.id} : thème trop étroit (${copies.length} cartes)`);
    let cur = shuffle(copies, rng).slice(0, CONFIG.DECK_SIZE);
    const h0 = 10,
        m0 = 0;
    let cf = rate(cur, hero, c, h0, m0, FIT_GAMES, rng);
    for (let i = 0; i < ITERS; i++) {
        const cand = cur.slice(),
            n: Record<string, number> = {};
        for (const id of cand) n[id] = (n[id] ?? 0) + 1;
        const free = Object.keys(pool).filter((id) => (n[id] ?? 0) < pool[id]);
        if (!free.length) break;
        cand[Math.floor(rng() * cand.length)] = free[Math.floor(rng() * free.length)];
        const f = rate(cand, hero, c, h0, m0, FIT_GAMES, rng);
        if (f >= cf) {
            cur = cand;
            cf = f;
        }
    }
    // difficulté : le plus petit Cœur qui passe sous la cible
    // difficulté : le réglage dont le taux de victoire est le plus proche de la cible
    let best = { heart: 10, mana: 0, win: -1 },
        prev = best;
    for (const [h, m] of STEPS(c.diff)) {
        const w = rate(cur, hero, c, h, m, MEASURE, rng),
            here = { heart: h, mana: m, win: w };
        if (w <= TARGET[c.diff]) {
            best = prev.win >= 0 && Math.abs(prev.win - TARGET[c.diff]) < Math.abs(w - TARGET[c.diff]) ? prev : here;
            break;
        }
        prev = best = here;
    }
    const { heart, mana, win } = best;
    const cards = cur.sort((a, b) => CARD_BY_ID[a].cost - CARD_BY_ID[b].cost || a.localeCompare(b));
    return { id: c.id, hero, cards, heart, mana, win };
}

if (isMainThread) {
    const t0 = Date.now(),
        N = Number(process.env.WORKERS ?? Math.max(1, availableParallelism() - 1));
    const only = process.env.ONLY?.split(',');
    const todo = CHALLENGES.map((c, i) => ({ id: c.id, seed: 9100 + i * 17 })).filter(
        (j) => !only || only.includes(j.id),
    );
    // défis non refaits : recopiés depuis le fichier actuel
    const out: ReturnType<typeof build>[] = only
        ? CHALLENGES.filter((c) => !only.includes(c.id)).map((c) => ({ id: c.id, ...CHALLENGE_DECKS[c.id] }))
        : [];
    await new Promise<void>((done) => {
        let next = 0,
            running = 0;
        const spawn = () => {
            if (next >= todo.length) {
                if (!running) done();
                return;
            }
            const job = todo[next++];
            running++;
            const w = new Worker(new URL(import.meta.url), { workerData: job });
            w.on('message', (r: ReturnType<typeof build>) => {
                out.push(r);
                console.log(
                    `${r.id.padEnd(14)} Cœur ${r.heart}${r.mana ? ` Lueur ${r.mana > 0 ? '+' : ''}${r.mana}` : ''} · ${(100 * r.win).toFixed(0)} % (${out.length}/${todo.length})`,
                );
            });
            w.on('error', (e) => {
                console.error(job.id, e);
            });
            w.on('exit', () => {
                running--;
                spawn();
            });
        };
        for (let k = 0; k < N; k++) spawn();
    });
    out.sort((a, b) => CHALLENGES.findIndex((c) => c.id === a.id) - CHALLENGES.findIndex((c) => c.id === b.id));
    writeFileSync(
        new URL('./challenge-decks.ts', import.meta.url),
        `// Decks imposés et difficulté du mode Défi, fabriqués par « node src/challenge-build.ts » (ne pas modifier à la main).
// hero : héros du joueur ; cards : son deck ; heart / mana : Cœur et Lueur max en plus de l'adversaire ; win : victoires de l'IA joueuse.
export const CHALLENGE_DECKS: Record<string, { hero: string; cards: string[]; heart: number; mana: number; win: number }> = {
${out.map((r) => `  ${r.id}: { hero: ${JSON.stringify(r.hero)}, heart: ${r.heart}, mana: ${r.mana}, win: ${r.win.toFixed(2)}, cards: ${JSON.stringify(r.cards)} },`).join('\n')}
};
`,
    );
    console.log(`src/challenge-decks.ts écrit en ${((Date.now() - t0) / 1000).toFixed(0)} s`);
} else {
    const { id, seed } = workerData as { id: string; seed: number };
    parentPort!.postMessage(
        build(
            CHALLENGES.find((c) => c.id === id)!,
            seed,
        ),
    );
}
