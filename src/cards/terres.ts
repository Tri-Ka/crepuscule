// Extension « Terres marquées » : 30 cartes par peuple (fichiers humains6.ts, orcs6.ts… dragons3.ts), dont une
// partie joue avec les emplacements marqués (pièges, bénédictions). Ce module les regroupe pour index.ts,
// rarity.ts et les planches d'illustrations.

import type { Card, Faction } from '../types.ts';
import { HUMAINS6, RARITY_HUMAINS6, ART_HUMAINS6 } from './humains6.ts';
import { ORCS6, RARITY_ORCS6, ART_ORCS6 } from './orcs6.ts';
import { SQUELETTES6, RARITY_SQUELETTES6, ART_SQUELETTES6 } from './squelettes6.ts';
import { ELFES6, RARITY_ELFES6, ART_ELFES6 } from './elfes6.ts';
import { NAINS6, RARITY_NAINS6, ART_NAINS6 } from './nains6.ts';
import { DEMONS6, RARITY_DEMONS6, ART_DEMONS6 } from './demons6.ts';
import { FEES3, RARITY_FEES3, ART_FEES3 } from './fees3.ts';
import { SAURIENS3, RARITY_SAURIENS3, ART_SAURIENS3 } from './sauriens3.ts';
import { PIRATES3, RARITY_PIRATES3, ART_PIRATES3 } from './pirates3.ts';
import { DRAGONS3, RARITY_DRAGONS3, ART_DRAGONS3 } from './dragons3.ts';

/** Cartes de l'extension, par peuple. */
export const TERRES: Record<Faction, Card[]> = {
    humains: HUMAINS6,
    orcs: ORCS6,
    squelettes: SQUELETTES6,
    elfes: ELFES6,
    nains: NAINS6,
    demons: DEMONS6,
    fees: FEES3,
    sauriens: SAURIENS3,
    pirates: PIRATES3,
    dragons: DRAGONS3,
};

/** Toutes les cartes de l'extension. */
export const TERRES_CARDS: Card[] = Object.values(TERRES).flat();

/** Raretés de l'extension (les autres cartes sont classiques). */
export const RARITY_TERRES: Record<string, 'rare' | 'legendaire'> = {
    ...RARITY_HUMAINS6,
    ...RARITY_ORCS6,
    ...RARITY_SQUELETTES6,
    ...RARITY_ELFES6,
    ...RARITY_NAINS6,
    ...RARITY_DEMONS6,
    ...RARITY_FEES3,
    ...RARITY_SAURIENS3,
    ...RARITY_PIRATES3,
    ...RARITY_DRAGONS3,
};

/** Description de l'illustration de chaque carte, par peuple (planches art/planches/planche-terres-*). */
export const ART_TERRES: Record<Faction, [string, string][]> = {
    humains: ART_HUMAINS6,
    orcs: ART_ORCS6,
    squelettes: ART_SQUELETTES6,
    elfes: ART_ELFES6,
    nains: ART_NAINS6,
    demons: ART_DEMONS6,
    fees: ART_FEES3,
    sauriens: ART_SAURIENS3,
    pirates: ART_PIRATES3,
    dragons: ART_DRAGONS3,
};
