// Mode Défi côté jeu : progression, défis ouverts, récompenses de la 1re victoire, titres de profil.
// Sauvegarde : localStorage « crepuscule.defis » (synchronisée avec le compte comme toutes les clés « crepuscule.* »).
//   - normal ouvert d'office ; moyen une fois le normal du même peuple gagné ; dur une fois le moyen gagné ;
//   - 1re victoire : normal → CH_GEMS[0] gemmes ; moyen → gemmes + 1 pack du peuple ; dur → gemmes + la carte
//     exclusive du peuple (src/cards/defis.ts) + un titre de profil.
// Titre affiché sous le pseudo : « crepuscule.titre » (id du défi dur qui l'a donné), lu aussi par le serveur.

import { L } from '../i18n.ts';
import { allStories, storyWon } from './faction-stories.ts';
import { DEFIS } from '../cards/defis.ts';
import { CHALLENGES, CHALLENGE_BY_ID, MIN_HEART, type ChallengeDef } from '../challenges.ts';
import { CHALLENGE_DECKS } from '../challenge-decks.ts';
import { rewardCardOf, rewardTitleOf } from '../challenge-data.ts';
import type { Faction } from '../types.ts';
import { scheduleSync } from './account.ts';

const KEY = 'crepuscule.defis',
    TITLE_KEY = 'crepuscule.titre';
export const CH_GEMS = [100, 150, 250];

interface Progress {
    won: Record<string, string>;
}
function load(): Progress {
    try {
        const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Progress | null;
        if (p && p.won) return p;
    } catch {
        /* ignoré */
    }
    return { won: {} };
}
function save(p: Progress) {
    try {
        localStorage.setItem(KEY, JSON.stringify(p));
    } catch {
        /* ignoré */
    }
    scheduleSync();
}

export const isWon = (id: string) => !!load().won[id];
export const wonCount = () => CHALLENGES.filter((c) => isWon(c.id)).length;
export const isOpen = (c: ChallengeDef) => isOpenBy(c, isWon);
/** Même règle, avec « déjà gagné ? » fourni par l'appelant (le serveur lit ses propres notes). */
export function isOpenBy(c: ChallengeDef, won: (id: string) => boolean) {
    const previous = `${c.faction}_${c.diff - 1}`;
    // défi précédent absent (désactivé dans l'admin, ou jamais créé) : il ne bloque pas
    return c.diff === 0 || won(previous) || !CHALLENGE_BY_ID[previous];
}
/** Deck et réglages d'un défi (fabriqués par src/challenge-build.ts). */
export const setupOf = (id: string) => {
    const s = CHALLENGE_DECKS[id],
        c = CHALLENGE_BY_ID[id];
    return s && c ? { ...s, heart: Math.max(s.heart, MIN_HEART[c.diff]) } : s;
};
/** Carte exclusive d'un peuple. */
export const exclusiveOf = (f: Faction): string | null => DEFIS.find((c) => c.faction === f)?.id ?? null;

/** Titres de profil, un par peuple (défi dur). */
const TITLES: Partial<Record<Faction, string>> = {
    humains: L('Maître des archers', 'Master of Archers'),
    orcs: L('Gros bras', 'Big Arms'),
    squelettes: L('Grand nécromancien', 'Grand Necromancer'),
    elfes: L('Druide du conseil', 'Council Druid'),
    nains: L('Forgeron des runes', 'Runesmith'),
    demons: L('Seigneur des abîmes', 'Lord of the Abyss'),
    fees: L('Favori de la cour', 'Darling of the Court'),
    sauriens: L('Dompteur de crocos', 'Croc Tamer'),
    pirates: L('Capitaine fantôme', 'Ghost Captain'),
    dragons: L('Ami des dragons', 'Dragon Friend'),
};
export const titleOf = (f: Faction) => TITLES[f] ?? '';

/** Titre de profil donné par un défi dur : celui choisi dans l'admin, sinon celui du peuple. */
const challengeTitle = (c: ChallengeDef): string => rewardTitleOf(c.id) ?? titleOf(c.faction);
/** Titres gagnés (défis durs remportés), en id de défi. */
export const myTitles = () => [
    ...CHALLENGES.filter((c) => c.diff === 2 && isWon(c.id)).map((c) => c.id),
    ...allStories().flatMap((s) => s.chapters.filter((c) => c.reward.title && storyWon(c.id)).map((c) => c.id)),
];
/** Titre choisi (id d'un défi dur gagné), ou null. */
/**
 * Ce titre de profil a-t-il été gagné ? (défi difficile, ou chapitre d'histoire qui donne un titre)
 * Pur : le jeu passe ses propres victoires, le serveur celles qu'il a notées.
 */
export function titleEarnedBy(
    id: string,
    challengeWon: (id: string) => boolean,
    chapterWon: (id: string) => boolean,
): boolean {
    if (CHALLENGE_BY_ID[id]) return CHALLENGE_BY_ID[id].diff === 2 && challengeWon(id);
    return allStories().some((s) => s.chapters.some((c) => c.id === id && c.reward.title)) && chapterWon(id);
}
export function myTitle(): string | null {
    try {
        const t = localStorage.getItem(TITLE_KEY);
        return t && titleEarnedBy(t, isWon, storyWon) ? t : null;
    } catch {
        return null;
    }
}
export function setTitle(id: string | null) {
    try {
        if (id) localStorage.setItem(TITLE_KEY, id);
        else localStorage.removeItem(TITLE_KEY);
    } catch {
        /* ignoré */
    }
    scheduleSync();
}
/** Texte d'un titre (id de défi dur), ou '' si inconnu. */
export const titleText = (id: string | null | undefined) =>
    allStories().find((s) => s.chapters.some((c) => c.id === id && c.reward.title))?.titleReward ??
    (id && CHALLENGE_BY_ID[id]?.diff === 2 ? challengeTitle(CHALLENGE_BY_ID[id]) : '');

export interface ChallengeReward {
    gems: number;
    pack: Faction | null;
    card: string | null;
    title: string | null;
}
/** Ce que rapporte la 1re victoire d'un défi. */
export function rewardOf(c: ChallengeDef): ChallengeReward {
    return {
        gems: CH_GEMS[c.diff],
        pack: c.diff === 1 ? c.faction : null,
        card: c.diff === 2 ? (rewardCardOf(c.id) ?? exclusiveOf(c.faction)) : null,
        title: c.diff === 2 ? challengeTitle(c) || null : null,
    };
}
/** Victoire : notée ; rend la récompense si c'est la première fois, sinon null. Le titre est posé ici ; gemmes,
 *  pack et carte sont encaissés par l'écran de fin de partie (claimReward : en ligne, c'est le serveur qui les donne). */
export function winChallenge(id: string): ChallengeReward | null {
    const c = CHALLENGE_BY_ID[id];
    if (!c) return null;
    const p = load();
    if (p.won[id]) return null;
    p.won[id] = new Date().toISOString();
    save(p);
    const r = rewardOf(c);
    if (r.title && !myTitle()) setTitle(id);
    return r;
}
