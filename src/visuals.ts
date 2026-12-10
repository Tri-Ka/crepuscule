// Visuels du jeu remplaçables depuis l'espace admin : emblème de chaque peuple et dos de carte (par peuple et neutre).
//
// Le serveur garde la liste des visuels remplacés ({ clé: version }) et publie les images sous art/custom/ui/<clé>.webp ;
// le jeu la reçoit avec les cartes modifiées (GET api/cards), avant de charger ses images.

import { FACTION_IDS } from './factions.ts';

/** Sorte de visuel : taille conseillée de l'image (celle des images d'origine). */
export interface VisualKind {
    label: string;
    width: number;
    height: number;
}

export const VISUAL_KINDS = {
    embleme: { label: 'Emblème', width: 128, height: 128 },
    dos: { label: 'Dos de carte', width: 360, height: 509 },
} satisfies Record<string, VisualKind>;

/** Clé d'image du jeu (art/<clé>.webp) de l'emblème d'un peuple. */
export const emblemKey = (faction: string): string => `i_embleme_${faction}`;

/** Clé d'image du jeu du dos de carte d'un peuple (sans peuple : le dos neutre). */
export const backKeyOf = (faction?: string): string => (faction ? `dos_${faction}` : 'dos_carte');

/** Toutes les clés remplaçables, et leur sorte. */
export const VISUAL_KEYS: Record<string, keyof typeof VISUAL_KINDS> = Object.fromEntries([
    ...FACTION_IDS.map((f) => [emblemKey(f), 'embleme'] as const),
    ...FACTION_IDS.map((f) => [backKeyOf(f), 'dos'] as const),
    [backKeyOf(), 'dos'] as const,
]);

/** Visuels remplacés : clé → version (change à chaque envoi, pour passer le cache du navigateur). */
let current: Record<string, string> = {};

/**
 * Retient les visuels remplacés (clés inconnues ignorées).
 *
 * @param visuals  clé → version
 */
export function applyVisuals(visuals: Record<string, string> | null | undefined): void {
    current = Object.fromEntries(
        Object.entries(visuals ?? {}).filter(([key, stamp]) => VISUAL_KEYS[key] && typeof stamp === 'string'),
    );
}

/** Visuels remplacés (clé → version). */
export function visualsState(): Record<string, string> {
    return current;
}

/**
 * Fichier d'une image du jeu, relatif au dossier art/ : la version envoyée depuis l'admin si elle existe.
 *
 * @param key  clé de l'image (ex. dos_orcs)
 */
export function visualFile(key: string): string {
    const stamp = current[key];

    return stamp ? `custom/ui/${key}.webp?v=${encodeURIComponent(stamp)}` : `${key}.webp`;
}
