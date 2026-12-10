// Défis modifiés ou créés dans l'espace admin, appliqués par-dessus src/challenges.ts et src/challenge-decks.ts.
//
// Un défi est rangé à sa place « <peuple>_<difficulté> » (0 normal, 1 moyen, 2 dur) : le moyen s'ouvre une fois le
// normal du même peuple gagné, le dur une fois le moyen gagné. Un défi désactivé disparaît pour les joueurs (comme s'il
// n'existait pas) et n'empêche plus d'ouvrir le suivant. Rien n'est effacé : les victoires déjà notées restent.
//
// Les fiches vivent sur le serveur (DATA_DIR/cards/challenges.json) et arrivent avec les cartes modifiées
// (GET api/cards), avant que Phaser ne démarre.

import { CARD_BY_ID } from './cards/index.ts';
import { DEFIS } from './cards/defis.ts';
import { CHALLENGE_DECKS } from './challenge-decks.ts';
import { CHALLENGES, CHALLENGE_BY_ID, MIN_HEART, type ChallengeDef, type Diff } from './challenges.ts';
import { FACTION } from './factions.ts';
import { HERO_BY_ID } from './heroes.ts';
import { L, pairOf } from './i18n.ts';
import type { Faction } from './types.ts';
import { CONFIG } from './config.ts';
import { challengeTrophyKey } from './visuals.ts';

/** Texte bilingue d'une fiche. */
export interface ChallengeTxt {
    fr: string;
    en: string;
}

/** Fiche d'un défi telle que l'admin l'édite. */
export interface ChallengeData {
    id: string;
    faction: Faction;
    diff: Diff;
    title: ChallengeTxt;
    desc: ChallengeTxt;
    /** Héros adverse (son deck de campagne est repris tel quel). */
    foe: string;
    /** Héros imposé au joueur, et son deck (30 cartes du peuple). */
    hero: string;
    cards: string[];
    /** Cœur de l'adversaire. */
    heart: number;
    /** Lueur max de l'adversaire, en plus (+) ou en moins (−). */
    mana: number;
    /** Pas de sorts dans le thème (indication affichée). */
    noSpells?: boolean;
    /** identifiant du défi qu'il faut avoir gagné pour débloquer celui-ci (vide : ouvert d'emblée) */
    after?: string;
    /** Récompense de la 1re victoire (absente : celle de la difficulté, voir defaultReward). */
    reward?: ChallengeRewardData;
    /** Anciennes fiches (avant les récompenses réglables) : carte et titre d'un défi dur. Lus, plus écrits. */
    rewardCard?: string;
    rewardTitle?: ChallengeTxt;
    /** Désactivé : absent du jeu pour les joueurs. */
    disabled?: boolean;
    /** Créé dans l'admin (sinon : défi du code). */
    created?: boolean;
    updatedAt?: string;
    by?: string;
}

export type ChallengeDatas = Record<string, ChallengeData>;

/** Récompense réglée dans l'admin ; chaîne vide = rien de ce genre. */
export interface ChallengeRewardData {
    /** Gemmes données. */
    gems: number;
    /** Peuple du pack offert, ou ''. */
    pack: string;
    /** Carte donnée, ou ''. */
    card: string;
    /** Titre de profil gagné ({ fr: '' } : aucun). */
    title: ChallengeTxt;
    /** Trophée donné (image tr_defi_<id>, envoyée dans l'éditeur du défi). */
    trophy?: boolean;
}

/** Récompense telle que le jeu la donne. */
export interface ChallengeReward {
    gems: number;
    pack: Faction | null;
    card: string | null;
    title: string | null;
    /** clé de l'image du trophée, ou null (absent : récompense sans trophée, ex. chapitre d'histoire) */
    trophy?: string | null;
}

/** Gemmes de la 1re victoire selon la difficulté (règle d'origine). */
export const CH_GEMS = [100, 150, 250];

/** Titres de profil d'origine, un par peuple (défi dur). */
const TITLES: Partial<Record<Faction, ChallengeTxt>> = {
    humains: { fr: 'Maître des archers', en: 'Master of Archers' },
    orcs: { fr: 'Gros bras', en: 'Big Arms' },
    squelettes: { fr: 'Grand nécromancien', en: 'Grand Necromancer' },
    elfes: { fr: 'Druide du conseil', en: 'Council Druid' },
    nains: { fr: 'Forgeron des runes', en: 'Runesmith' },
    demons: { fr: 'Seigneur des abîmes', en: 'Lord of the Abyss' },
    fees: { fr: 'Favori de la cour', en: 'Darling of the Court' },
    sauriens: { fr: 'Dompteur de crocos', en: 'Croc Tamer' },
    pirates: { fr: 'Capitaine fantôme', en: 'Ghost Captain' },
    dragons: { fr: 'Ami des dragons', en: 'Dragon Friend' },
};
/** Titre de profil d'origine d'un peuple (traduit), ou ''. */
export const titleOf = (f: Faction): string => {
    const t = TITLES[f];
    return t ? L(t.fr, t.en) : '';
};

