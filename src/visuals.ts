// Visuels du jeu remplaçables depuis l'espace admin : emblème de chaque peuple, dos de carte (par peuple et neutre),
// motifs des emplacements marqués (pièges, bénédictions), icônes du jeu, logo, et icône du site et de l'application.
//
// Le serveur garde la liste des visuels remplacés ({ clé: version }) et publie les images sous art/custom/ui/<clé>.webp ;
// le jeu la reçoit avec les cartes modifiées (GET api/cards), avant de charger ses images.

import { FACTION_IDS, FACTIONS } from './factions.ts';
import { GAME_ICONS } from './game-icons.ts';

/** Sorte de visuel : taille conseillée de l'image (celle des images d'origine). */
export interface VisualKind {
    label: string;
    width: number;
    height: number;
}

export const VISUAL_KINDS = {
    embleme: { label: 'Emblème', width: 128, height: 128 },
    dos: { label: 'Dos de carte', width: 360, height: 509 },
    emplacement: { label: 'Emplacement marqué', width: 360, height: 540 },
    portrait: { label: 'Portrait de héros', width: 384, height: 384 },
    avatar: { label: 'Avatar de héros', width: 320, height: 320 },
    // images d'un peuple créé dans l'admin (mêmes tailles que celles des peuples du jeu)
    // cadres à la norme 3:4 : corps de la carte sur les 84 % du centre, marge de 8 % pour les ornements
    cadre_creature: { label: 'Cadre de créature', width: 360, height: 480 },
    cadre_sort: { label: 'Cadre de sort', width: 360, height: 480 },
    cadre_plateau: { label: 'Cadre sur le plateau', width: 360, height: 480 },
    cadre_prisme: { label: 'Cadre prismatique', width: 720, height: 981 },
    cadre_heros: { label: 'Cadre du héros', width: 640, height: 689 },
    carte_peuple: { label: 'Carte du choix du peuple', width: 1080, height: 1620 },
    carte_peuple_l: { label: 'Carte du peuple (paysage)', width: 1920, height: 1080 },
    pack: { label: 'Paquet (boutique)', width: 600, height: 600 },
    // interface du jeu
    icone: { label: 'Icône du jeu', width: 256, height: 256 },
    logo: { label: 'Logo', width: 800, height: 528 },
    icone_site: { label: 'Icône du site et de l’application', width: 512, height: 512 },
    fond: { label: 'Fond (téléphone)', width: 1080, height: 1620 },
    fond_l: { label: 'Fond (ordinateur)', width: 1920, height: 1080 },
    chargement: { label: 'Écran de chargement (téléphone)', width: 1080, height: 1920 },
    connexion: { label: 'Page de connexion', width: 1672, height: 941 },
    // récompenses
    trophee: { label: 'Trophée (PNG transparent)', width: 512, height: 512 },
} satisfies Record<string, VisualKind>;

/** Image d'un peuple créé dans l'admin. */
export interface FactionVisual {
    key: string;
    kind: keyof typeof VISUAL_KINDS;
    label: string;
}

/**
 * Images qu'un peuple créé dans l'admin doit fournir avant d'être publié. Les cadres suivent le gabarit de ceux des
 * Humains (fenêtre de l'illustration et bandeau du nom au même endroit).
 *
 * @param id      identifiant du peuple
 * @param prefix  préfixe de ses cartes
 */
export function factionVisuals(id: string, prefix: string): FactionVisual[] {
    const frame = (kind: 'creature' | 'sort', rarity: string, label: string): FactionVisual => ({
        key: `cadre_${prefix}_${kind}${rarity}`,
        kind: kind === 'creature' ? 'cadre_creature' : 'cadre_sort',
        label,
    });

    return [
        { key: emblemKey(id), kind: 'embleme', label: 'Emblème' },
        { key: backKeyOf(id), kind: 'dos', label: 'Dos de carte' },
        frame('creature', '', 'Créature classique'),
        frame('creature', '_rare', 'Créature rare'),
        frame('creature', '_leg', 'Créature légendaire'),
        frame('sort', '', 'Sort classique'),
        frame('sort', '_rare', 'Sort rare'),
        frame('sort', '_leg', 'Sort légendaire'),
        { key: `cadre_${prefix}_plateau`, kind: 'cadre_plateau', label: 'Cadre sur le plateau' },
        { key: `cadre_prisme_${prefix}`, kind: 'cadre_prisme', label: 'Cadre prismatique' },
        { key: `cadre_heros_${id}`, kind: 'cadre_heros', label: 'Cadre du héros' },
        { key: `carte_${id}`, kind: 'carte_peuple', label: 'Carte du choix (téléphone)' },
        { key: `carte_${id}_l`, kind: 'carte_peuple_l', label: 'Carte du choix (ordinateur)' },
        { key: `pack_${id}`, kind: 'pack', label: 'Paquet' },
    ];
}

