import { PIOCHE2_HUMAINS } from './humains-pioche2.ts';
import { PIOCHE2_ORCS } from './orcs-pioche2.ts';
import { PIOCHE2_SQUELETTES } from './squelettes-pioche2.ts';
import { PIOCHE2_ELFES } from './elfes-pioche2.ts';
import { PIOCHE2_NAINS } from './nains-pioche2.ts';
import { PIOCHE2_DEMONS } from './demons-pioche2.ts';
import { PIOCHE2_FEES } from './fees-pioche2.ts';
import { PIOCHE2_SAURIENS } from './sauriens-pioche2.ts';
import { PIOCHE2_PIRATES } from './pirates-pioche2.ts';
import { PIOCHE2_DRAGONS } from './dragons-pioche2.ts';
import { PIOCHE_HUMAINS } from './humains-pioche.ts';
import { PIOCHE_ORCS } from './orcs-pioche.ts';
import { PIOCHE_SQUELETTES } from './squelettes-pioche.ts';
import { PIOCHE_ELFES } from './elfes-pioche.ts';
import { PIOCHE_NAINS } from './nains-pioche.ts';
import { PIOCHE_DEMONS } from './demons-pioche.ts';
import { PIOCHE_FEES } from './fees-pioche.ts';
import { PIOCHE_SAURIENS } from './sauriens-pioche.ts';
import { PIOCHE_PIRATES } from './pirates-pioche.ts';
import { PIOCHE_DRAGONS } from './dragons-pioche.ts';
import type { Card, Faction } from '../types.ts';
import { HUMAINS } from './humains.ts';
import { ORCS } from './orcs.ts';
import { HUMAINS2 } from './humains2.ts';
import { ORCS2 } from './orcs2.ts';
import { SQUELETTES } from './squelettes.ts';
import { ELFES } from './elfes.ts';
import { SQUELETTES2 } from './squelettes2.ts';
import { ELFES2 } from './elfes2.ts';
import { NAINS } from './nains.ts';
import { NAINS2 } from './nains2.ts';
import { DEMONS } from './demons.ts';
import { DEMONS2 } from './demons2.ts';
import { HUMAINS3 } from './humains3.ts';
import { ORCS3 } from './orcs3.ts';
import { SQUELETTES3 } from './squelettes3.ts';
import { ELFES3 } from './elfes3.ts';
import { NAINS3 } from './nains3.ts';
import { DEMONS3 } from './demons3.ts';
import { HUMAINS4 } from './humains4.ts';
import { ORCS4 } from './orcs4.ts';
import { SQUELETTES4 } from './squelettes4.ts';
import { ELFES4 } from './elfes4.ts';
import { NAINS4 } from './nains4.ts';
import { DEMONS4 } from './demons4.ts';
import { FEES, BASIC_FEES } from './fees.ts';
import { SAURIENS, BASIC_SAURIENS } from './sauriens.ts';
import { PIRATES, BASIC_PIRATES } from './pirates.ts';
import { DRAGONS, BASIC_DRAGONS } from './dragons.ts';
import { HUMAINS5 } from './humains5.ts';
import { ORCS5 } from './orcs5.ts';
import { SQUELETTES5 } from './squelettes5.ts';
import { ELFES5 } from './elfes5.ts';
import { NAINS5 } from './nains5.ts';
import { DEMONS5 } from './demons5.ts';
import { FEES2 } from './fees2.ts';
import { SAURIENS2 } from './sauriens2.ts';
import { PIRATES2 } from './pirates2.ts';
import { MARQUES } from './marques.ts';
import { DRAGONS2 } from './dragons2.ts';
import { TERRES, TERRES_CARDS } from './terres.ts';
import { HORIZON, HORIZON_CARDS } from './horizon.ts';
import { BASIC, rarityOf } from './rarity.ts';
import { applyCycle } from './cycle.ts';
import { applyRefonteDragons } from './dragons-refonte.ts';
import { applyPaliers } from './paliers.ts';
import { applyReferences } from './references.ts';
import { LEGENDES } from './legendes.ts';
import { DEFIS, STORY_CARDS } from './defis.ts';
import { builder } from './helpers.ts';
import { FACTIONS } from '../factions.ts';

