// Cartes modifiées dans l'espace admin, appliquées par-dessus les définitions de src/cards/*.ts.
//
// Les modifications vivent sur le serveur (DATA_DIR/cards/overrides.json) et sont appliquées :
//   - par le serveur au démarrage et à chaque enregistrement (moteur des parties en ligne et contre l'ordinateur) ;
//   - par les fils de calcul de l'ordinateur, avant chaque coup (services/bot-brain.mjs) ;
//   - par le jeu au chargement de la page (src/game/card-overrides.ts), avant que Phaser ne démarre.
//
// Chaque carte garde une copie de sa définition d'origine : appliquer un nouvel ensemble de modifications repart
// toujours de l'origine, et retirer une modification rend la carte telle qu'elle était dans le code.

import type { Card, Effect, Faction, Figure, Grow, Keyword, Rarity, Scaling, SpellTarget, Weapon } from '../types.ts';
import { ALL_FACTION_IDS, FACTION } from '../factions.ts';
import { EN } from '../i18n.ts';
import { CONFIG } from '../config.ts';
import { buildText, effectText } from './helpers.ts';
import { ALL_CARDS, CARD_BY_ID, CARDS_OF } from './index.ts';
import { EDITIONS, editionOf, rarityOf, setEdition, setRarity, type Edition } from './rarity.ts';
import { codeVersion } from './versions.ts';

/**
 * Ce que l'admin peut changer sur une carte. Un champ absent garde la valeur du code.
 * `art` : version de l'illustration envoyée depuis l'admin (sans elle, l'illustration d'origine).
 */
export interface CardOverride {
    name?: string;
    nameEn?: string;
    faction?: Faction;
    kind?: 'creature' | 'spell';
    rarity?: Rarity;
    /** Édition d'une légendaire : standard, pleine illustration, d'or ou prismatique. */
    edition?: Edition;
    collectible?: boolean;
    cost?: number;
    atk?: number;
    hp?: number;
    keywords?: Keyword[];
    tags?: string[];
    scaling?: Scaling[];
    onPlay?: Effect[];
    onDeath?: Effect[];
    grow?: Grow[];
    sleeps?: 'day' | 'night' | null;
    weapon?: Weapon | null;
    figures?: Figure[];
    target?: SpellTarget;
    /** Texte de règle écrit à la main (remplace le texte calculé d'après les effets). */
    text?: string;
    textEn?: string;
    art?: string;
    /** Cadrage de l'illustration dans la fenêtre de la carte (sans lui, le cadrage habituel du jeu). */
    crop?: ArtCrop;
    /** Carte créée dans l'espace admin (sinon : carte du code). */
    created?: boolean;
    /** Carte de base : offerte en 2 exemplaires à chaque joueur. */
    basic?: boolean;
    /** Carte exclusive : jamais en pack ni en légendaire offerte (seulement en récompense de campagne ou de défi). */
    exclusive?: boolean;
    /** Carte désactivée : absente du jeu pour les joueurs (rien n'est effacé, elle revient si on la réactive). */
    disabled?: boolean;
    /**
     * Version « x.y » de la retouche (même règle que les campagnes) : x = version du code de la carte sur laquelle la
     * retouche a été faite (src/cards/versions.ts), y = retouches de l'admin sur cette version. Si le code passe en
     * x + 1, la retouche est « dépassée » : les règles du code gagnent, seuls nom, illustration et réglages
     * d'affichage de la retouche restent.
     */
    version?: number;
    patch?: number;
    /** Dernière modification : date ISO et pseudo de l'admin. */
    updatedAt?: string;
    by?: string;
}

export type CardOverrides = Record<string, CardOverride>;

/**
 * Cadrage d'une illustration. L'image couvre la fenêtre de la carte (comme `object-fit: cover`), agrandie de `zoom` ;
 * `x` et `y` (0 à 1) disent où se place la partie gardée dans ce qui dépasse : 0 = bord gauche / haut, 1 = droit / bas.
 */
export interface ArtCrop {
    x: number;
    y: number;
    zoom: number;
}

