// Cartes vues par l'admin : modifications enregistrées sur le serveur (appliquées ici aussi, pour voir les cartes
// telles que les joueurs les voient) et bilans par carte, gardés en mémoire quelques minutes.

import { applyCardOverrides, type CardOverride, type CardOverrides } from '../../cards/overrides.ts';
import { api, type Json } from './api.ts';

export interface CardStats {
    owners: number;
    copies: number;
    decks: number;
    opened: number;
    sold: number;
    games: number;
    wins: number;
}

const STATS_TTL_MS = 5 * 60_000;

let overrides: CardOverrides = {};
let stats: { at: number; cards: Record<string, CardStats>; players: number } | null = null;

/** Charge les modifications du serveur et les applique aux cartes de cette page. */
export async function loadOverrides(): Promise<void> {
    overrides = (await api('cards')).overrides ?? {};
    applyCardOverrides(overrides);
}

/** Modification enregistrée d'une carte (ou undefined). */
export const overrideOf = (id: string): CardOverride | undefined => overrides[id];

/** Toutes les modifications enregistrées. */
export const allOverrides = (): CardOverrides => overrides;

/** Remplace la modification d'une carte après un enregistrement (null : retirée) et l'applique. */
export function setOverride(id: string, override: CardOverride | null): void {
    overrides = { ...overrides };

    if (override) {
        overrides[id] = override;
    } else {
        delete overrides[id];
    }

    applyCardOverrides(overrides);
}

/** Bilans par carte (gardés 5 minutes ; `fresh` force un nouveau calcul). */
export async function cardStats(fresh = false): Promise<{ cards: Record<string, CardStats>; players: number }> {
    if (!stats || fresh || Date.now() - stats.at > STATS_TTL_MS) {
        const data = await api<Json>('card-stats');
        stats = { at: Date.now(), cards: data.cards, players: data.players };
    }

    return stats;
}

/** Bilan vide (carte jamais vue). */
export const NO_STATS: CardStats = { owners: 0, copies: 0, decks: 0, opened: 0, sold: 0, games: 0, wins: 0 };

/** Adresse de l'illustration d'une carte (remplacée ou d'origine), relative à la page. */
export function artUrl(id: string, small = true): string {
    const stamp = overrides[id]?.art;

    if (stamp) {
        return `art/custom/${small ? 'm/' : ''}${id}.webp?v=${encodeURIComponent(stamp)}`;
    }

    return `art/${small ? 'm/' : ''}${id}.webp`;
}
