// Campagnes réglées depuis l'espace admin : nouvelles campagnes, ou campagnes du code modifiées (même identifiant).
//
// Une campagne est :
//   - générale (tout héros peut la mener) ou d'un peuple (seuls ses héros) ;
//   - une suite d'étapes : récit avant la bataille (répliques illustrées), un boss réglable (Cœur, Lueur, deck),
//     les derniers mots en cas de victoire ou de défaite, la scène d'après-bataille et une récompense ;
//   - un prologue et un épilogue illustrés, et en option une carte (image) où chaque étape est posée ;
//   - ou bien, comme Crépuscule et Les Éclats, des sous-campagnes (royaumes) ouvertes toutes à la fois, chacune avec sa
//     carte et ses étapes à la suite, puis des étapes finales (le boss) qui s'ouvrent une fois toutes finies.
//
// Tous les textes sont stockés en français et en anglais ({ fr, en }). Les images envoyées depuis l'admin sont rangées
// par le serveur sous art/custom/story/<clé>.webp ; `art` garde leur version (clé → version) pour passer le cache.
//
// Ce fichier est partagé : le serveur valide et applique les campagnes (récompenses, ouverture des étapes), le jeu les
// affiche, l'admin les édite.

import type { Faction } from './types.ts';

/** Texte dans les deux langues. */
export interface Txt {
    fr: string;
    en: string;
}

/** Une réplique ou un paragraphe : qui parle (identifiant de héros, ou « narrateur »), le texte, l'illustration. */
export interface LineDef {
    who: string;
    text: Txt;
    /** clé d'image (envoyée depuis l'admin, ou image du jeu déjà existante) */
    img?: string;
    /** réplique du héros du joueur (portrait de son côté) */
    me?: boolean;
    /** titre de la page du livre (sinon celui de la partie racontée) */
    title?: Txt;
    /** chroniqueur : le conteur ne lit pas ce paragraphe */
    mute?: boolean;
}

/** Récompense de la 1re victoire d'une étape. */
export interface RewardDef {
    gems?: number;
    /** paquet du peuple de la campagne (campagnes de peuple seulement) */
    pack?: boolean;
    /** carte offerte (identifiant) */
    card?: string;
    /** le titre de la campagne (titleReward) */
    title?: boolean;
    /** nombre de paquets (du peuple de la sous-campagne ; « pack » vaut 1) */
    packs?: number;
    /** paquets mystère plutôt que ceux du peuple */
    mystery?: boolean;
    /** héros verrouillés que la 1re victoire débloque (identifiants) */
    heroes?: string[];
}

/** Duel d'ouverture (campagnes à sous-campagnes) : pique du boss, réponse du héros du joueur, riposte du boss. */
export interface TauntDef {
    open: Txt;
    /** réponse du héros du joueur à ce boss, selon son peuple (peuple absent : pas de réponse) */
    replies?: Partial<Record<Faction, Txt>>;
    back: Txt;
}

/** Une étape : un combat contre un boss, entouré de son récit. */
export interface ChapterDef {
    /** identifiant stable (progression des joueurs) : ne change jamais, même si l'étape est déplacée */
    id: string;
    title: Txt;
    /** enjeu, en une phrase */
    pitch: Txt;
    /** récit de l'étape (page du livre) */
    tale: Txt;
    /** illustration de l'étape */
    img?: string;
    /** grandes campagnes : illustration de la page des répliques du combat dans le livre (absent : celle du récit d'avant) */
    battleImg?: string;
    /** boss : héros adverse */
    foe: string;
    /** Cœur du boss (PV) ; absent : Cœur normal */
    heart?: number;
    /** Lueur maximum en plus pour le boss */
    mana?: number;
    /** Cœur du joueur pour cette étape (malus ou bonus) ; absent : Cœur normal */
    playerHeart?: number;
    /** Lueur maximum en plus (ou en moins) pour le joueur */
    playerMana?: number;
    /** deck du boss (identifiants de cartes, taille d'un deck) ; absent : deck habituel de ce héros */
    deck?: string[];
    /** récit avant la bataille */
    before: LineDef[];
    /** derniers mots quand le joueur gagne */
    win: LineDef;
    /** derniers mots quand le joueur perd */
    lose: LineDef;
    /** grandes campagnes : réponse du héros du joueur au dernier mot du boss vaincu, selon son peuple (absent : au hasard) */
    winReplies?: Partial<Record<Faction, Txt>>;
    /** grandes campagnes : réponse du héros du joueur au dernier mot du boss vainqueur, selon son peuple (absent : au hasard) */
    loseReplies?: Partial<Record<Faction, Txt>>;
    /** récit après la bataille (gagnée) */
    after: LineDef[];
    reward: RewardDef;
    /** trophée montré à la victoire (clé d'image) */
    trophy?: string;
    /** place sur la carte de la campagne (0 à 1, depuis le coin haut gauche) */
    pos?: { x: number; y: number };
    /** place sur la carte en hauteur (téléphone tenu droit) ; absente : celle de la carte paysage */
    posTall?: { x: number; y: number };
    /** difficulté en quelques mots (fiche du boss) */
    note?: Txt;
    /** pique et riposte du boss au début du combat (la réponse du joueur vient de `replies`) */
    taunt?: TauntDef;
}

