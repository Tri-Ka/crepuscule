// Construction par escalade, comme campaign-build.ts ; mesures avec les bonus de challenge-build.ts.
// node src/story-boss-build.ts [iterations] [parties de mesure]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { lookaheadAgent } from './agents.ts';
import { CONFIG } from './config.ts';
import { applyAction, autoMulligan, mulberry32, newGame, shuffle, type Rng } from './engine.ts';
import { CARD_BY_ID, CARDS_OF } from './cards/index.ts';
import { maxCopies } from './cards/rarity.ts';
import { EXCLUSIVE } from './cards/defis.ts';
import { randomDeck } from './sim.ts';
import { HEROES_OF } from './heroes.ts';
import { CAMPAIGN_DECKS } from './campaign-decks.ts';
import { STORY_BOSS_DECKS } from './story-boss-decks.ts';
import type { Faction } from './types.ts';

const randomOpponents = !isMainThread && (workerData.randomOpponents === true || workerData.tune === true);
const jobs: { hero: string; faction: Faction; player: Faction; extra?: Faction; limit?: number }[] = [
  { hero: 'h_varn', faction: 'humains', player: 'humains', extra: 'squelettes', limit: 5 },
  { hero: 'h_paladin', faction: 'humains', player: 'orcs', extra: 'elfes', limit: 12 },
  { hero: 'h_archimage', faction: 'humains', player: 'squelettes' },
  { hero: 'dr_zyrathiel', faction: 'dragons', player: 'elfes' },
];
type Job = typeof jobs[number];
function rate(cards: string[], job: Job, games: number, rng: Rng, heart = 15, mana = 1): number {
  const heroes = HEROES_OF(job.player).filter(h => CAMPAIGN_DECKS[h.id]);
  let wins = 0;
  for (let i = 0; i < games; i++) {
    const h = heroes[i % heroes.length], bossSide = i % 2 as 0 | 1;
    const opponent = randomOpponents ? randomDeck(job.player, rng).cards : CAMPAIGN_DECKS[h.id];
    const g = bossSide === 0 ? newGame(cards, opponent, rng, [job.hero, h.id]) : newGame(opponent, cards, rng, [h.id, job.hero]);
    g.players[bossSide].heart = g.players[bossSide].maxHeart = heart;
    g.players[bossSide].manaCap = CONFIG.MAX_MANA + mana;
    autoMulligan(g, 0, rng); autoMulligan(g, 1, rng);
    let guard = 0;
    while (g.winner === null && guard++ < 3000) applyAction(g, lookaheadAgent(g, rng));
    if (g.winner === bossSide) wins++;
  }
  return wins / games;
}
function build(job: Job, index: number, iterations: number, games: number) {
  const rng = mulberry32(6751 + index * 101);
  const pool = [...CARDS_OF[job.faction], ...(job.extra ? CARDS_OF[job.extra] : [])].filter(c => c.collectible && !EXCLUSIVE.has(c.id));
  const copies = pool.flatMap(c => Array(Math.min(2, maxCopies(c.id))).fill(c.id) as string[]);
  const valid = (cards: string[]) => !job.extra || (cards.filter(id => CARD_BY_ID[id].faction === job.extra).length <= job.limit! && cards.some(id => CARD_BY_ID[id].faction === job.extra));
  let cur = STORY_BOSS_DECKS[job.hero].slice();
  if (!valid(cur)) throw new Error('Pool invalide');
  const heart = index === 0 ? 18 : 15, mana = index === 0 ? 2 : 1;
  const fitness = (cards: string[]) => -Math.abs(rate(cards, job, 48, mulberry32(34000 + index), heart, mana) - 0.75);
  let score = fitness(cur);
  for (let i = 0; i < (index === 0 || index === 2 ? 0 : iterations); i++) {
    const cand = cur.slice(), counts: Record<string, number> = {};
    for (const id of cand) counts[id] = (counts[id] ?? 0) + 1;
    const available = pool.filter(c => (counts[c.id] ?? 0) < Math.min(2, maxCopies(c.id)));
    cand[Math.floor(rng() * cand.length)] = available[Math.floor(rng() * available.length)].id;
    if (!valid(cand)) continue;
    const next = fitness(cand);
    if (next >= score) { cur = cand; score = next; }
  }
  cur.sort((a,b) => Number(CARD_BY_ID[a].faction !== job.faction) - Number(CARD_BY_ID[b].faction !== job.faction) || CARD_BY_ID[a].cost - CARD_BY_ID[b].cost || a.localeCompare(b));
  return { hero: job.hero, cards: cur, rate: rate(cur, job, games, mulberry32(90000 + index), heart, mana), games, heart, mana };
}
if (!isMainThread) {
  const { index, iterations, games } = workerData;
  if (workerData.randomOpponents) {
    const job = jobs[index]; parentPort!.postMessage({ hero: job.hero, results: [18].map(heart => ({heart, rate: rate(STORY_BOSS_DECKS[job.hero], job, games, mulberry32(70000 + index + heart), heart, 1)})), games });
  } else if (workerData.measure) {
    const job = jobs[index], cards = STORY_BOSS_DECKS[job.hero];
    parentPort!.postMessage([15, 18, 22, 28, 36].map(heart => ({ heart, rate: rate(cards, job, games, mulberry32(90200 + index * 100 + heart), heart, 2) })));
  } else parentPort!.postMessage(build(jobs[index], index, iterations, games));
} else {
  const iterations = Number(process.argv[2] ?? 100), games = Number(process.argv[3] ?? 480);
  const measure = process.argv[2] === 'measure', randomOpponents = process.argv[2] === 'random';
  const results = await Promise.all(jobs.map((_, index) => new Promise<ReturnType<typeof build>>((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { index, iterations, games, measure, randomOpponents, tune: !measure && !randomOpponents } });
    worker.once('message', resolve); worker.once('error', reject);
  })));
  if (measure || randomOpponents) { console.log(JSON.stringify(results)); process.exit(0); }
  writeFileSync(new URL('./story-boss-decks.ts', import.meta.url), `// Decks générés par src/story-boss-build.ts ; cartes disponibles hors exclusivités.\nexport const STORY_BOSS_DECKS: Record<string, string[]> = ${JSON.stringify(Object.fromEntries(results.map(r => [r.hero, r.cards])), null, 2)};\n`);
  for (const r of results) console.log(`${r.hero}: ${(r.rate * 100).toFixed(1)}% (${r.games} parties)`);
}