/** Cadrage du jeu quand l'admin n'en a pas choisi : centré en largeur, un peu au-dessus du milieu en hauteur. */
export const DEFAULT_CROP: ArtCrop = { x: 0.5, y: 0.3, zoom: 1 };

/** Agrandissement permis. */
export const ZOOM_LIMITS = [1, 4] as const;

// ---------- listes de valeurs permises ----------

export const KEYWORDS: readonly Keyword[] = ['raid', 'venin', 'perforant', 'armure', 'rempart'];
export const RARITIES: readonly Rarity[] = ['commune', 'rare', 'legendaire'];
export const WEAPONS: readonly Weapon[] = ['lame', 'hache', 'lance', 'contondant', 'mains', 'crocs', 'griffes'];
export const TARGETS: readonly SpellTarget[] = ['none', 'enemy', 'ally', 'enemySlot', 'allySlot'];

/** Bornes des valeurs chiffrées. Coût : jamais plus que la Lueur maximum (sinon la carte ne se joue jamais). */
export const LIMITS = { cost: [0, CONFIG.MAX_MANA], atk: [0, 99], hp: [0, 99] } as const;

const NAME_MAX = 60;
const TEXT_MAX = 400;
const TAG_MAX = 12;

/** Champs recopiés tels quels de la modification vers la carte. */
const PLAIN_FIELDS = [
    'faction',
    'kind',
    'collectible',
    'cost',
    'atk',
    'hp',
    'keywords',
    'tags',
    'scaling',
    'onPlay',
    'onDeath',
    'grow',
    'figures',
    'target',
    'basic',
    'exclusive',
] as const;

// ---------- état ----------

interface Original {
    card: Card;
    rarity: Rarity;
    edition: Edition;
    /** La carte figurait-elle dans la liste jouable de son peuple (CARDS_OF) ? */
    listed: boolean;
}

/** Champs de règles : ignorés quand la retouche est dépassée par une nouvelle version du code de la carte. */
export const RULE_FIELDS: ReadonlySet<string> = new Set<keyof CardOverride>([
    'faction',
    'kind',
    'rarity',
    'cost',
    'atk',
    'hp',
    'keywords',
    'scaling',
    'onPlay',
    'onDeath',
    'grow',
    'sleeps',
    'weapon',
    'target',
    'text',
    'textEn',
]);

/**
 * La retouche est-elle dépassée : faite sur une version du code de la carte plus ancienne que l'actuelle ?
 * Une carte créée dans l'admin n'a pas de code : jamais dépassée.
 *
 * @param id
 * @param override
 */
export function isOutdated(id: string, override: CardOverride | undefined): boolean {
    if (!override || override.created || override.version === undefined) return false;
    return codeVersion(id) > override.version;
}

/**
 * Version « x.y » affichée d'une carte : celle de sa retouche si elle s'applique, sinon celle du code (« x.0 »).
 *
 * @param id
 * @param override
 */
export function versionLabel(id: string, override: CardOverride | undefined): string {
    if (override && !isOutdated(id, override)) return `v${override.version ?? codeVersion(id)}.${override.patch ?? 0}`;
    return `v${override?.created ? 1 : codeVersion(id)}.0`;
}

/**
 * Version d'une nouvelle retouche : même x que la précédente → y + 1 ; nouvelle version du code → x.1.
 *
 * @param id
 * @param previous retouche enregistrée avant
 */
export function nextVersion(id: string, previous: CardOverride | undefined): { version: number; patch: number } {
    const version = previous?.created ? 1 : codeVersion(id);
    const patch = previous && previous.version === version ? (previous.patch ?? 0) + 1 : 1;
    return { version, patch };
}

/**
 * Retouche réellement appliquée : sans ses champs de règles si elle est dépassée.
 *
 * @param id
 * @param override
 */
function effective(id: string, override: CardOverride): CardOverride {
    if (!isOutdated(id, override)) return override;
    return Object.fromEntries(Object.entries(override).filter(([k]) => !RULE_FIELDS.has(k))) as CardOverride;
}

/** Définitions d'origine des cartes déjà modifiées au moins une fois. */
const originals = new Map<string, Original>();

let current: CardOverrides = {};
let version = 0;