/** Gardes de départ : chaque joueur commence avec une rangée de Gardes 1/1 en 1re ligne (CONFIG.GUARDS). */
const GUARD_NAME: Record<string, string> = {
    humains: 'Garde du royaume',
    orcs: 'Garde orc',
    squelettes: 'Garde squelette',
    elfes: 'Sentinelle elfe',
    nains: 'Garde nain',
    demons: 'Garde diablotin',
    fees: 'Lutin de garde',
    sauriens: 'Garde saurien',
    pirates: 'Matelot de garde',
    dragons: 'Garde kobold',
};
export const GUARDS = FACTIONS.map((f) =>
    builder(f.id).summoned('garde', GUARD_NAME[f.id] ?? 'Garde', 1, 1, { tags: ['garde'] }),
);
export const guardOf = (f: Faction) => `${FACTIONS.find((x) => x.id === f)!.prefix}_x_garde`;

export const ALL_CARDS: Card[] = [
    ...MARQUES,
    ...PIOCHE_HUMAINS,
    ...PIOCHE2_HUMAINS,
    ...PIOCHE_ORCS,
    ...PIOCHE2_ORCS,
    ...PIOCHE_SQUELETTES,
    ...PIOCHE2_SQUELETTES,
    ...PIOCHE_ELFES,
    ...PIOCHE2_ELFES,
    ...PIOCHE_NAINS,
    ...PIOCHE2_NAINS,
    ...PIOCHE_DEMONS,
    ...PIOCHE2_DEMONS,
    ...PIOCHE_FEES,
    ...PIOCHE2_FEES,
    ...PIOCHE_SAURIENS,
    ...PIOCHE2_SAURIENS,
    ...PIOCHE_PIRATES,
    ...PIOCHE2_PIRATES,
    ...PIOCHE_DRAGONS,
    ...PIOCHE2_DRAGONS,
    ...HUMAINS,
    ...HUMAINS2,
    ...ORCS,
    ...ORCS2,
    ...SQUELETTES,
    ...SQUELETTES2,
    ...ELFES,
    ...ELFES2,
    ...NAINS,
    ...NAINS2,
    ...DEMONS,
    ...DEMONS2,
    ...HUMAINS3,
    ...ORCS3,
    ...SQUELETTES3,
    ...ELFES3,
    ...NAINS3,
    ...DEMONS3,
    ...HUMAINS4,
    ...ORCS4,
    ...SQUELETTES4,
    ...ELFES4,
    ...NAINS4,
    ...DEMONS4,
    ...GUARDS,
    ...LEGENDES,
    ...FEES,
    ...SAURIENS,
    ...PIRATES,
    ...DRAGONS,
    ...HUMAINS5,
    ...ORCS5,
    ...SQUELETTES5,
    ...ELFES5,
    ...NAINS5,
    ...DEMONS5,
    ...FEES2,
    ...SAURIENS2,
    ...PIRATES2,
    ...DRAGONS2,
    ...TERRES_CARDS,
    ...HORIZON_CARDS,
    ...DEFIS,
    ...STORY_CARDS,
];
for (const s of [BASIC_FEES, BASIC_SAURIENS, BASIC_PIRATES, BASIC_DRAGONS]) for (const id of s) BASIC.add(id);
for (const c of ALL_CARDS) {
    c.rarity = rarityOf(c.id);
    c.basic = BASIC.has(c.id);
}
applyRefonteDragons(ALL_CARDS); // Dragons : « peu de créatures, mais énormes » (src/cards/dragons-refonte.ts)
applyCycle(ALL_CARDS); // bonus et malus de Jour / Nuit carte par carte (src/cards/cycle.ts)
/**
 * Coût et stats de chaque carte AVANT la table des paliers : c'est la base de départ des outils d'équilibrage
 * (outils/appliquer-paliers.ts), pour qu'un tour ne reparte jamais des valeurs déjà retouchées par un tour précédent.
 */