/** Sorte d'un visuel remplaçable (les portraits de héros suivent la liste des héros, qui change dans l'admin). */
export function visualKindOf(key: string): keyof typeof VISUAL_KINDS | undefined {
    if (VISUAL_KEYS[key]) return VISUAL_KEYS[key];
    if (/^heros_[a-z][a-z0-9_]*$/.test(key)) return 'portrait';
    if (/^avatar_[a-z][a-z0-9_]*$/.test(key)) return 'avatar';
    if (/^tr_defi_[a-z0-9_]+$/.test(key)) return 'trophee';
    const duel = duelKind(key);
    if (duel) return duel;
    // images propres à un peuple (cadres, carte du choix, paquet…), pour tous les peuples
    for (const f of FACTIONS) for (const v of factionVisuals(f.id, f.prefix)) if (v.key === key) return v.kind;
    return undefined;
}

/** Clé de l'image du trophée gagné par un défi (envoyée depuis l'admin, art/custom/ui/<clé>.webp). */
export const challengeTrophyKey = (id: string): string => `tr_defi_${id}`;

/** Clé d'image du jeu (art/<clé>.webp) de l'emblème d'un peuple. */
export const emblemKey = (faction: string): string => `i_embleme_${faction}`;

/** Clé d'image du jeu du dos de carte d'un peuple (sans peuple : le dos neutre). */
export const backKeyOf = (faction?: string): string => (faction ? `dos_${faction}` : 'dos_carte');

/**
 * Motifs des emplacements marqués (petits objets sur fond transparent, posés sur l'emplacement vide) :
 * clé d'image → nom affiché dans l'admin. Le jeu choisit le motif selon la nature de la marque (scenes/play/marks.ts).
 */
export const MARK_VISUALS: Record<string, string> = {
    emplacement_piege_degats: 'Piège à dégâts',
    emplacement_piege_poison: 'Piège empoisonné',
    emplacement_piege_sommeil: 'Piège de sommeil',
    emplacement_piege_malus: 'Piège de malédiction',
    emplacement_benediction: 'Bénédiction PV / Armure',
    emplacement_benediction_atq: "Bénédiction d'attaque",
    emplacement_benediction_raid: 'Bénédiction de charge',
};

/** Clé du logo du jeu (art/logo.webp). */
export const LOGO_KEY = 'logo';
/**
 * Icône du site et de l'application installée : l'admin envoie une image carrée, et ses déclinaisons en PNG
 * (favicon, écran d'accueil iPhone et Android, voir SITE_ICONS) remplacent celles du jeu.
 */
export const SITE_ICON_KEY = 'icone_site';

/**
 * Fonds et écrans du site, par paire téléphone / ordinateur : clé de l'image → nom affiché et sorte.
 * La version « _l » (paysage) est celle des ordinateurs.
 */
export const SCREEN_VISUALS: Record<string, { label: string; kind: keyof typeof VISUAL_KINDS }> = {
    chargement: { label: 'Chargement · téléphone', kind: 'chargement' },
    chargement_l: { label: 'Chargement · ordinateur', kind: 'fond_l' },
    connexion_l: { label: 'Page de connexion', kind: 'connexion' },
    fond_menu: { label: 'Accueil · téléphone', kind: 'fond' },
    fond_menu_l: { label: 'Accueil · ordinateur', kind: 'fond_l' },
    fond_profil: { label: 'Profil · téléphone', kind: 'fond' },
    fond_profil_l: { label: 'Profil · ordinateur', kind: 'fond_l' },
    fond_campagne: { label: 'Campagnes · téléphone', kind: 'fond' },
    fond_campagne_l: { label: 'Campagnes · ordinateur', kind: 'fond_l' },
    fond_eclipse: { label: 'Éclipse · téléphone', kind: 'fond' },
    fond_eclipse_l: { label: 'Éclipse · ordinateur', kind: 'fond_l' },
    plateau_jour: { label: 'Plateau de jour · téléphone', kind: 'fond' },
    plateau_jour_l: { label: 'Plateau de jour · ordinateur', kind: 'fond_l' },
    plateau_nuit: { label: 'Plateau de nuit · téléphone', kind: 'fond' },
    plateau_nuit_l: { label: 'Plateau de nuit · ordinateur', kind: 'fond_l' },
};