/** Modifications appliquées et leur numéro de version (augmente à chaque application). */
export function cardOverridesState(): { version: number; overrides: CardOverrides } {
    return { version, overrides: current };
}

/**
 * Applique un ensemble complet de modifications : les cartes modifiées auparavant reviennent d'abord à leur
 * définition d'origine. Les identifiants inconnus sont ignorés.
 *
 * @param overrides  identifiant de carte → modification
 */
export function applyCardOverrides(overrides: CardOverrides): void {
    for (const id of originals.keys()) {
        restore(id);
    }
    // cartes créées dans l'admin qui n'ont plus de fiche (ou plus de peuple) : retirées du jeu
    for (const id of [...CREATED]) {
        const o = overrides?.[id];
        if (!o?.created || !FACTION[o.faction as Faction]) forget(id);
    }

    for (const [id, override] of Object.entries(overrides ?? {})) {
        if (!CARD_BY_ID[id] && override.created && FACTION[override.faction as Faction]) {
            createBlank(id, override.faction as Faction);
        }
        if (CARD_BY_ID[id]) {
            applyOne(CARD_BY_ID[id], effective(id, override));
        }
    }

    current = overrides ?? {};
    version++;
}

/**
 * Définition d'origine d'une carte (celle du code), qu'elle ait été modifiée ou non.
 *
 * @param id
 */
export function originalCard(id: string): { card: Card; rarity: Rarity; edition: Edition } | null {
    const saved = originals.get(id);
    if (saved) {
        return { card: saved.card, rarity: saved.rarity, edition: saved.edition };
    }

    const card = CARD_BY_ID[id];

    return card ? { card, rarity: rarityOf(id), edition: editionOf(id) } : null;
}

/**
 * Adresse de l'illustration envoyée depuis l'admin, relative au dossier art/ (null : illustration d'origine).
 *
 * @param id
 * @param small  version réduite pour téléphone
 */
export function customArtPath(id: string, small = false): string | null {
    const stamp = current[id]?.art;
    if (!stamp) {
        return null;
    }

    return `custom/${small ? 'm/' : ''}${id}.webp?v=${encodeURIComponent(stamp)}`;
}

/**
 * Cadrage choisi dans l'admin pour l'illustration d'une carte (null : cadrage habituel du jeu).
 *
 * @param id
 */
export function artCrop(id: string): ArtCrop | null {
    return current[id]?.crop ?? null;
}

/**
 * Partie de l'image gardée pour une fenêtre de proportions `ratio` (largeur / hauteur), en pixels de l'image.
 * Même calcul dans le jeu et dans l'aperçu de l'admin.
 *
 * @param width   largeur de l'image
 * @param height  hauteur de l'image
 * @param ratio   largeur / hauteur de la fenêtre
 * @param crop    cadrage
 */
export function cropRect(width: number, height: number, ratio: number, crop: ArtCrop) {
    const coverW = Math.min(width, height * ratio),
        coverH = coverW / ratio;
    const w = coverW / crop.zoom,
        h = coverH / crop.zoom;

    return { left: (width - w) * crop.x, top: (height - h) * crop.y, width: w, height: h };
}

// ---------- application ----------

/**
 * Applique une modification à une carte (après avoir gardé sa définition d'origine).
 *
 * @param card
 * @param override
 */
function applyOne(card: Card, override: CardOverride): void {
    remember(card);
    unlist(card);

    for (const field of PLAIN_FIELDS) {
        if (override[field] !== undefined) {
            (card as unknown as Record<string, unknown>)[field] = structuredClone(override[field]);
        }
    }

    setOptional(card, 'sleeps', override.sleeps);
    setOptional(card, 'weapon', override.weapon);

    // carte créée dans l'admin à qui il manque un des deux noms : l'autre (jamais son identifiant)
    const [own, other] = EN ? [override.nameEn, override.name] : [override.name, override.nameEn];
    const name = own ?? (override.created ? other : undefined);
    if (name) {
        card.name = name;
    }

    if (override.rarity) {
        setRarity(card.id, override.rarity);
        card.rarity = override.rarity;
    }
    if (override.edition) {
        setEdition(card.id, override.edition);
    }

    const custom = EN ? (override.textEn ?? override.text) : override.text;
    card.customText = custom || undefined;
    card.text = custom || buildText(card);

    // désactivée : plus jouable en deck, donc hors de la collection, des packs et des decks
    if (override.disabled) {
        card.disabled = true;
        card.collectible = false;
    }

    list(card);
}