/** Carte exclusive d'un peuple (src/cards/defis.ts). */
export const exclusiveOf = (f: Faction): string | null => DEFIS.find((c) => c.faction === f)?.id ?? null;

/**
 * Récompense d'origine d'un défi, selon sa difficulté : normal → gemmes ; moyen → gemmes + un pack du peuple ;
 * dur → gemmes + la carte exclusive du peuple + son titre de profil ; tous → un trophée. Les anciennes fiches (rewardCard,
 * rewardTitle) priment pour le défi dur.
 */
export function defaultReward(faction: Faction, diff: number, legacy?: ChallengeData): ChallengeRewardData {
    const hard = diff === 2;
    return {
        gems: CH_GEMS[diff] ?? 0,
        pack: diff === 1 ? faction : '',
        card: hard ? (legacy?.rewardCard ?? exclusiveOf(faction) ?? '') : '',
        title: hard ? (legacy?.rewardTitle ?? TITLES[faction] ?? { fr: '', en: '' }) : { fr: '', en: '' },
        // chaque défi donne un trophée (image du jeu art/web/tr_defi_<id>.webp, ou envoyée depuis l'admin)
        trophy: true,
    };
}

type Setup = (typeof CHALLENGE_DECKS)[string];

/**
 * Progression des défis du jeu, rendue explicite : le moyen se débloque après le normal du peuple, le dur après le
 * moyen. Un défi sans condition est ouvert d'emblée ; tout se change dans l'admin.
 */
for (const c of CHALLENGES) if (c.diff > 0 && c.after === undefined) c.after = `${c.faction}_${c.diff - 1}`;

/** Défis du code et leurs decks, tels qu'au chargement. */
const ORIGINAL_DEFS = new Map<string, ChallengeDef>(CHALLENGES.map((c) => [c.id, { ...c }]));
const ORIGINAL_SETUPS = new Map<string, Setup>(
    Object.entries(CHALLENGE_DECKS).map(([id, s]) => [id, structuredClone(s)]),
);
/** Objets des défis du code, dans leur ordre (gardés : le jeu les lit partout, même après un retrait). */
const CODE_DEFS = new Map<string, ChallengeDef>(CHALLENGES.map((c) => [c.id, c]));

/** Récompenses réglées dans l'admin (sinon : celle de la difficulté). */
const REWARDS = new Map<string, ChallengeRewardData>();

/** Ce que rapporte la 1re victoire d'un défi : réglage de l'admin, sinon règle de la difficulté. */
export function challengeRewardOf(c: ChallengeDef): ChallengeReward {
    const r = REWARDS.get(c.id) ?? defaultReward(c.faction, c.diff);
    const title = r.title.fr ? L(r.title.fr, r.title.en || r.title.fr) : '';
    return {
        gems: r.gems,
        pack: r.pack && FACTION[r.pack as Faction] ? (r.pack as Faction) : null,
        card: r.card && CARD_BY_ID[r.card] ? r.card : null,
        title: title || null,
        trophy: r.trophy ? challengeTrophyKey(c.id) : null,
    };
}

let state: ChallengeDatas = {};
let version = 0;

/** Fiches appliquées. */
export const challengeDataState = (): ChallengeDatas => state;
export const challengeDataVersion = (): number => version;

/** Identifiant d'un défi d'après sa place. */
export const challengeId = (faction: string, diff: number): string => `${faction}_${diff}`;

/**
 * Peuple d'un défi d'après son identifiant : « <peuple>_<0|1|2> » (défis du jeu) ou « <peuple>_c<n> » (défis créés
 * dans l'admin). La difficulté n'en fait pas partie : c'est un simple réglage de la fiche. null : identifiant mal formé.
 */
export function parseChallengeId(id: string): { faction: Faction } | null {
    const m = /^([a-z]+)_(?:[012]|c[1-9][0-9]{0,3})$/.exec(id);
    return m ? { faction: m[1] as Faction } : null;
}

/**
 * Identifiant libre pour un nouveau défi d'un peuple : « <peuple>_c<n> », premier numéro libre.
 *
 * @param taken  identifiants déjà pris (défis du jeu et fiches enregistrées)
 */
export function newChallengeId(faction: string, taken: Set<string>): string {
    let n = 1;
    while (taken.has(`${faction}_c${n}`)) n++;
    return `${faction}_c${n}`;
}

/** Défi du code (et non créé dans l'admin). */
export const isCodeChallenge = (id: string): boolean => ORIGINAL_DEFS.has(id);

