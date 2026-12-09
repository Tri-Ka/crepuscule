// Extension « Grand Horizon » : complète chaque peuple jusqu'à 300 cartes (fichiers pirates4.ts, …). Toutes les
// mécaniques du jeu y sont couvertes dans chaque peuple ; la répartition (nombre, coût, puissance) suit le lore et
// l'équilibre du peuple. Ce module les regroupe pour index.ts, rarity.ts et les planches d'illustrations.

import type { Card, Faction } from '../types.ts';
import { PIRATES4, RARITY_PIRATES4, ART_PIRATES4 } from './pirates4.ts';
import { SAURIENS4, RARITY_SAURIENS4, ART_SAURIENS4 } from './sauriens4.ts';
import { DRAGONS4, RARITY_DRAGONS4, ART_DRAGONS4 } from './dragons4.ts';
import { HUMAINS7, RARITY_HUMAINS7, ART_HUMAINS7 } from './humains7.ts';
import { ORCS7, RARITY_ORCS7, ART_ORCS7 } from './orcs7.ts';
import { SQUELETTES7, RARITY_SQUELETTES7, ART_SQUELETTES7 } from './squelettes7.ts';
import { ELFES7, RARITY_ELFES7, ART_ELFES7 } from './elfes7.ts';
import { NAINS7, RARITY_NAINS7, ART_NAINS7 } from './nains7.ts';
import { DEMONS7, RARITY_DEMONS7, ART_DEMONS7 } from './demons7.ts';
import { FEES7, RARITY_FEES7, ART_FEES7 } from './fees7.ts';

/** Cartes de l'extension, par peuple (un peuple pas encore complété n'a pas d'entrée). */
export const HORIZON: Partial<Record<Faction, Card[]>> = {
    humains: HUMAINS7,
    orcs: ORCS7,
    squelettes: SQUELETTES7,
    elfes: ELFES7,
    nains: NAINS7,
    demons: DEMONS7,
    fees: FEES7,
    pirates: PIRATES4,
    sauriens: SAURIENS4,
    dragons: DRAGONS4,
};

/** Toutes les cartes de l'extension. */
export const HORIZON_CARDS: Card[] = Object.values(HORIZON).flat();

/** Raretés de l'extension (les autres cartes sont classiques). */
export const RARITY_HORIZON: Record<string, 'rare' | 'legendaire'> = {
    ...RARITY_HUMAINS7,
    ...RARITY_ORCS7,
    ...RARITY_SQUELETTES7,
    ...RARITY_ELFES7,
    ...RARITY_NAINS7,
    ...RARITY_DEMONS7,
    ...RARITY_FEES7,
    ...RARITY_PIRATES4,
    ...RARITY_SAURIENS4,
    ...RARITY_DRAGONS4,
};

/** Description de l'illustration de chaque carte, par peuple. */
export const ART_HORIZON: Partial<Record<Faction, [string, string][]>> = {
    humains: ART_HUMAINS7,
    orcs: ART_ORCS7,
    squelettes: ART_SQUELETTES7,
    elfes: ART_ELFES7,
    nains: ART_NAINS7,
    demons: ART_DEMONS7,
    fees: ART_FEES7,
    pirates: ART_PIRATES4,
    sauriens: ART_SAURIENS4,
    dragons: ART_DRAGONS4,
};
