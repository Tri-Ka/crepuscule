// Clins d'œil pop culture appliqués à des cartes existantes : nouveau nom (FR et EN, facultatif) et nouvelle
// illustration. Les règles des cartes ne changent pas. Les fichiers references-<peuple>.ts contiennent les entrées.
import type { Card } from '../types.ts';
import { NAMES_EN } from './names-en.ts';
import { REF_PIRATES } from './references-pirates.ts';
import { REF_SAURIENS } from './references-sauriens.ts';
import { REF_DRAGONS } from './references-dragons.ts';
import { REF_HUMAINS } from './references-humains.ts';
import { REF_ORCS } from './references-orcs.ts';
import { REF_SQUELETTES } from './references-squelettes.ts';
import { REF_ELFES } from './references-elfes.ts';
import { REF_NAINS } from './references-nains.ts';
import { REF_DEMONS } from './references-demons.ts';
import { REF_FEES } from './references-fees.ts';

/** Une carte rhabillée pour porter une référence. */
export interface Reference {
    /** Nouveau nom français (sinon le nom ne change pas). */
    fr?: string;
    /** Nouveau nom anglais, toujours donné avec fr. */
    en?: string;
    /** Nouvelle description d'illustration, au format « Nom : description ». */
    art: string;
}

/** Toutes les références, par identifiant de carte. */
export const REFERENCES: Record<string, Reference> = {
    ...REF_PIRATES,
    ...REF_SAURIENS,
    ...REF_DRAGONS,
    ...REF_HUMAINS,
    ...REF_ORCS,
    ...REF_SQUELETTES,
    ...REF_ELFES,
    ...REF_NAINS,
    ...REF_DEMONS,
    ...REF_FEES,
};

/**
 * Renomme les cartes qui portent une référence (le nom anglais aussi).
 *
 * @param {Card[]} cards toutes les cartes du jeu
 */
export function applyReferences(cards: Card[]): void {
    const parId = new Map(cards.map((c) => [c.id, c]));
    for (const [id, ref] of Object.entries(REFERENCES)) {
        const carte = parId.get(id);
        if (!carte) throw new Error(`Référence sur une carte inconnue : ${id}`);
        if (ref.fr) carte.name = ref.fr;
        if (ref.en) NAMES_EN[id] = ref.en;
    }
}

/** Illustrations à refaire, au format des planches ([id, « Nom : description »]). */
export const ART_REFERENCES: [string, string][] = Object.entries(REFERENCES).map(([id, ref]) => [id, ref.art]);