/**
 * Fiche d'un défi tel qu'il est maintenant (pour l'éditer), ou une fiche neuve pour une place libre.
 *
 * @param id  « <peuple>_<difficulté>[_<n>] »
 */
export function challengeDataOf(id: string): ChallengeData {
    if (state[id]) {
        const d = structuredClone(state[id]);
        d.reward ??= defaultReward(d.faction, d.diff, d);
        return d;
    }
    const def = ORIGINAL_DEFS.get(id);
    const setup = ORIGINAL_SETUPS.get(id);
    if (def) {
        return {
            id,
            faction: def.faction,
            diff: def.diff,
            title: pairOf(def.title),
            desc: pairOf(def.desc),
            foe: def.foe,
            hero: setup?.hero ?? '',
            cards: [...(setup?.cards ?? [])],
            heart: Math.max(setup?.heart ?? 0, MIN_HEART[def.diff]),
            mana: setup?.mana ?? 0,
            noSpells: def.noSpells,
            after: def.after ?? '',
            reward: defaultReward(def.faction, def.diff),
        };
    }
    const faction = parseChallengeId(id)?.faction ?? ('humains' as Faction);
    const diff: Diff = 0;
    return {
        id,
        faction,
        diff,
        title: { fr: 'Nouveau défi', en: '' },
        desc: { fr: 'Une phrase d’ambiance.', en: '' },
        foe: '',
        hero: '',
        cards: [],
        heart: MIN_HEART[diff] ?? 6,
        mana: 0,
        // défi neuf : pas de trophée tant que son image n'est pas envoyée (interrupteur dans l'éditeur)
        reward: { ...defaultReward(faction, diff), trophy: false },
        created: true,
    };
}

/**
 * Applique un ensemble de fiches : chaque défi du code repart de son origine, les défis créés sont retirés, puis
 * chaque fiche s'applique. Les objets ChallengeDef gardent leur identité (le jeu les lit partout).
 */
export function applyChallengeData(datas: ChallengeDatas | null | undefined): void {
    const tr = (t: ChallengeTxt) => L(t.fr, t.en || t.fr);

    // retour à l'origine : défis du code tous présents, dans leur ordre, sans défi créé
    CHALLENGES.splice(0, CHALLENGES.length);
    for (const key of Object.keys(CHALLENGE_BY_ID)) delete CHALLENGE_BY_ID[key];
    for (const key of Object.keys(CHALLENGE_DECKS)) delete CHALLENGE_DECKS[key];
    for (const [id, def] of CODE_DEFS) {
        for (const key of Object.keys(def)) delete (def as unknown as Record<string, unknown>)[key];
        Object.assign(def, ORIGINAL_DEFS.get(id));
        CHALLENGES.push(def);
        CHALLENGE_BY_ID[id] = def;
        const setup = ORIGINAL_SETUPS.get(id);
        if (setup) CHALLENGE_DECKS[id] = structuredClone(setup);
    }
    REWARDS.clear();

    for (const d of Object.values(datas ?? {})) {
        if (!d || !FACTION[d.faction]) continue;
        let def = CHALLENGE_BY_ID[d.id];
        if (!def) {
            def = { id: d.id, faction: d.faction, diff: d.diff, title: '', desc: '', tags: [], foe: d.foe };
            insertInOrder(def);
        }
        Object.assign(def, {
            diff: d.diff,
            title: tr(d.title),
            desc: tr(d.desc),
            foe: d.foe,
            noSpells: d.noSpells || undefined,
            // fiche enregistrée avant l'option : la condition du jeu reste
            after: 'after' in d ? d.after || undefined : def.after,
        });
        CHALLENGE_DECKS[d.id] = {
            hero: d.hero,
            cards: [...d.cards],
            heart: d.heart,
            mana: d.mana,
            win: ORIGINAL_SETUPS.get(d.id)?.win ?? 0,
        };
        REWARDS.set(d.id, d.reward ?? defaultReward(d.faction, d.diff, d));
        // désactivé : plus dans la liste ni retrouvable, comme s'il n'existait pas
        if (d.disabled) {
            CHALLENGES.splice(CHALLENGES.indexOf(def), 1);
            delete CHALLENGE_BY_ID[d.id];
        }
    }

    state = structuredClone(datas ?? {});
    version++;
}

/** Range un défi créé après les défis de son peuple (par difficulté), sinon à la fin. */
function insertInOrder(def: ChallengeDef): void {
    const after = CHALLENGES.map((c) => c.faction === def.faction && c.diff < def.diff).lastIndexOf(true);
    const before = CHALLENGES.findIndex((c) => c.faction === def.faction && c.diff > def.diff);
    const at = before >= 0 ? before : after >= 0 ? after + 1 : CHALLENGES.length;
    CHALLENGES.splice(at, 0, def);
    CHALLENGE_BY_ID[def.id] = def;
}

// ---------- vérification d'une fiche envoyée par l'admin ----------

