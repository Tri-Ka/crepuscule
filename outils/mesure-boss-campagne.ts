// Mesure des boss finaux de campagne (L'Éclipse, le Reflet) à IA égale : le boss et les héros de sa campagne jouent
// tous avec le stratège (l'IA du jeu), avec les bonus du boss en jeu (LEVELS[3] : Cœur, Lueur max).
//   node outils/mesure-boss-campagne.ts [parties par boss]
// Variable DECK1 / DECK2 (liste d'ids séparés par des virgules) : mesure un autre deck à la place de celui du boss.

import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { PLAN, makeStrategist } from '../src/agents.ts';
import { CONFIG } from '../src/config.ts';
import { applyAction, autoMulligan, mulberry32, newGame } from '../src/engine.ts';
import { HEROES } from '../src/heroes.ts';
import { CAMPAIGN_DECKS } from '../src/campaign-decks.ts';
import { BOSS_DECK } from '../src/campaign-boss.ts';
import { BOSS_DECK2 } from '../src/campaign-boss2.ts';

const BOSSES = [
    { id: 'x_eclipse', deck: BOSS_DECK, override: 'DECK1', factions: ['humains', 'orcs', 'squelettes', 'elfes', 'nains', 'demons'] },
    { id: 'x_reflet', deck: BOSS_DECK2, override: 'DECK2', factions: ['fees', 'sauriens', 'pirates', 'dragons'] },
];
const HEART = 15;
const EXTRA_MANA = 1;

/**
 * Part de victoires d'un boss contre les héros de sa campagne.
 *
 * @param {number} index  Boss (0 ou 1).
 * @param {number} games  Parties jouées.
 */
function measure(index: number, games: number): number {
    const boss = BOSSES[index];
    const cards = process.env[boss.override]?.split(',') ?? boss.deck;
    const heroes = HEROES.filter((h) => boss.factions.includes(h.faction) && CAMPAIGN_DECKS[h.id]);
    const ai = makeStrategist({ ...PLAN, budget: 60 });
    const rng = mulberry32(5150 + index);
    let wins = 0;

    for (let i = 0; i < games; i++) {
        const hero = heroes[i % heroes.length];
        const bossSide = (i % 2) as 0 | 1;
        const game = bossSide === 0
            ? newGame(cards, CAMPAIGN_DECKS[hero.id], rng, [boss.id, hero.id])
            : newGame(CAMPAIGN_DECKS[hero.id], cards, rng, [hero.id, boss.id]);

        game.players[bossSide].heart = game.players[bossSide].maxHeart = HEART;
        game.players[bossSide].manaCap = CONFIG.MAX_MANA + EXTRA_MANA;
        autoMulligan(game, 0, rng);
        autoMulligan(game, 1, rng);

        for (let guard = 0; game.winner === null && guard < 3000; guard++) {
            applyAction(game, ai(game, rng));
        }
        if (game.winner === bossSide) {
            wins++;
        }
    }

    return wins / games;
}

if (!isMainThread) {
    parentPort!.postMessage(measure(workerData.index, workerData.games));
} else {
    const games = Number(process.argv[2] ?? 120);
    const rates = await Promise.all(BOSSES.map((_, index) => new Promise<number>((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: { index, games } });
        worker.once('message', resolve);
        worker.once('error', reject);
    })));

    BOSSES.forEach((boss, i) => console.log(`${boss.id} : ${(rates[i] * 100).toFixed(0)} % de victoires (${games} parties)`));
}
