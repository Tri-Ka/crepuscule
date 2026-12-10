// Emplacements dans les cadres de carte, réglables dans l'espace admin (fiche d'un peuple) : fenêtre de
// l'illustration, bandeau du nom, encart du texte. Les mesures du code viennent de src/web/frames.ts (cartes en main)
// et de PLATE_NAME (cartes sur le plateau) ; un réglage enregistré les remplace, cadre par cadre.
//
// Toutes les valeurs sont en % de l'image du cadre (0 = bord gauche / haut, 100 = bord droit / bas). Les réglages
// vivent sur le serveur (DATA_DIR/cards/frames.json) et arrivent avec les cartes modifiées (GET api/cards), avant
// que Phaser ne démarre.

import { FRAMES } from './web/frames.ts';

/** Rectangle (fenêtre de l'illustration). */
export interface FrameRect {
    left: number;
    top: number;
    width: number;
    height: number;
}

/**
 * Bande horizontale (nom, texte). Gauche et droite sont facultatifs : absents, le jeu prend sa largeur habituelle,
 * centrée sur la carte.
 */
export interface FrameBand {
    top: number;
    bottom: number;
    left?: number;
    right?: number;
}

/** Bords gauche et droit d'une bande, tels que l'éditeur les montre quand ils ne sont pas réglés (% du cadre). */
export const BAND_SIDES = { left: 11, right: 89 };

/** Emplacements d'un cadre. */
export interface FrameLayout {
    win: FrameRect;
    name: FrameBand;
    /** Encart du texte (absent sur le plateau : la carte n'y montre que son nom). */
    text?: FrameBand;
    updatedAt?: string;
    by?: string;
}

export type FrameLayouts = Record<string, FrameLayout>;

/**
 * Bandeau du nom des cadres de plateau (% du cadre ; parchemin clair mesuré au centre, cadres à la norme du
 * 2026-12-10) : il n'est pas à la même hauteur selon le peuple.
 */
export const PLATE_NAME: Record<string, [number, number]> = {
    cadre_h_plateau: [80.6, 87.7],
    cadre_o_plateau: [82.0, 87.4],
    cadre_sq_plateau: [83.4, 88.8],
    cadre_el_plateau: [78.2, 84.6],
    cadre_na_plateau: [80.4, 85.6],
    cadre_de_plateau: [79.2, 84.7],
    cadre_fe_plateau: [77.0, 82.2],
    cadre_sa_plateau: [82.8, 89.0],
    cadre_pi_plateau: [79.0, 84.5],
    cadre_dr_plateau: [78.4, 83.8],
};

/** Valeurs prises par le jeu quand un cadre n'a aucune mesure (cadre d'un peuple créé, jamais réglé). */
const DEFAULT_CARD: FrameLayout = {
    win: { left: 8, top: 7, width: 84, height: 46 },
    name: { top: 55.8, bottom: 64.8 },
    text: { top: 68, bottom: 90 },
};
const DEFAULT_PLATE: FrameLayout = {
    win: { left: 8, top: 7, width: 84, height: 76 },
    name: { top: 84.3, bottom: 93 },
};

/** Ratio largeur / hauteur des cadres (image de 360 px de large). */
const CARD_RATIO = 3 / 4; // cadres à la norme (360 × 480)
const PLATE_RATIO = 3 / 4;

/** Cadres d'un peuple, dans l'ordre de l'éditeur. */
export function frameKeysOf(prefix: string): { key: string; label: string }[] {
    return [
        { key: `cadre_${prefix}_creature`, label: 'Créature classique' },
        { key: `cadre_${prefix}_creature_rare`, label: 'Créature rare' },
        { key: `cadre_${prefix}_creature_leg`, label: 'Créature légendaire' },
        { key: `cadre_${prefix}_sort`, label: 'Sort classique' },
        { key: `cadre_${prefix}_sort_rare`, label: 'Sort rare' },
        { key: `cadre_${prefix}_sort_leg`, label: 'Sort légendaire' },
        { key: `cadre_${prefix}_plateau`, label: 'Sur le plateau' },
    ];
}

/** Cadre de plateau (et non de carte en main). */
export const isPlateFrame = (key: string): boolean => key.endsWith('_plateau');

// ---------- état ----------

/** Mesures du code, gardées la première fois qu'un cadre est réglé. */
const ORIGINAL_FRAMES = new Map<string, (typeof FRAMES)[string] | undefined>();
const ORIGINAL_PLATES = new Map<string, [number, number] | undefined>();

let state: FrameLayouts = {};
let version = 0;

/** Réglages appliqués. */
export const frameLayoutState = (): FrameLayouts => state;

/** Numéro de version des réglages (le jeu vide ses mesures en cache quand il change). */
export const frameLayoutVersion = (): number => version;

/**
 * Emplacements d'un cadre tels que le jeu les utilise maintenant (réglage, sinon mesure du code, sinon valeurs par
 * défaut).
 *
 * @param key  clé de l'image du cadre (ex. cadre_o_creature)
 */