/** Récompense envoyée par l'admin : gemmes bornées, pack d'un peuple connu, carte connue, titre court. */
function checkReward(value: unknown): ChallengeRewardData {
    const raw = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
    const pack = String(raw.pack ?? '');
    if (pack && !FACTION[pack as Faction]) throw new Error('Pack offert : peuple inconnu.');
    const card = String(raw.card ?? '');
    if (card && !CARD_BY_ID[card]) throw new Error('Carte de récompense inconnue.');
    return {
        gems: int(raw.gems ?? 0, 'Gemmes', 0, 5000),
        pack,
        card,
        title: txt(raw.title, 'Titre de profil', 40, false),
        ...(raw.trophy === true ? { trophy: true } : {}),
    };
}

export type ChallengeCheck = { ok: true; challenge: ChallengeData } | { ok: false; error: string };

/** Texte bilingue : français obligatoire, longueur bornée. */
function txt(value: unknown, label: string, max: number, required = true): ChallengeTxt {
    const raw = (value ?? {}) as Record<string, unknown>;
    const fr = String(raw.fr ?? '').trim();
    const en = String(raw.en ?? '').trim();
    if (required && !fr) throw new Error(`${label} : le texte français est obligatoire.`);
    if (fr.length > max || en.length > max) throw new Error(`${label} : ${max} caractères au plus.`);
    return { fr, en };
}

/** Nombre entier dans ses bornes. */
function int(value: unknown, label: string, min: number, max: number): number {
    const n = Number(value);
    if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${label} : un entier de ${min} à ${max}.`);
    return n;
}

/**
 * La condition « gagner `after` avant » ferait-elle une boucle ? On remonte la chaîne des défis à gagner avant
 * (défis tels qu'ils sont appliqués) : si elle revient au défi `id`, aucun des défis de la boucle ne s'ouvrirait jamais.
 *
 * @param id     défi qu'on enregistre
 * @param after  défi à gagner avant lui
 */
function afterLoops(id: string, after: string): boolean {
    const seen = new Set<string>();
    for (let cur = after; cur; cur = CHALLENGE_BY_ID[cur]?.after ?? '') {
        if (cur === id) return true;
        if (seen.has(cur)) return false; // boucle déjà existante qui ne passe pas par ce défi
        seen.add(cur);
    }
    return false;
}

/**
 * Vérifie et nettoie une fiche de défi envoyée par l'admin.
 *
 * @param id     « <peuple>_<difficulté>[_<n>] » (place du défi)
 * @param input  fiche brute (JSON)
 */
export function checkChallengeData(id: string, input: unknown): ChallengeCheck {
    try {
        const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
        const place = parseChallengeId(id);
        if (!place || !FACTION[place.faction]) throw new Error('Place de défi inconnue.');
        const { faction } = place;
        const diff = int(raw.diff, 'Difficulté', 0, 2) as Diff;

        const foe = String(raw.foe ?? '');
        if (!HERO_BY_ID[foe]) throw new Error('Choisis le héros adverse.');
        const hero = String(raw.hero ?? '');
        if (HERO_BY_ID[hero]?.faction !== faction) throw new Error('Choisis un héros du peuple pour le joueur.');

        const cards = Array.isArray(raw.cards) ? raw.cards.map(String) : [];
        if (cards.length !== CONFIG.DECK_SIZE)
            throw new Error(`Le deck du joueur doit avoir ${CONFIG.DECK_SIZE} cartes (il en a ${cards.length}).`);
        const stray = cards.find((c) => CARD_BY_ID[c]?.faction !== faction);
        if (stray) throw new Error(`Carte hors du peuple ou inconnue : ${stray}.`);

        const challenge: ChallengeData = {
            id,
            faction,
            diff: diff as Diff,
            title: txt(raw.title, 'Titre', 60),
            desc: txt(raw.desc, 'Description', 200),
            foe,
            hero,
            cards,
            heart: int(raw.heart, 'Cœur de l’adversaire', 1, 60),
            mana: int(raw.mana, 'Lueur de l’adversaire', -5, 5),
        };
        if (raw.noSpells === true) challenge.noSpells = true;
        // toujours écrit, même vide : « aucune condition » remplace celle d'un défi du jeu
        const after = String(raw.after ?? '');
        if (after && (after === id || !parseChallengeId(after)))
            throw new Error('Défi à gagner avant : choix invalide.');
        if (afterLoops(id, after)) throw new Error('Défi à gagner avant : ce défi dépend déjà de celui-ci (boucle).');
        challenge.after = after;
        if (raw.disabled === true) challenge.disabled = true;
        if (!isCodeChallenge(id)) challenge.created = true;
        challenge.reward = checkReward(raw.reward);

        return { ok: true, challenge };
    } catch (e) {
        return { ok: false, error: (e as Error).message };
    }
}