/** Ordre des peuples dans les noms des décors de duel (le même que dans art/generer-decors.mjs). */
export const DUEL_ORDER: string[] = [
    'humains',
    'orcs',
    'squelettes',
    'elfes',
    'nains',
    'demons',
    'fees',
    'sauriens',
    'pirates',
    'dragons',
];

/**
 * Clés des décors d'un affrontement (art/duel_<a>_<b>_<jour|nuit>[_l].webp), le peuple `a` étant le premier dans
 * DUEL_ORDER ; `flip` : il faut retourner l'image pour que le peuple `mine` soit à gauche.
 *
 * @param mine  peuple du joueur
 * @param foe   peuple de l'adversaire
 * @param land  version ordinateur (paysage)
 */
export function duelKeys(mine: string, foe: string, land: boolean): { day: string; night: string; flip: boolean } {
    const flip = DUEL_ORDER.indexOf(mine) > DUEL_ORDER.indexOf(foe);
    const [a, b] = flip ? [foe, mine] : [mine, foe];
    const tail = land ? '_l' : '';
    return { day: `duel_${a}_${b}_jour${tail}`, night: `duel_${a}_${b}_nuit${tail}`, flip };
}

/** Sorte d'un décor de duel d'après sa clé (fond téléphone ou ordinateur), ou undefined. */
function duelKind(key: string): 'fond' | 'fond_l' | undefined {
    const m = /^duel_([a-z]+)_([a-z]+)_(?:jour|nuit)(_l)?$/.exec(key);
    if (!m || !DUEL_ORDER.includes(m[1]) || !DUEL_ORDER.includes(m[2])) return undefined;
    return m[3] ? 'fond_l' : 'fond';
}

/** Toutes les clés remplaçables, et leur sorte. */
export const VISUAL_KEYS: Record<string, keyof typeof VISUAL_KINDS> = Object.fromEntries([
    ...FACTION_IDS.map((f) => [emblemKey(f), 'embleme'] as const),
    ...FACTION_IDS.map((f) => [backKeyOf(f), 'dos'] as const),
    [backKeyOf(), 'dos'] as const,
    ...Object.keys(MARK_VISUALS).map((k) => [k, 'emplacement'] as const),
    ...Object.keys(GAME_ICONS).map((k) => [k, 'icone'] as const),
    [LOGO_KEY, 'logo'] as const,
    [SITE_ICON_KEY, 'icone_site'] as const,
    ...Object.entries(SCREEN_VISUALS).map(([k, v]) => [k, v.kind] as const),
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
        Object.entries(visuals ?? {}).filter(([key, stamp]) => visualKindOf(key) && typeof stamp === 'string'),
    );
}

/** Visuels remplacés (clé → version). */
export function visualsState(): Record<string, string> {
    return current;
}

/**
 * Fichier d'une image du jeu, relatif au dossier art/ : la version envoyée depuis l'admin si elle existe, sinon
 * l'image d'origine marquée de la version du site (les images sont gardées une semaine en cache : sans ce repère, une
 * image d'origine changée par une mise à jour resterait l'ancienne).
 *
 * @param key  clé de l'image (ex. dos_orcs)
 */
export function visualFile(key: string): string {
    const stamp = current[key];
    const site = (globalThis as { CREP_V?: string }).CREP_V;

    return stamp
        ? `custom/ui/${key}.webp?v=${encodeURIComponent(stamp)}`
        : `${key}.webp${site ? `?v=${encodeURIComponent(site)}` : ''}`;
}
