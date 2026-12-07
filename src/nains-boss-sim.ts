// Mesure reproductible du boss des Profondeurs contre des decks nains aléatoires.
import { lookaheadAgent } from './agents.ts';
import { CONFIG } from './config.ts';
import { applyAction, autoMulligan, mulberry32, newGame } from './engine.ts';
import { randomDeck } from './sim.ts';
import { CAMPAIGN_DECKS } from './campaign-decks.ts';
import { STORY_BOSS_DECKS } from './story-boss-decks.ts';
const games = Number(process.argv[2] ?? 600);
const heart = Number(process.argv[3] ?? 18);
const mana = Number(process.argv[4] ?? 1);
const rng = mulberry32(70042);
const deck = STORY_BOSS_DECKS.de_tharok ?? CAMPAIGN_DECKS.de_azrak;
const heroes = ['na_durgan', 'na_brunhilde', 'na_helga'];
let wins = 0;
for (let i = 0; i < games; i++) {
    const side = (i % 2) as 0 | 1,
        hero = heroes[i % heroes.length];
    const opponent = randomDeck('nains', rng).cards;
    const g =
        side === 0
            ? newGame(deck, opponent, rng, ['de_tharok', hero])
            : newGame(opponent, deck, rng, [hero, 'de_tharok']);
    g.players[side].heart = g.players[side].maxHeart = heart;
    g.players[side].manaCap = CONFIG.MAX_MANA + mana;
    autoMulligan(g, 0, rng);
    autoMulligan(g, 1, rng);
    let guard = 0;
    while (g.winner === null && guard++ < 3000) applyAction(g, lookaheadAgent(g, rng));
    if (g.winner === side) wins++;
}
console.log(`${wins}/${games} (${((wins / games) * 100).toFixed(1)}%), Cœur ${heart}, Lueur +${mana}`);