export const AVANT_PALIERS: ReadonlyMap<string, { cost: number; atk: number; hp: number; onPlay: Card['onPlay'] }> =
    new Map(ALL_CARDS.map((c) => [c.id, { cost: c.cost, atk: c.atk, hp: c.hp, onPlay: structuredClone(c.onPlay) }]));
applyPaliers(ALL_CARDS); // refonte des paliers 1–7 : coûts et stats finaux (src/cards/paliers.ts)
applyReferences(ALL_CARDS); // noms des cartes rhabillées en clins d'œil pop culture (src/cards/references.ts)

export const CARD_BY_ID: Record<string, Card> = Object.fromEntries(ALL_CARDS.map((c) => [c.id, c]));

/** Cartes jouables en deck, par faction (hors cartes invoquées). */
export const CARDS_OF: Record<Faction, Card[]> = {
    humains: [
        ...PIOCHE_HUMAINS,
        ...PIOCHE2_HUMAINS,
        ...[
            ...HUMAINS,
            ...HUMAINS2,
            ...HUMAINS3,
            ...HUMAINS4,
            ...HUMAINS5,
            ...LEGENDES.filter((c) => c.faction === 'humains'),
        ],
        ...[...DEFIS, ...STORY_CARDS].filter((c) => c.faction === 'humains'),
        ...MARQUES.filter((c) => c.faction === 'humains'),
        ...TERRES.humains,
        ...(HORIZON.humains ?? []),
    ].filter((c) => c.collectible),
    orcs: [
        ...PIOCHE_ORCS,
        ...PIOCHE2_ORCS,
        ...[...ORCS, ...ORCS2, ...ORCS3, ...ORCS4, ...ORCS5, ...LEGENDES.filter((c) => c.faction === 'orcs')],
        ...[...DEFIS, ...STORY_CARDS].filter((c) => c.faction === 'orcs'),
        ...MARQUES.filter((c) => c.faction === 'orcs'),
        ...TERRES.orcs,
        ...(HORIZON.orcs ?? []),
    ].filter((c) => c.collectible),
    squelettes: [
        ...PIOCHE_SQUELETTES,
        ...PIOCHE2_SQUELETTES,
        ...[
            ...SQUELETTES,
            ...SQUELETTES2,
            ...SQUELETTES3,
            ...SQUELETTES4,
            ...SQUELETTES5,
            ...LEGENDES.filter((c) => c.faction === 'squelettes'),
        ],
        ...[...DEFIS, ...STORY_CARDS].filter((c) => c.faction === 'squelettes'),
        ...MARQUES.filter((c) => c.faction === 'squelettes'),
        ...TERRES.squelettes,
        ...(HORIZON.squelettes ?? []),
    ].filter((c) => c.collectible),
    elfes: [
        ...PIOCHE_ELFES,
        ...PIOCHE2_ELFES,
        ...[...ELFES, ...ELFES2, ...ELFES3, ...ELFES4, ...ELFES5, ...LEGENDES.filter((c) => c.faction === 'elfes')],
        ...[...DEFIS, ...STORY_CARDS].filter((c) => c.faction === 'elfes'),
        ...MARQUES.filter((c) => c.faction === 'elfes'),
        ...TERRES.elfes,
        ...(HORIZON.elfes ?? []),
    ].filter((c) => c.collectible),
    nains: [
        ...PIOCHE_NAINS,
        ...PIOCHE2_NAINS,
        ...[...NAINS, ...NAINS2, ...NAINS3, ...NAINS4, ...NAINS5, ...LEGENDES.filter((c) => c.faction === 'nains')],
        ...[...DEFIS, ...STORY_CARDS].filter((c) => c.faction === 'nains'),
        ...MARQUES.filter((c) => c.faction === 'nains'),
        ...TERRES.nains,
        ...(HORIZON.nains ?? []),
    ].filter((c) => c.collectible),
    demons: [
        ...PIOCHE_DEMONS,
        ...PIOCHE2_DEMONS,
        ...[
            ...DEMONS,
            ...DEMONS2,
            ...DEMONS3,
            ...DEMONS4,
            ...DEMONS5,
            ...LEGENDES.filter((c) => c.faction === 'demons'),
        ],
        ...[...DEFIS, ...STORY_CARDS].filter((c) => c.faction === 'demons'),
        ...MARQUES.filter((c) => c.faction === 'demons'),
        ...TERRES.demons,
        ...(HORIZON.demons ?? []),
    ].filter((c) => c.collectible),
    fees: [
        ...PIOCHE_FEES,
        ...PIOCHE2_FEES,
        ...FEES,
        ...FEES2,
        ...[...DEFIS, ...STORY_CARDS].filter((c) => c.faction === 'fees'),
        ...MARQUES.filter((c) => c.faction === 'fees'),
        ...TERRES.fees,
        ...(HORIZON.fees ?? []),
    ].filter((c) => c.collectible),
    sauriens: [
        ...PIOCHE_SAURIENS,
        ...PIOCHE2_SAURIENS,
        ...SAURIENS,
        ...SAURIENS2,
        ...[...DEFIS, ...STORY_CARDS].filter((c) => c.faction === 'sauriens'),
        ...MARQUES.filter((c) => c.faction === 'sauriens'),
        ...TERRES.sauriens,
        ...(HORIZON.sauriens ?? []),
    ].filter((c) => c.collectible),
    pirates: [
        ...PIOCHE_PIRATES,
        ...PIOCHE2_PIRATES,
        ...PIRATES,
        ...PIRATES2,
        ...[...DEFIS, ...STORY_CARDS].filter((c) => c.faction === 'pirates'),
        ...TERRES.pirates,
        ...(HORIZON.pirates ?? []),
    ].filter((c) => c.collectible),
    dragons: [
        ...PIOCHE_DRAGONS,
        ...PIOCHE2_DRAGONS,
        ...DRAGONS,
        ...DRAGONS2,
        ...[...DEFIS, ...STORY_CARDS].filter((c) => c.faction === 'dragons'),
        ...TERRES.dragons,
        ...(HORIZON.dragons ?? []),
    ].filter((c) => c.collectible),
};