/** Cartes créées dans l'admin, présentes dans le jeu. */
const CREATED = new Set<string>();

/** La carte a-t-elle été créée dans l'admin ? */
export const isCreatedCard = (id: string): boolean => CREATED.has(id);

/** Carte vierge d'un peuple (la fiche de l'admin la remplit ensuite). */
function createBlank(id: string, faction: Faction): void {
    const card: Card = {
        id,
        name: id,
        faction,
        kind: 'creature',
        collectible: true,
        cost: 1,
        atk: 1,
        hp: 1,
        tags: [],
        keywords: [],
        scaling: [],
        onPlay: [],
        onDeath: [],
        grow: [],
        target: 'none',
        text: '',
    };
    ALL_CARDS.push(card);
    CARD_BY_ID[id] = card;
    CREATED.add(id);
}

/** Retire du jeu une carte créée dans l'admin. */
function forget(id: string): void {
    const card = CARD_BY_ID[id];
    CREATED.delete(id);
    originals.delete(id);
    if (!card) return;
    unlist(card);
    ALL_CARDS.splice(ALL_CARDS.indexOf(card), 1);
    delete CARD_BY_ID[id];
}

/**
 * Remet une carte dans son état d'origine.
 *
 * @param id
 */
function restore(id: string): void {
    const saved = originals.get(id);
    const card = CARD_BY_ID[id];
    if (!saved || !card) {
        return;
    }

    unlist(card);

    for (const key of Object.keys(card)) {
        delete (card as unknown as Record<string, unknown>)[key];
    }
    Object.assign(card, structuredClone(saved.card));
    setRarity(id, saved.rarity);
    setEdition(id, saved.edition);

    if (saved.listed) {
        CARDS_OF[card.faction]?.push(card);
    }
}

/** Garde la définition d'origine d'une carte, la première fois qu'elle est modifiée. */
function remember(card: Card): void {
    if (originals.has(card.id)) {
        return;
    }

    originals.set(card.id, {
        card: structuredClone(card),
        rarity: rarityOf(card.id),
        edition: editionOf(card.id),
        listed: CARDS_OF[card.faction]?.includes(card) ?? false,
    });
}

/** Retire la carte de toutes les listes jouables des peuples. */
function unlist(card: Card): void {
    for (const faction of ALL_FACTION_IDS) {
        const cards = CARDS_OF[faction] ?? [];
        const index = cards.indexOf(card);

        if (index >= 0) {
            cards.splice(index, 1);
        }
    }
}

/** Remet la carte dans la liste jouable de son peuple si elle peut entrer dans un deck. */
function list(card: Card): void {
    const cards = CARDS_OF[card.faction];

    if (card.collectible && cards && !cards.includes(card)) {
        cards.push(card);
    }
}

/**
 * Champ facultatif : `null` le retire, `undefined` le laisse tel quel, une valeur le remplace.
 */
function setOptional(card: Card, field: 'sleeps' | 'weapon', value: string | null | undefined): void {
    if (value === null) {
        delete card[field];
    } else if (value !== undefined) {
        (card as unknown as Record<string, unknown>)[field] = value;
    }
}

// ---------- vérification d'une modification envoyée par l'admin ----------

export type CheckResult = { ok: true; override: CardOverride } | { ok: false; error: string };

/**
 * Vérifie et nettoie une modification envoyée par l'admin. Seuls les champs connus sont gardés ;
 * les champs vides (chaîne vide) sont retirés (la carte reprend la valeur du code).
 *
 * @param id     carte visée
 * @param input  modification brute (JSON)
 */
