// Cartes vues par l'admin : modifications enregistrées sur le serveur (appliquées ici aussi, pour voir les cartes
// telles que les joueurs les voient) et bilans par carte, gardés en mémoire quelques minutes.

import { applyCardOverrides, type CardOverride, type CardOverrides } from '../../cards/overrides.ts';
import { applyVisuals, emblemKey, visualFile } from '../../visuals.ts';
import { applyHeroData } from '../../hero-data.ts';
import { applyFactionData, loadFactionFonts } from '../../faction-data.ts';
import { applyFrameLayouts } from '../../frame-data.ts';
import { applyChallengeData } from '../../challenge-data.ts';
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
    const data = await api('cards');
    overrides = data.overrides ?? {};
    applyFactionData(data.factions ?? {});
    applyCardOverrides(overrides);
    applyHeroData(data.heroes ?? {});
    void loadFactionFonts();
    applyVisuals(data.visuals);
    applyFrameLayouts(data.frames);
    applyChallengeData(data.challenges);
}

/** Visuels du jeu remplacés (après un envoi ou un retour à l'origine). */
export const setVisuals = (visuals: Record<string, string>): void => applyVisuals(visuals);

/** Adresse d'un visuel du jeu (remplacé ou d'origine), relative à la page. */
export const visualUrl = (key: string): string => `art/${visualFile(key)}`;

/** Adresse de l'emblème d'un peuple. */
export const emblemUrl = (faction: string): string => visualUrl(emblemKey(faction));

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

    // numéro de la version déployée : une illustration refaite n'est pas reprise du cache du navigateur (gardé 7 jours)
    const version = (globalThis as { CREP_V?: string }).CREP_V;

    return `art/${small ? 'm/' : ''}${id}.webp${version ? `?v=${version}` : ''}`;
}

// ---------- étiquettes de l'admin ----------

let labels: Record<string, string[]> = {};

/** Charge les étiquettes posées sur les cartes (repères de l'admin, sans effet sur le jeu). */
export async function loadLabels(): Promise<void> {
    labels = (await api('card-labels')).labels ?? {};
}

/** Étiquettes d'une carte. */
export const labelsOf = (id: string): string[] => labels[id] ?? [];

/** Toutes les étiquettes existantes, de la plus utilisée à la moins utilisée. */
export function knownLabels(): string[] {
    const counts = new Map<string, number>();

    for (const list of Object.values(labels)) {
        for (const label of list) {
            counts.set(label, (counts.get(label) ?? 0) + 1);
        }
    }

    return [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)! || a.localeCompare(b, 'fr'));
}

/** Enregistre les étiquettes d'une carte sur le serveur et garde la version nettoyée qu'il renvoie. */
export async function saveLabels(id: string, list: string[]): Promise<string[]> {
    const saved: string[] = (await api('card-labels', { id, labels: list })).labels ?? [];
    labels = { ...labels };

    if (saved.length) {
        labels[id] = saved;
    } else {
        delete labels[id];
    }

    return saved;
}

// ---------- parcours carte par carte ----------

/** Ordre des cartes affichées dans le catalogue (filtres et tri compris), pour « précédente / suivante ». */
let browseOrder: string[] = [];

/** Retient l'ordre du catalogue tel qu'il est affiché. */
export function setBrowseOrder(ids: string[]): void {
    browseOrder = ids;
}

/** Cartes avant et après `id` dans le catalogue (ou dans toutes les cartes si elle n'y figure pas). */
export function neighbours(id: string, all: string[]): { prev?: string; next?: string } {
    const order = browseOrder.includes(id) ? browseOrder : all;
    const index = order.indexOf(id);

    return { prev: order[index - 1], next: order[index + 1] };
}
