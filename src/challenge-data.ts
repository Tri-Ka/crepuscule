// Défis modifiés ou créés dans l'espace admin, appliqués par-dessus src/challenges.ts et src/challenge-decks.ts.
//
// Un défi est rangé à sa place « <peuple>_<difficulté> » (0 normal, 1 moyen, 2 dur) : le moyen s'ouvre une fois le
// normal du même peuple gagné, le dur une fois le moyen gagné. Un défi désactivé disparaît pour les joueurs (comme s'il
// n'existait pas) et n'empêche plus d'ouvrir le suivant. Rien n'est effacé : les victoires déjà notées restent.
//
// Les fiches vivent sur le serveur (DATA_DIR/cards/challenges.json) et arrivent avec les cartes modifiées
// (GET api/cards), avant que Phaser ne démarre.

import { CARD_BY_ID } from './cards/index.ts';
import { CHALLENGE_DECKS } from './challenge-decks.ts';
import { CHALLENGES, CHALLENGE_BY_ID, MIN_HEART, type ChallengeDef, type Diff } from './challenges.ts';
import { FACTION } from './factions.ts';
import { HERO_BY_ID } from './heroes.ts';
import { L, pairOf } from './i18n.ts';
import type { Faction } from './types.ts';
import { CONFIG } from './config.ts';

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
    /** Défi dur : carte exclusive donnée à la 1re victoire, et titre de profil. */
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

type Setup = (typeof CHALLENGE_DECKS)[string];

/** Défis du code et leurs decks, tels qu'au chargement. */
const ORIGINAL_DEFS = new Map<string, ChallengeDef>(CHALLENGES.map((c) => [c.id, { ...c }]));
const ORIGINAL_SETUPS = new Map<string, Setup>(
    Object.entries(CHALLENGE_DECKS).map(([id, s]) => [id, structuredClone(s)]),
);
/** Objets des défis du code, dans leur ordre (gardés : le jeu les lit partout, même après un retrait). */
const CODE_DEFS = new Map<string, ChallengeDef>(CHALLENGES.map((c) => [c.id, c]));

/** Récompenses du défi dur choisies dans l'admin (sinon : celles du code, par peuple). */
const REWARD_CARD = new Map<string, string>();
const REWARD_TITLE = new Map<string, string>();

let state: ChallengeDatas = {};
let version = 0;

/** Fiches appliquées. */
export const challengeDataState = (): ChallengeDatas => state;
export const challengeDataVersion = (): number => version;

/** Carte exclusive choisie dans l'admin pour un défi dur (undefined : celle du code). */
export const rewardCardOf = (id: string): string | undefined => REWARD_CARD.get(id);
/** Titre de profil choisi dans l'admin pour un défi dur (undefined : celui du code). */
export const rewardTitleOf = (id: string): string | undefined => REWARD_TITLE.get(id);

/** Identifiant d'un défi d'après sa place. */
export const challengeId = (faction: string, diff: number): string => `${faction}_${diff}`;

/** Défi du code (et non créé dans l'admin). */
export const isCodeChallenge = (id: string): boolean => ORIGINAL_DEFS.has(id);

/**
 * Fiche d'un défi tel qu'il est maintenant (pour l'éditer), ou une fiche neuve pour une place libre.
 *
 * @param id  « <peuple>_<difficulté> »
 */
export function challengeDataOf(id: string): ChallengeData {
    if (state[id]) return structuredClone(state[id]);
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
        };
    }
    const [faction, diff] = [id.slice(0, id.lastIndexOf('_')), Number(id.slice(id.lastIndexOf('_') + 1))];
    return {
        id,
        faction: faction as Faction,
        diff: diff as Diff,
        title: { fr: 'Nouveau défi', en: '' },
        desc: { fr: 'Une phrase d’ambiance.', en: '' },
        foe: '',
        hero: '',
        cards: [],
        heart: MIN_HEART[diff] ?? 6,
        mana: 0,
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
    REWARD_CARD.clear();
    REWARD_TITLE.clear();

    for (const d of Object.values(datas ?? {})) {
        if (!d || !FACTION[d.faction]) continue;
        let def = CHALLENGE_BY_ID[d.id];
        if (!def) {
            def = { id: d.id, faction: d.faction, diff: d.diff, title: '', desc: '', tags: [], foe: d.foe };
            insertInOrder(def);
        }
        Object.assign(def, { title: tr(d.title), desc: tr(d.desc), foe: d.foe, noSpells: d.noSpells || undefined });
        CHALLENGE_DECKS[d.id] = {
            hero: d.hero,
            cards: [...d.cards],
            heart: d.heart,
            mana: d.mana,
            win: ORIGINAL_SETUPS.get(d.id)?.win ?? 0,
        };
        if (d.rewardCard) REWARD_CARD.set(d.id, d.rewardCard);
        if (d.rewardTitle?.fr) REWARD_TITLE.set(d.id, tr(d.rewardTitle));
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
 * Vérifie et nettoie une fiche de défi envoyée par l'admin.
 *
 * @param id     « <peuple>_<difficulté> » (place du défi)
 * @param input  fiche brute (JSON)
 */
export function checkChallengeData(id: string, input: unknown): ChallengeCheck {
    try {
        const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
        const cut = id.lastIndexOf('_');
        const faction = id.slice(0, cut) as Faction;
        const diff = Number(id.slice(cut + 1));
        if (!FACTION[faction] || ![0, 1, 2].includes(diff)) throw new Error('Place de défi inconnue.');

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
        if (raw.disabled === true) challenge.disabled = true;
        if (!isCodeChallenge(id)) challenge.created = true;
        if (diff === 2) {
            const card = String(raw.rewardCard ?? '');
            if (card) {
                if (!CARD_BY_ID[card]) throw new Error('Carte de récompense inconnue.');
                challenge.rewardCard = card;
            }
            const title = txt(raw.rewardTitle, 'Titre de profil', 40, false);
            if (title.fr) challenge.rewardTitle = title;
        }

        return { ok: true, challenge };
    } catch (e) {
        return { ok: false, error: (e as Error).message };
    }
}
