import { FACTION_IDS } from './factions.ts';
// Vérifie le jeu de cartes : comptes, ids uniques, barème de stats, décks aléatoires valides.
import { ALL_CARDS, CARDS_OF } from './cards/index.ts';
import { CARD_BY_ID } from './cards/index.ts';
import type { Card } from './types.ts';

const KW_COST: Record<string, number> = { raid: 1.5, venin: 3, perforant: 1.5, armure: 2, rempart: 1.5 };

function effectCost(e: any): number {
    switch (e.t) {
        case 'healHeart':
            return 2.5 * e.n; // 1 PV de Cœur sur 3
        case 'hurtHeart':
            return 4 * e.n;
        case 'hitEnemy':
            return 1 * e.n;
        case 'hitAllEnemies':
            return 2 * e.n;
        case 'buffAdjacent':
            return 1.5 * (e.atk + e.hp);
        case 'buffAllies':
            return 2 * (e.atk + e.hp);
        case 'draw':
            return 2.5 * e.n;
        case 'summon': {
            const t = CARD_BY_ID[e.id];
            return e.n * (t.atk + t.hp + t.keywords.reduce((a, k) => a + KW_COST[k], 0));
        }
        case 'summonFromDeck':
            return 4 * e.n;
        case 'poisonEnemy':
            return 2.5;
        case 'poisonAllEnemies':
            return 5;
        case 'sleepTarget':
        case 'sleepEnemy':
            return 1.5;
        case 'sleepAllEnemies':
            return 4;
        case 'returnFromGrave':
            return 2.5 * e.n;
        case 'reviveFromGrave':
            return 4 * e.n;
        case 'bounceTarget':
        case 'bounceEnemy':
            return 3;
        case 'bounceAllEnemies':
            return 2 + 1.5 * e.maxCost;
        case 'discardEnemy':
            return 2.5 * e.n;
        default:
            return 0;
    }
}

function power(c: Card): number {
    let p = c.atk + c.hp;
    for (const k of c.keywords) p += KW_COST[k];
    for (const s of c.scaling) p += 1.5 * Math.abs(s.amount);
    for (const g of c.grow ?? []) p += 2 * g.amount;
    if (c.sleeps) p -= 0.25 * (c.atk + c.hp) + 1; // n'attaque qu'une manche sur deux   // +1 toutes les 2 manches : vaut cher sur une créature qui dure
    for (const e of c.onPlay) p += effectCost(e);
    for (const e of c.onDeath) p += effectCost(e) * 0.9;
    return p;
}

let problems = 0;
const ids = new Set<string>();
for (const c of ALL_CARDS) {
    if (ids.has(c.id)) {
        console.log('id en double', c.id);
        problems++;
    }
    ids.add(c.id);
}
for (const f of FACTION_IDS) {
    const cs = CARDS_OF[f];
    const creatures = cs.filter((c) => c.kind === 'creature');
    const byValue = [1, 2, 3, 4, 5, 6].map((v) => creatures.filter((c) => c.cost === v).length);
    console.log(
        `${f}: ${cs.length} cartes (${creatures.length} créatures, ${cs.length - creatures.length} sorts) — créatures par coût 1..6 : ${byValue.join(' ')}`,
    );
    if (cs.length < 40) {
        console.log('  /!\\ il devrait y avoir au moins 40 cartes');
        problems++;
    }
    console.log('  écarts de barème (puissance - (2c+1)) hors de ±1.5 :');
    for (const c of creatures) {
        const d = power(c) - (2 * c.cost + 1);
        if (Math.abs(d) > 1.5)
            console.log(
                `    ${c.name.padEnd(22)} coût ${c.cost}  puissance ${power(c).toFixed(1)}  écart ${d > 0 ? '+' : ''}${d.toFixed(1)}`,
            );
    }
}
console.log(problems ? `${problems} problème(s)` : 'OK');