/** Sous-campagne : un royaume avec sa carte et ses étapes, jouées dans l'ordre. */
export interface PartDef {
    /** identifiant stable (progression des joueurs) */
    id: string;
    /** peuple du royaume (emblème, paquets offerts) */
    faction: Faction | null;
    title: Txt;
    /** carte du royaume (en paysage, l'image « <clé>_l » la remplace si elle existe) */
    map?: string;
    /** récit de la fin du royaume (tous ses boss vaincus) */
    freed?: LineDef[];
    /** récit d'arrivée, à la 1re visite */
    arrival: LineDef[];
    chapters: ChapterDef[];
}

export interface CampaignDef {
    id: string;
    /**
     * Version « x.y ». x : version des données du code (src/campagnes/) ; y : retouches faites dans l'admin.
     * Une retouche de l'admin s'applique tant que le code reste à la même version x ; si le code passe à x + 1,
     * c'est lui qui gagne (la retouche est alors « dépassée »).
     */
    version: number;
    /** retouches faites dans l'admin sur cette version (0 ou absent : telle que dans le code) */
    patch?: number;
    /** peuple imposé ; null : campagne générale */
    faction: Faction | null;
    title: Txt;
    pitch: Txt;
    /** titre gagné en finissant la campagne */
    titleReward: Txt;
    /** carte de la campagne (image où les étapes sont posées) */
    map?: string;
    /** carte en hauteur (téléphone tenu droit) ; absente : la carte paysage, recadrée au centre */
    mapTall?: string;
    /** héros jouables (sinon tous ceux du peuple, ou tous pour une campagne générale) */
    heroes?: string[];
    /** héros cachés débloqués en finissant la campagne */
    unlocks?: string[];
    /** couverture du livre (sinon couv_hist_<id>) et hauteur du cadrage (0 haut, 1 bas) */
    cover?: string;
    /**
     * Sons des textes, envoyés depuis l'admin : « langue:empreinte du texte » (narration-key.ts) → fichier servi sous
     * art/custom/voix/. Rattachés au texte exact : un texte modifié perd son son (rien de faux n'est joué).
     */
    voices?: Record<string, string>;
    coverFocus?: number;
    intro: LineDef[];
    /** sous-campagnes (royaumes) ; avec elles, `chapters` reste vide et `finale` clôt la campagne */
    parts?: PartDef[];
    /** récit quand les étapes finales s'ouvrent (toutes les sous-campagnes finies) */
    reveal?: LineDef[];
    /** étapes finales (le boss), après toutes les sous-campagnes */
    finale?: ChapterDef[];
    chapters: ChapterDef[];
    epilogue: LineDef[];
    /** images envoyées depuis l'admin : clé → version */
    art: Record<string, string>;
    /** campagne cachée aux joueurs (brouillon) */
    hidden?: boolean;
    updatedAt?: string;
    by?: string;
}

/** Préfixe des clés d'images envoyées depuis l'admin. */
export const STORY_ART_DIR = 'custom/story/';

/** Identifiant valable (campagne, étape, image) : lettres minuscules, chiffres, « _ ». */
export const isSlug = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9_]{1,60}$/.test(value);

/** Images envoyées depuis l'admin, toutes campagnes confondues : clé → version. */
let storyArt: Record<string, string> = {};

/** Retient les images des campagnes de l'admin. */
export function setStoryArt(defs: CampaignDef[]): void {
    storyArt = Object.assign({}, ...defs.map((def) => def.art ?? {}));
}

/** L'image a-t-elle été envoyée depuis l'admin ? */
export const isStoryArt = (key: string): boolean => !!storyArt[key];

/**
 * Fichier d'une image de campagne, relatif au dossier art/ : l'image envoyée depuis l'admin si elle existe.
 *
 * @param key  clé de l'image
 * @param v    version du jeu (pour les images d'origine)
 */
export function storyArtFile(key: string, v?: string): string {
    const stamp = storyArt[key];

    return stamp ? `${STORY_ART_DIR}${key}.webp?v=${encodeURIComponent(stamp)}` : `${key}.webp${v ? `?v=${v}` : ''}`;
}

/** Toutes les étapes d'une campagne : celles d'une histoire, ou celles des royaumes puis les étapes finales. */
export const stepsOf = (def: Pick<CampaignDef, 'chapters' | 'parts' | 'finale'>): ChapterDef[] => [
    ...(def.chapters ?? []),
    ...(def.parts ?? []).flatMap((part) => part.chapters),
    ...(def.finale ?? []),
];
