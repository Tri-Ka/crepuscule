// Mode Défi côté jeu : progression, défis ouverts, récompenses de la 1re victoire, titres de profil.
// Sauvegarde : localStorage « crepuscule.defis » (synchronisée avec le compte comme toutes les clés « crepuscule.* »).
//   - ouverture : sans condition, ou une fois gagné le défi choisi dans l'admin (isOpenBy) ;
//   - 1re victoire : récompense réglée dans l'admin, sinon celle de la difficulté (src/challenge-data.ts).
// Titre affiché sous le pseudo : « crepuscule.titre » (id du défi dur qui l'a donné), lu aussi par le serveur.

import { L } from '../i18n.ts';
import { allStories, storyWon } from './faction-stories.ts';
import { CAMPS, allBosses, allFoes, isBeaten, tr, type Foe } from './campaign.ts';
import { DEFIS } from '../cards/defis.ts';
import { CHALLENGES, CHALLENGE_BY_ID, MIN_HEART, type ChallengeDef } from '../challenges.ts';
import { CHALLENGE_DECKS } from '../challenge-decks.ts';
import { CH_GEMS, challengeRewardOf, exclusiveOf, titleOf, type ChallengeReward } from '../challenge-data.ts';
import type { Faction } from '../types.ts';
import { scheduleSync } from './account.ts';

const KEY = 'crepuscule.defis',
    TITLE_KEY = 'crepuscule.titre';
export { CH_GEMS };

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
    // sans condition : ouvert d'emblée ; défi requis disparu du jeu (désactivé, supprimé) : il ne bloque plus
    return !c.after || won(c.after) || !CHALLENGE_BY_ID[c.after];
}
/** Deck et réglages d'un défi (fabriqués par src/challenge-build.ts). */
export const setupOf = (id: string) => {
    const s = CHALLENGE_DECKS[id],
        c = CHALLENGE_BY_ID[id];
    return s && c ? { ...s, heart: Math.max(s.heart, MIN_HEART[c.diff]) } : s;
};
export { exclusiveOf, titleOf };

/** Titre de profil donné par un défi (réglé dans l'admin ; d'origine : celui du peuple, au défi dur), ou ''. */
const challengeTitle = (c: ChallengeDef): string => rewardOf(c).title ?? '';
/** Étapes des campagnes à royaumes qui donnent le titre de leur campagne (comme les chapitres d'histoire). */
const titleSteps = (): Foe[] => [...allFoes(), ...allBosses()].filter((f) => f.chapter.reward.title);
/** Titres gagnés (défis, chapitres et étapes remportés qui donnent un titre), en identifiant. */
export const myTitles = () => [
    ...CHALLENGES.filter((c) => challengeTitle(c) && isWon(c.id)).map((c) => c.id),
    ...allStories().flatMap((s) => s.chapters.filter((c) => c.reward.title && storyWon(c.id)).map((c) => c.id)),
    ...titleSteps()
        .filter((f) => isBeaten(f.id))
        .map((f) => f.id),
];
/** Titre choisi (id d'un défi dur gagné), ou null. */
/**
 * Ce titre de profil a-t-il été gagné ? (défi, chapitre d'histoire ou étape de campagne à royaumes qui donne un titre)
 * Pur : le jeu passe ses propres victoires, le serveur celles qu'il a notées.
 */
export function titleEarnedBy(
    id: string,
    challengeWon: (id: string) => boolean,
    chapterWon: (id: string) => boolean,
    stepWon: (id: string) => boolean = () => false,
): boolean {
    if (CHALLENGE_BY_ID[id]) return !!challengeTitle(CHALLENGE_BY_ID[id]) && challengeWon(id);
    if (titleSteps().some((f) => f.id === id)) return stepWon(id);
    return allStories().some((s) => s.chapters.some((c) => c.id === id && c.reward.title)) && chapterWon(id);
}
export function myTitle(): string | null {
    try {
        const t = localStorage.getItem(TITLE_KEY);
        return t && titleEarnedBy(t, isWon, storyWon, isBeaten) ? t : null;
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
export function titleText(id: string | null | undefined): string {
    const step = titleSteps().find((f) => f.id === id);
    if (step) return tr(CAMPS[step.camp]?.def.titleReward);

    return (
        allStories().find((s) => s.chapters.some((c) => c.id === id && c.reward.title))?.titleReward ??
        (id && CHALLENGE_BY_ID[id] ? challengeTitle(CHALLENGE_BY_ID[id]) : '')
    );
}

export type { ChallengeReward };
/** Ce que rapporte la 1re victoire d'un défi (réglé dans l'admin, sinon selon sa difficulté). */
export const rewardOf = (c: ChallengeDef): ChallengeReward => challengeRewardOf(c);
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