export function checkOverride(id: string, input: unknown): CheckResult {
    const base = originalCard(id);
    if (!base) {
        return { ok: false, error: 'Carte inconnue.' };
    }
    if (!input || typeof input !== 'object') {
        return { ok: false, error: 'Modification illisible.' };
    }

    const raw = input as Record<string, unknown>;
    const out: CardOverride = {};

    try {
        readTexts(raw, out);
        readChoices(raw, out);
        readNumbers(raw, out);
        readLists(raw, out);
        readEffects(raw, out);
    } catch (error) {
        return { ok: false, error: (error as Error).message };
    }

    if (typeof raw.art === 'string' && raw.art) {
        out.art = raw.art.slice(0, 40);
    }
    if (raw.crop !== undefined && raw.crop !== null) {
        const crop = readCrop(raw.crop);
        if (!crop) {
            return { ok: false, error: 'Cadrage illisible : x et y de 0 à 1, zoom de 1 à 4.' };
        }
        out.crop = crop;
    }

    const problem = textProblem({ ...base.card, ...out } as Card);

    return problem ? { ok: false, error: problem } : { ok: true, override: out };
}

/** Cadrage reçu : trois nombres dans leurs bornes, arrondis (null s'il est illisible). */
function readCrop(input: unknown): ArtCrop | null {
    const raw = input as Record<string, unknown>;
    const x = Number(raw?.x),
        y = Number(raw?.y),
        zoom = Number(raw?.zoom);
    const inside = (v: number, min: number, max: number) => Number.isFinite(v) && v >= min && v <= max;

    if (!inside(x, 0, 1) || !inside(y, 0, 1) || !inside(zoom, ZOOM_LIMITS[0], ZOOM_LIMITS[1])) {
        return null;
    }

    const round = (v: number) => Math.round(v * 1000) / 1000;

    return { x: round(x), y: round(y), zoom: round(zoom) };
}

/** Noms et textes : chaînes nettoyées, longueur bornée. */
function readTexts(raw: Record<string, unknown>, out: CardOverride): void {
    const text = (key: 'name' | 'nameEn' | 'text' | 'textEn', max: number) => {
        if (raw[key] === undefined || raw[key] === null || raw[key] === '') {
            return;
        }
        if (typeof raw[key] !== 'string') {
            throw new Error(`Champ « ${key} » : texte attendu.`);
        }

        const clean = (raw[key] as string).replace(/\r/g, '').trim().slice(0, max);
        if (clean) {
            out[key] = clean;
        }
    };

    text('name', NAME_MAX);
    text('nameEn', NAME_MAX);
    text('text', TEXT_MAX);
    text('textEn', TEXT_MAX);
}

/** Champs à choix fermé : peuple, type, rareté, cible, arme, sommeil, jouable. */
function readChoices(raw: Record<string, unknown>, out: CardOverride): void {
    const pick = <T>(key: string, allowed: readonly T[], label: string): T | undefined => {
        if (raw[key] === undefined || raw[key] === '') {
            return undefined;
        }
        if (!allowed.includes(raw[key] as T)) {
            throw new Error(`${label} inconnu(e) : ${String(raw[key])}.`);
        }

        return raw[key] as T;
    };

    out.faction = pick('faction', ALL_FACTION_IDS, 'Peuple');
    out.kind = pick('kind', ['creature', 'spell'] as const, 'Type');
    out.rarity = pick('rarity', RARITIES, 'Rareté');
    out.edition = pick('edition', EDITIONS, 'Édition');
    out.target = pick('target', TARGETS, 'Cible');

    if (raw.weapon !== undefined) {
        out.weapon = raw.weapon === null || raw.weapon === '' ? null : pick('weapon', WEAPONS, 'Arme');
    }
    if (raw.sleeps !== undefined) {
        out.sleeps =
            raw.sleeps === null || raw.sleeps === '' ? null : pick('sleeps', ['day', 'night'] as const, 'Sommeil');
    }
    if (typeof raw.collectible === 'boolean') {
        out.collectible = raw.collectible;
    }
    if (typeof raw.basic === 'boolean') {
        out.basic = raw.basic;
    }
    if (typeof raw.exclusive === 'boolean') {
        out.exclusive = raw.exclusive;
    }
    if (raw.disabled === true) {
        out.disabled = true;
    }

    dropUndefined(out);
}

