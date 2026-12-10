// Récompenses : à partir de ce que le jeu demande (« j'ai battu tel héros », « j'ai fini telle quête »), le serveur
// retrouve LUI-MÊME ce que ça rapporte, avec les mêmes règles que le jeu (modules partagés de src/).
// Le jeu ne dit jamais combien il gagne.
//
// Chaque récompense unique a une clé (« campaign:o_grok », « quest:d:2026-12-07:3 »…) notée dans user.claims :
// une clé déjà notée ne paie plus.

import { BOT_WIN_GEMS, WIN_GEMS } from '../../src/economy.ts';
import { campaignReward } from '../../src/game/campaign.ts';
import { CHALLENGE_BY_ID } from '../../src/challenges.ts';
import { rewardOf } from '../../src/game/challenges.ts';
import { chapterReward } from '../../src/game/faction-stories.ts';
import { dayQuests, rerolledQuest, weekQuests } from '../../src/game/quest-book.ts';
import { readSaveJson, SAVE_KEYS } from './save.mjs';

const DAY_MS = 86_400_000;

/**
 * @typedef {object} Reward
 * @property {string|null} key    Clé de la récompense unique (null : victoire ordinaire, payable à chaque fois).
 * @property {number} gems
 * @property {string[]} packs     Packs ajoutés aux packs en attente.
 * @property {string|null} card   Carte offerte.
 */

/**
 * Ce que rapporte une demande du jeu, ou null si elle ne correspond à rien de réel.
 *
 * @param {object} claim  { kind: 'win'|'botWin'|'campaign'|'challenge'|'story'|'quest', … }
 * @param {number} [now]
 * @returns {Reward|null}
 */
export function rewardFor(claim, now = Date.now()) {
    switch (claim?.kind) {
        case 'win':
            return { key: null, gems: WIN_GEMS, packs: [], card: null };
        case 'botWin':
            return { key: null, gems: BOT_WIN_GEMS, packs: [], card: null };
        case 'campaign':
            return campaignClaim(String(claim.hero ?? ''));
        case 'challenge':
            return challengeClaim(String(claim.id ?? ''));
        case 'story':
            return storyClaim(String(claim.chapter ?? ''));
        case 'quest':
            return questClaim(claim, now);
        default:
            return null;
    }
}

/** 1re victoire d'une étape de grande campagne (identifiant d'étape) : gemmes, paquets, et sa carte éventuelle. */
function campaignClaim(step) {
    const reward = campaignReward(step);

    return reward
        ? { key: `campaign:${step}`, gems: reward.gems ?? WIN_GEMS, packs: reward.packs, card: reward.card }
        : null;
}

/** 1re victoire d'un défi. */
function challengeClaim(id) {
    const challenge = Object.hasOwn(CHALLENGE_BY_ID, id) ? CHALLENGE_BY_ID[id] : null;
    if (!challenge) {
        return null;
    }

    const reward = rewardOf(challenge);

    return { key: `challenge:${id}`, gems: reward.gems, packs: reward.pack ? [reward.pack] : [], card: reward.card };
}

/** 1re victoire d'un chapitre d'histoire de faction. */
function storyClaim(chapter) {
    const reward = chapterReward(chapter);

    return reward
        ? { key: `story:${chapter}`, gems: reward.gems, packs: reward.pack ? [reward.pack] : [], card: reward.card }
        : null;
}

/**
 * Quête encaissée : on retire la quête de ce jour (ou de cette semaine) et de cette case, et on vérifie qu'il
 * s'agit bien de celle-là (ou de sa remplaçante, pour une quête du jour changée). La progression, elle, se passe
 * dans le jeu : le serveur ne peut que vérifier que la quête existe, qu'elle est payée une fois, au bon barème.
 */
function questClaim(claim, now) {
    const week = Boolean(claim.week);
    const period = String(claim.period ?? '');
    const index = Number(claim.index);

    if (!Number.isInteger(index) || index < 0 || !isPlausiblePeriod(period, week, now)) {
        return null;
    }

    const candidates = week ? [weekQuests(period)[index]] : [dayQuests(period)[index], rerolledQuest(period, index)];
    const quest = candidates.find((q) => q && sameQuest(q, claim));

    return quest
        ? { key: `quest:${week ? 'w' : 'd'}:${period}:${index}`, gems: quest.gems, packs: [], card: null }
        : null;
}

/** Même genre de quête, même peuple, même difficulté. */
function sameQuest(quest, claim) {
    return (
        quest.k === claim.k && (quest.f ?? null) === (claim.f ?? null) && Boolean(quest.hard) === Boolean(claim.hard)
    );
}

/**
 * Le jour (ou le lundi de la semaine) est-il plausible ? Le jeu compte en heure locale du joueur : on accepte
 * un jour d'écart avec le serveur, et pour une semaine, un lundi des 8 derniers jours.
 */
export function isPlausiblePeriod(period, week, now) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(period)) {
        return false;
    }

    const date = Date.parse(`${period}T00:00:00Z`);
    if (Number.isNaN(date)) {
        return false;
    }

    if (week) {
        return new Date(date).getUTCDay() === 1 && date <= now + DAY_MS && date >= now - 8 * DAY_MS;
    }

    return Math.abs(date - now) <= 2 * DAY_MS;
}

// ---------- reprise des récompenses déjà reçues avant que le serveur ne les note ----------

/**
 * Récompenses uniques déjà encaissées par le jeu avant cette version (lues dans la sauvegarde) :
 * elles ne doivent pas pouvoir être payées une 2e fois.
 *
 * @param {Record<string, string>|null|undefined} save
 * @returns {Record<string, string>} clé → date
 */
export function claimsFromSave(save) {
    const claims = {};
    const at = new Date(0).toISOString();
    const note = (key) => {
        claims[key] = at;
    };

    for (const key of [SAVE_KEYS.campaign, SAVE_KEYS.campaign2]) {
        const progress = readSaveJson(save, key, null);
        Object.keys(progress?.rewarded ?? {}).forEach((hero) => note(`campaign:${hero}`));
    }

    Object.keys(readSaveJson(save, SAVE_KEYS.challenges, null)?.won ?? {}).forEach((id) => note(`challenge:${id}`));
    Object.keys(readSaveJson(save, SAVE_KEYS.stories, null) ?? {}).forEach((chapter) => note(`story:${chapter}`));

    const collection = readSaveJson(save, SAVE_KEYS.collection, null);
    noteClaimedQuests(collection?.quests?.day, collection?.quests?.list, 'd', note);
    noteClaimedQuests(collection?.weekly?.week, collection?.weekly?.list, 'w', note);

    return claims;
}

function noteClaimedQuests(period, list, prefix, note) {
    if (typeof period !== 'string' || !Array.isArray(list)) {
        return;
    }

    list.forEach((quest, index) => {
        if (quest?.claimed) {
            note(`quest:${prefix}:${period}:${index}`);
        }
    });
}