/**
 * Prépare les listes d'un peuple créé dans l'admin : sa liste de cartes jouables (vide au départ) et son Garde de
 * départ. Sans effet pour un peuple déjà prêt.
 *
 * @param f  identifiant du peuple (déjà enregistré dans FACTIONS)
 */
export function ensureFactionCards(f: Faction): void {
    CARDS_OF[f] ??= [];
    const guard = guardOf(f);
    if (CARD_BY_ID[guard]) return;
    const card = builder(f).summoned('garde', 'Garde', 1, 1, { tags: ['garde'] });
    ALL_CARDS.push(card);
    CARD_BY_ID[card.id] = card;
    GUARDS.push(card);
}

/**
 * Oublie les listes d'un peuple créé dans l'admin qu'on supprime (ses cartes créées s'en vont avec leurs fiches).
 *
 * @param f       identifiant du peuple
 * @param prefix  son préfixe (le peuple n'est peut-être déjà plus dans FACTIONS)
 */
export function dropFactionCards(f: Faction, prefix: string): void {
    delete CARDS_OF[f];
    const guard = CARD_BY_ID[`${prefix}_x_garde`];
    if (!guard) return;
    ALL_CARDS.splice(ALL_CARDS.indexOf(guard), 1);
    GUARDS.splice(GUARDS.indexOf(guard), 1);
    delete CARD_BY_ID[guard.id];
}

// peuples créés dans l'admin (posés avant le code du jeu) : listes vides, Gardes déjà créés avec les autres
for (const f of FACTIONS) CARDS_OF[f.id] ??= [];