export function frameLayoutOf(key: string): FrameLayout {
    if (state[key]) return structuredClone(state[key]);
    const plate = isPlateFrame(key);
    const base = structuredClone(plate ? DEFAULT_PLATE : DEFAULT_CARD);
    const f = FRAMES[key];
    if (f?.win) base.win = { ...f.win };
    if (plate) {
        const band = PLATE_NAME[key];
        if (band) base.name = { top: band[0], bottom: band[1] };
        return base;
    }
    if (f?.text) base.text = codeTextBand(key, f.text);
    if (f?.text?.name) base.name = { ...f.text.name };

    return base;
}

/**
 * Encart du texte tel que le jeu le prend pour un cadre jamais réglé : mêmes corrections que src/game/card.ts
 * (cadres rare / légendaire descendus vers le classique ; mesure ratée trop courte rallongée).
 */
function codeTextBand(key: string, own: FrameBand): FrameBand {
    const plain = FRAMES[key.replace(/_(rare|leg)$/, '')]?.text;
    const box =
        plain && plain !== own
            ? { top: own.top, bottom: Math.max(own.bottom, Math.min(plain.bottom - 0.5, own.bottom + 1.5)) }
            : { top: own.top, bottom: own.bottom };
    if (box.bottom - box.top >= 15) return box;
    const bottom = key.endsWith('_leg') ? 83 : key.endsWith('_rare') ? 84 : 86;
    return { top: Math.min(box.top, 60.5), bottom };
}

/**
 * Applique un ensemble complet de réglages : chaque cadre repart de sa mesure du code, puis reçoit son réglage.
 *
 * @param layouts  clé du cadre → emplacements
 */
export function applyFrameLayouts(layouts: FrameLayouts | null | undefined): void {
    for (const [key, original] of ORIGINAL_FRAMES) {
        if (original) FRAMES[key] = original;
        else delete FRAMES[key];
    }
    for (const [key, original] of ORIGINAL_PLATES) {
        if (original) PLATE_NAME[key] = original;
        else delete PLATE_NAME[key];
    }

    for (const [key, layout] of Object.entries(layouts ?? {})) {
        if (!ORIGINAL_FRAMES.has(key)) ORIGINAL_FRAMES.set(key, FRAMES[key]);
        if (!ORIGINAL_PLATES.has(key)) ORIGINAL_PLATES.set(key, PLATE_NAME[key]);
        const plate = isPlateFrame(key);
        const before = FRAMES[key];
        FRAMES[key] = {
            ...before,
            ratio: before?.ratio ?? (plate ? PLATE_RATIO : CARD_RATIO),
            win: { ...layout.win },
            text: plate ? (before?.text ?? null) : { ...layout.text!, name: { ...layout.name } },
        };
        if (plate) PLATE_NAME[key] = [layout.name.top, layout.name.bottom];
    }

    state = structuredClone(layouts ?? {});
    version++;
}

// ---------- vérification d'un réglage envoyé par l'admin ----------

export type FrameCheck = { ok: true; layout: FrameLayout } | { ok: false; error: string };

/** Nombre de 0 à 100, arrondi au dixième. */
function percent(value: unknown, label: string): number {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error(`${label} : un nombre de 0 à 100 est attendu.`);
    return Math.round(n * 10) / 10;
}

/** Bande lue : haut avant bas, pas plus fine que 2 % ; gauche et droite (facultatifs, ensemble) d'au moins 10 %. */
function band(value: unknown, label: string): FrameBand {
    const raw = (value ?? {}) as Record<string, unknown>;
    const out: FrameBand = { top: percent(raw.top, `${label} (haut)`), bottom: percent(raw.bottom, `${label} (bas)`) };
    if (out.bottom - out.top < 2) throw new Error(`${label} : le bas doit être sous le haut.`);
    if (raw.left !== undefined || raw.right !== undefined) {
        out.left = percent(raw.left, `${label} (gauche)`);
        out.right = percent(raw.right, `${label} (droite)`);
        if (out.right - out.left < 10) throw new Error(`${label} : la droite doit être à droite de la gauche.`);
    }
    return out;
}

/**
 * Vérifie et nettoie un réglage envoyé par l'admin.
 *
 * @param key    clé du cadre (doit être un cadre d'un peuple connu : `known`)
 * @param input  réglage brut (JSON)
 */
export function checkFrameLayout(key: string, input: unknown): FrameCheck {
    try {
        const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
        const w = (raw.win ?? {}) as Record<string, unknown>;
        const win = {
            left: percent(w.left, 'Illustration (gauche)'),
            top: percent(w.top, 'Illustration (haut)'),
            width: percent(w.width, 'Illustration (largeur)'),
            height: percent(w.height, 'Illustration (hauteur)'),
        };
        if (win.width < 5 || win.height < 5) throw new Error('Illustration : fenêtre trop petite.');
        const layout: FrameLayout = { win, name: band(raw.name, 'Nom') };
        if (!isPlateFrame(key)) layout.text = band(raw.text, 'Texte');

        return { ok: true, layout };
    } catch (e) {
        return { ok: false, error: (e as Error).message };
    }
}