/** Coût, attaque, points de vie : entiers bornés. */
function readNumbers(raw: Record<string, unknown>, out: CardOverride): void {
    for (const key of ['cost', 'atk', 'hp'] as const) {
        if (raw[key] === undefined || raw[key] === '' || raw[key] === null) {
            continue;
        }

        const value = Number(raw[key]);
        const [min, max] = LIMITS[key];

        if (!Number.isInteger(value) || value < min || value > max) {
            throw new Error(`« ${key} » : nombre entier de ${min} à ${max} attendu.`);
        }

        out[key] = value;
    }
}

/** Mots-clés, types de créature (tags) et personnages de l'illustration. */
function readLists(raw: Record<string, unknown>, out: CardOverride): void {
    if (raw.keywords !== undefined) {
        out.keywords = arrayOf(raw.keywords, 'keywords').map((k) => {
            if (!KEYWORDS.includes(k as Keyword)) {
                throw new Error(`Mot-clé inconnu : ${String(k)}.`);
            }
            return k as Keyword;
        });
    }

    if (raw.tags !== undefined) {
        out.tags = arrayOf(raw.tags, 'tags')
            .map((tag) => String(tag).trim().toLowerCase().slice(0, 30))
            .filter(Boolean)
            .slice(0, TAG_MAX);
    }

    if (raw.figures !== undefined) {
        out.figures = arrayOf(raw.figures, 'figures').map((figure) => {
            const f = figure as Figure;
            if (!f || typeof f.kind !== 'string') {
                throw new Error('Personnages : chaque entrée doit avoir un « kind ».');
            }
            return f.n ? { kind: f.kind, n: Math.max(1, Math.round(Number(f.n)) || 1) } : { kind: f.kind };
        });
    }
}

/** Effets (à l'entrée, à la mort), bonus et croissance : listes d'objets, nombres finis. */
function readEffects(raw: Record<string, unknown>, out: CardOverride): void {
    for (const key of ['onPlay', 'onDeath', 'scaling', 'grow'] as const) {
        if (raw[key] === undefined) {
            continue;
        }

        const list = arrayOf(raw[key], key);
        for (const item of list) {
            checkPlainObject(item, key);
        }

        (out as Record<string, unknown>)[key] = structuredClone(list);
    }
}

/** Une liste, sinon une erreur qui nomme le champ. */
function arrayOf(value: unknown, field: string): unknown[] {
    if (!Array.isArray(value)) {
        throw new Error(`« ${field} » : liste attendue.`);
    }
    if (value.length > 20) {
        throw new Error(`« ${field} » : 20 éléments au plus.`);
    }

    return value;
}

/** Un objet simple dont les nombres sont finis (pas de fonction, pas de NaN). */
function checkPlainObject(item: unknown, field: string): void {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
        throw new Error(`« ${field} » : chaque élément doit être un objet.`);
    }

    for (const value of Object.values(item)) {
        if (typeof value === 'number' && !Number.isFinite(value)) {
            throw new Error(`« ${field} » : nombre invalide.`);
        }
        if (value && typeof value === 'object') {
            checkPlainObject(value, field);
        }
    }
}

/**
 * Le texte calculé de la carte révèle-t-il un effet inconnu ? (un type d'effet mal écrit donne « undefined »)
 *
 * @param card  carte avec la modification appliquée
 * @returns un message d'erreur, ou null si tout va bien
 */
function textProblem(card: Card): string | null {
    try {
        for (const effect of [...card.onPlay, ...card.onDeath]) {
            const line = effectText(effect);

            if (typeof line !== 'string' || !line.trim() || /undefined|NaN/.test(line)) {
                return `Effet inconnu ou incomplet : ${JSON.stringify(effect)}.`;
            }
        }

        const text = buildText(card);

        return /undefined|NaN/.test(text) ? `Effet inconnu ou incomplet : « ${text} ».` : null;
    } catch (error) {
        return `Effet illisible : ${(error as Error).message}.`;
    }
}

/** Retire les clés dont la valeur est undefined. */
function dropUndefined(out: CardOverride): void {
    for (const key of Object.keys(out) as (keyof CardOverride)[]) {
        if (out[key] === undefined) {
            delete out[key];
        }
    }
}

/** Toutes les cartes du jeu (pour les listes de l'admin). */
export function allCards(): readonly Card[] {
    return ALL_CARDS;
}
