// Peuples modifiés ou créés dans l'espace admin (nom, description, accroche, couleurs, police), appliqués par-dessus
// src/factions.ts. Un peuple créé naît en brouillon (invisible des joueurs) ; publié, il est proposé à tous ; un peuple
// publié ne se supprime plus (les collections des joueurs garderaient des cartes sans peuple) : il se retire du jeu.
//
// Les fiches vivent sur le serveur (DATA_DIR/cards/factions.json) et arrivent avec les cartes modifiées (GET api/cards),
// avant que Phaser ne démarre. Une police envoyée est servie sous art/custom/fonts/<peuple>.woff2 et chargée par le jeu
// sous le nom « Peuple <peuple> ». Retirer la fiche d'un peuple le rend tel qu'il était dans le code.

import { CARDS_OF, dropFactionCards, ensureFactionCards } from './cards/index.ts';
import { HEROES } from './heroes.ts';
import { factionVisuals, visualsState } from './visuals.ts';
import {
    CODE_FACTION_IDS,
    FACTION,
    FACTIONS,
    refreshOffered,
    registerFaction,
    unregisterFaction,
    type FactionInfo,
} from './factions.ts';
import { L, pairOf } from './i18n.ts';
import type { Faction } from './types.ts';

/** Texte bilingue d'une fiche. */
export interface FactionTxt {
    fr: string;
    en: string;
}

/** Fiche d'un peuple telle que l'admin l'édite. */
export interface FactionData {
    id: Faction;
    name: FactionTxt;
    desc: FactionTxt;
    tagline: FactionTxt;
    /** Couleur du nom (#rrggbb) et teinte des halos (#rrggbb). */
    color: string;
    glow: string;
    /** Police du nom du peuple et de ses cartes : une police du jeu, ou celle envoyée (fontFile). */
    font: string;
    /** Police envoyée depuis l'admin, « <version>.<format> » (sans elle : la police choisie parmi celles du jeu). */
    fontFile?: string;
    /** Peuple créé dans l'admin : préfixe de ses cartes et de ses cadres (ex. « gn » : gn_soldat, cadre_gn_creature). */
    prefix?: string;
    created?: boolean;
    /** Pas proposé aux joueurs : brouillon (peuple créé pas encore publié) ou peuple retiré du jeu. */
    hidden?: boolean;
    /** Déjà publié au moins une fois (il ne peut alors plus être supprimé). */
    published?: boolean;
    updatedAt?: string;
    by?: string;
}

export type FactionDatas = Partial<Record<Faction, FactionData>>;

/** Polices des peuples déjà livrées avec le jeu (build-web.mjs). */
export const GAME_FONTS = [
    'Cinzel',
    'Metal Mania',
    'Creepster',
    'Uncial Antiqua',
    'Germania One',
    'Pirata One',
    'Mystery Quest',
    'Kavoon',
    'Jolly Lodger',
    'Grenze Gotisch',
];

/** Nom de la police envoyée pour un peuple. */
export const customFontName = (id: string): string => `Peuple ${id}`;
/** Formats de police acceptés. */
export const FONT_FORMATS = ['woff2', 'ttf', 'otf'];
/**
 * Adresse (relative à la page) de la police envoyée pour un peuple.
 * @param file  « <version>.<format> » (champ fontFile de la fiche)
 */
export const customFontUrl = (id: string, file: string): string => {
    const [stamp, ext] = file.split('.');
    return `art/custom/fonts/${id}.${ext}?v=${encodeURIComponent(stamp)}`;
};

/** Peuples du code tels qu'au chargement. */
const ORIGINAL = new Map<Faction, FactionInfo>(
    FACTIONS.filter((f) => CODE_FACTION_IDS.includes(f.id)).map((f) => [f.id, { ...f, hidden: undefined }]),
);

let state: FactionDatas = {};
let version = 0;

/** Numéro de version des fiches (augmente à chaque application : les fils de calcul s'en servent). */
export const factionDataVersion = (): number => version;

/** Fiches appliquées. */
export const factionDataState = (): FactionDatas => state;

const hex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;

/** Fiche d'un peuple tel qu'il est maintenant (pour l'éditer). */
export function factionDataOf(id: Faction): FactionData {
    const own = state[id];
    if (own) return structuredClone(own);
    const f = ORIGINAL.get(id) ?? FACTION[id];

    return {
        id,
        name: pairOf(f.name),
        desc: pairOf(f.desc),
        tagline: pairOf(f.tagline),
        color: f.color,
        glow: hex(f.glow),
        font: f.font,
    };
}

/**
 * Applique un ensemble de fiches : chaque peuple repart de son origine, puis reçoit sa fiche s'il en a une.
 * Les objets FactionInfo gardent leur identité (le jeu les lit partout).
 */
export function applyFactionData(datas: FactionDatas): void {
    const tr = (t: FactionTxt) => L(t.fr, t.en || t.fr);

    // peuples créés qui n'ont plus de fiche : supprimés
    for (const f of [...FACTIONS])
        if (f.created && !datas[f.id]) {
            dropFactionCards(f.id, f.prefix);
            unregisterFaction(f.id);
        }
    // peuples créés (ajoutés s'ils sont nouveaux) et retraits / publications
    for (const d of Object.values(datas)) {
        if (!d) continue;
        registerFaction(d);
        if (d.created && FACTION[d.id]) ensureFactionCards(d.id);
    }

    for (const info of FACTIONS) {
        const d = datas[info.id];
        const original = ORIGINAL.get(info.id);
        if (original) Object.assign(info, original);
        if (d)
            Object.assign(info, {
                name: tr(d.name),
                desc: tr(d.desc),
                tagline: tr(d.tagline),
                color: d.color,
                glow: parseInt(d.glow.slice(1), 16),
                font: d.fontFile ? customFontName(info.id) : d.font,
            });
        info.hidden = !!d?.hidden;
    }
    refreshOffered();
    state = structuredClone(datas);
    version++;
}

