// Parties contre l'ordinateur : quel adversaire le joueur a le droit d'affronter, et ce que rapporte la victoire.
// La partie elle-même est créée par src/game/bot-game.ts (le même code que le jeu hors ligne).

import { CHALLENGE_BY_ID } from '../../src/challenges.ts';
import { foeOf, isUnlockedBy } from '../../src/game/campaign.ts';
import { isOpenBy } from '../../src/game/challenges.ts';
import { storyChapter, storyForChapter, storyHeroFits, storyOpenBy } from '../../src/game/faction-stories.ts';
import { HERO_BY_ID } from '../../src/heroes.ts';

/**
 * @typedef {object} BotStart  Mode demandé par le jeu (une seule des trois clés, ou aucune pour une partie libre).
 * @property {string} [campaign]   Héros de campagne, ou chapitre d'histoire de faction.
 * @property {string} [challenge]  Défi.
 * @property {string} [opp]        Partie libre : héros adverse choisi.
 */

/**
 * Ne garde que ce qui sert dans la demande du jeu (des chaînes, rien d'autre).
 *
 * @param {object} input
 * @returns {BotStart}
 */
export function readBotStart(input) {
    const start = {};

    for (const key of ['campaign', 'challenge', 'opp']) {
        if (typeof input?.[key] === 'string' && input[key]) {
            start[key] = input[key].slice(0, 60);
        }
    }

    return start;
}

/**
 * Mode de jeu, pour le journal et les récompenses.
 *
 * @param {BotStart} start
 * @returns {'histoire'|'campagne'|'défi'|'libre'}
 */
export function botMode(start) {
    if (start.challenge) {
        return 'défi';
    }
    if (start.campaign) {
        return storyChapter(start.campaign) ? 'histoire' : 'campagne';
    }

    return 'libre';
}

/**
 * Pourquoi cette partie est refusée, ou null. Ce sont les règles d'ouverture du jeu lui-même (isOpenBy,
 * storyOpenBy, isUnlockedBy…) ; « déjà gagné » se lit dans les récompenses notées par le serveur (user.claims).
 *
 * @param {BotStart} start
 * @param {string} hero          Héros du joueur.
 * @param {Record<string, string>} claims
 * @returns {'unknown'|'locked'|'hero'|null}
 */
export function botStartProblem(start, hero, claims) {
    const won = (prefix) => (id) => Boolean(claims[`${prefix}:${id}`]);

    if (start.challenge) {
        const challenge = Object.hasOwn(CHALLENGE_BY_ID, start.challenge) ? CHALLENGE_BY_ID[start.challenge] : null;

        return !challenge ? 'unknown' : isOpenBy(challenge, won('challenge')) ? null : 'locked';
    }

    const story = start.campaign ? storyForChapter(start.campaign) : null;
    if (story) {
        const index = story.chapters.findIndex((chapter) => chapter.id === start.campaign);

        if (!storyOpenBy(story, index, won('story'))) {
            return 'locked';
        }
        return storyHeroFits(story, HERO_BY_ID[hero]) ? null : 'hero';
    }

    if (start.campaign) {
        return !foeOf(start.campaign) ? 'unknown' : isUnlockedBy(start.campaign, won('campaign')) ? null : 'locked';
    }

    return start.opp && !HERO_BY_ID[start.opp] ? 'unknown' : null;
}

/**
 * Récompense à demander pour une victoire (lue par rewardFor, domain/rewards.mjs).
 * Une récompense unique déjà touchée ne rapporte rien, sauf un défi rejoué : une victoire de bataille classique.
 *
 * @param {BotStart} start
 * @param {Record<string, string>} claims
 * @returns {object|null}  La demande de récompense, ou null : rien à payer.
 */
export function botWinClaim(start, claims) {
    switch (botMode(start)) {
        case 'histoire':
            return claims[`story:${start.campaign}`] ? null : { kind: 'story', chapter: start.campaign };
        case 'campagne':
            return claims[`campaign:${start.campaign}`] ? null : { kind: 'campaign', hero: start.campaign };
        case 'défi':
            return claims[`challenge:${start.challenge}`]
                ? { kind: 'botWin' }
                : { kind: 'challenge', id: start.challenge };
        default:
            return { kind: 'botWin' };
    }
}