/**
 * Charge les polices envoyées (navigateur seulement) : à attendre avant de dessiner des textes avec elles.
 * Une police qui ne se charge pas est ignorée (le texte prend la police de secours).
 */
export async function loadFactionFonts(): Promise<void> {
    if (typeof FontFace === 'undefined') return;
    await Promise.all(
        Object.values(state).map(async (d) => {
            if (!d?.fontFile) return;
            try {
                const face = new FontFace(customFontName(d.id), `url(${customFontUrl(d.id, d.fontFile)})`);
                document.fonts.add(await face.load());
            } catch {
                /* police absente : texte dans la police de secours */
            }
        }),
    );
}

// ---------- vérification d'une fiche envoyée par l'admin ----------

export type FactionCheck = { ok: true; faction: FactionData } | { ok: false; error: string };

/** Vérifie et nettoie une fiche (serveur). Erreurs en français, lisibles par l'admin. */
export function checkFactionData(id: string, input: unknown, previous?: FactionData): FactionCheck {
    try {
        const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
        const created = !ORIGINAL.has(id as Faction);
        if (created) checkNewIdentity(id, String(raw.prefix ?? previous?.prefix ?? ''), previous);
        const color = String(raw.color ?? '');
        const glow = String(raw.glow ?? '');
        if (!/^#[0-9a-f]{6}$/i.test(color) || !/^#[0-9a-f]{6}$/i.test(glow))
            throw new Error('Couleurs : format #rrggbb attendu.');
        const font = String(raw.font ?? '');
        if (!GAME_FONTS.includes(font)) throw new Error('Police inconnue.');

        const faction: FactionData = {
            id: id as Faction,
            name: txt(raw.name, 'Nom', 30),
            desc: txt(raw.desc, 'Description', 200),
            tagline: txt(raw.tagline, 'Accroche', 80),
            color: color.toLowerCase(),
            glow: glow.toLowerCase(),
            font,
        };
        if (typeof raw.fontFile === 'string' && /^[a-z0-9]{1,16}\.(woff2|ttf|otf)$/.test(raw.fontFile))
            faction.fontFile = raw.fontFile;
        if (created) {
            faction.created = true;
            // préfixe fixé à la création (les identifiants des cartes en dépendent)
            faction.prefix = previous?.prefix ?? String(raw.prefix);
        }
        if (raw.hidden === true) faction.hidden = true;
        if (previous?.published || (created && raw.hidden !== true)) faction.published = true;

        return { ok: true, faction };
    } catch (e) {
        return { ok: false, error: (e as Error).message };
    }
}

/** Identifiant et préfixe d'un peuple créé : bien formés et libres (jamais ceux d'un autre peuple ni d'une carte). */
function checkNewIdentity(id: string, prefix: string, previous?: FactionData): void {
    if (!/^[a-z]{3,20}$/.test(id)) throw new Error('Identifiant : 3 à 20 lettres minuscules, sans accent.');
    if (previous) return;
    if (FACTION[id as Faction]) throw new Error('Ce peuple existe déjà.');
    if (!/^[a-z]{1,3}$/.test(prefix)) throw new Error('Préfixe : 1 à 3 lettres minuscules.');
    if (FACTIONS.some((f) => f.prefix === prefix) || prefix === 'x')
        throw new Error(`Le préfixe « ${prefix} » est déjà pris.`);
}

/** Texte bilingue : français obligatoire, anglais facultatif (repris du français par le jeu). */
function txt(value: unknown, label: string, max: number): FactionTxt {
    const t = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
    const fr = String(t.fr ?? '').trim();
    const en = String(t.en ?? '').trim();
    if (!fr) throw new Error(`${label} : le français est obligatoire.`);
    if (fr.length > max || en.length > max) throw new Error(`${label} : ${max} caractères au plus.`);

    return { fr, en };
}

// ---------- publication d'un peuple créé ----------

/** Cartes jouables conseillées pour un peuple créé, dont cartes de base (offertes à tous) : simple avertissement. */
export const MIN_CARDS = 20;
export const MIN_BASIC = 15;

/**
 * Ce qui empêche un peuple créé d'être publié : ses images, sa police propre, un héros disponible d'emblée.
 * Liste vide : il peut être publié.
 *
 * @param d  fiche du peuple
 */
export function publishProblems(d: FactionData): string[] {
    const problems: string[] = [];
    const visuals = visualsState();
    const images = factionVisuals(d.id, d.prefix ?? '').filter((v) => !visuals[v.key]);
    if (images.length) problems.push(`images manquantes (${images.map((v) => v.label).join(', ')})`);
    // un peuple nouveau a sa propre police : jamais celle d'un autre peuple
    if (!d.fontFile) problems.push('police propre au peuple à envoyer');
    if (!HEROES.some((h) => h.faction === d.id)) problems.push('aucun héros disponible d’emblée');

    return problems;
}

/**
 * Avertissements (sans bloquer la publication) : trop peu de cartes pour faire un deck agréable.
 *
 * @param id  identifiant du peuple
 */
export function publishWarnings(id: string): string[] {
    const warnings: string[] = [];
    const cards = CARDS_OF[id as Faction] ?? [];
    if (cards.length < MIN_CARDS) warnings.push(`seulement ${cards.length} cartes jouables (${MIN_CARDS} conseillées)`);
    const basics = cards.filter((c) => c.basic).length;
    if (basics < MIN_BASIC)
        warnings.push(`seulement ${basics} cartes de base, offertes à tous (${MIN_BASIC} conseillées)`);

    return warnings;
}
