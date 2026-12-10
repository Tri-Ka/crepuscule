// Économie du jeu, décidée par le serveur : achat et ouverture de packs, cadeau du jour, revente, récompenses.
// Le jeu demande, le serveur applique les règles partagées (src/economy.ts, domain/rewards.mjs) et renvoie le
// nouveau porte-monnaie. Chaque opération est notée dans le journal.

import { isPackKind, PACK_PRICE, rollPack, sellableCount, sellPrice } from '../../src/economy.ts';
import { CARD_BY_ID } from '../../src/cards/index.ts';
import { fail, ok } from '../domain/result.mjs';
import { botWinClaim } from '../domain/bot-game.mjs';
import { claimsFromSave, isPlausiblePeriod, rewardFor } from '../domain/rewards.mjs';
import {
    applyGame,
    dayKeyAt,
    readyQuest,
    refreshDay,
    refreshWeek,
    rerollIn,
    weekKeyAt,
} from '../../src/game/quest-book.ts';
import { bumpServerStat, statsOf } from '../domain/player-stats.mjs';
import { walletOf, writeWallet } from '../domain/wallet.mjs';
import { addTally } from '../../src/game/stats-core.ts';

/** @typedef {import('../domain/types.mjs').User} User */
/** @typedef {import('../domain/types.mjs').ServiceResult} ServiceResult */
/** @typedef {import('../domain/wallet.mjs').Wallet} Wallet */

/** Marqueur de la reprise unique des récompenses déjà reçues (comptes existants). */
const CLAIMS_MIGRATION_FLAG = '.migration-recompenses-v1';

/** Marqueur de la remise unique des légendaires de boss aux joueurs qui avaient déjà battu un boss final. */
const BOSS_CARDS_MIGRATION_FLAG = '.migration-cartes-boss-v1';

/** Légendaires des deux boss finals quand la migration a été écrite (figées : la migration ne joue qu'une fois). */
const BOSS_CARD = { x_eclipse: 'de_fil_eclipse', x_reflet: 'fe_eclat_reflet' };

const DAY_MS = 86_400_000;

export class EconomyService {
    /**
     * @param {object} deps
     * @param {import('../repositories/index.mjs').Repos} deps.repos
     */
    constructor({ repos }) {
        this.users = repos.users;
        this.events = repos.events;
        this.flags = repos.flags;
    }

    // ---------- packs ----------

    /**
     * Achète et ouvre un pack.
     *
     * @param {User} user
     * @param {{ kind?: unknown }} input
     * @returns {Promise<ServiceResult>}
     */
    async buyPack(user, { kind }) {
        if (!isPackKind(kind)) {
            return fail('pack_unknown');
        }

        const wallet = walletOf(user);
        if (wallet.gems < PACK_PRICE) {
            return fail('gems_missing');
        }

        wallet.gems -= PACK_PRICE;

        return this.#openPack(user, wallet, kind, { price: PACK_PRICE });
    }

    /**
     * Cadeau du jour : un pack mystère gratuit par jour (jour du joueur, « AAAA-MM-JJ »).
     * Le jour doit être proche de celui du serveur et plus récent que le dernier cadeau : au plus un par jour.
     *
     * @param {User} user
     * @param {{ day?: unknown }} input
     * @returns {Promise<ServiceResult>}
     */
    async openDailyGift(user, { day }) {
        const wallet = walletOf(user);

        if (!isPlausibleDay(day)) {
            return fail('day_invalid');
        }
        if (wallet.daily && String(day) <= wallet.daily) {
            return fail('daily_taken');
        }

        wallet.daily = String(day);

        return this.#openPack(user, wallet, 'mystere', { price: 0, daily: true });
    }

    /**
     * Ouvre un pack gagné (en attente dans la boutique).
     *
     * @param {User} user
     * @param {{ index?: unknown }} input
     * @returns {Promise<ServiceResult>}
     */
    async openPendingPack(user, { index }) {
        const wallet = walletOf(user);
        const position = Number(index);

        if (!Number.isInteger(position) || position < 0 || position >= wallet.pending.length) {
            return fail('pending_missing');
        }

        const [kind] = wallet.pending.splice(position, 1);

        return this.#openPack(user, wallet, kind, { price: 0, reward: true });
    }

    // ---------- revente ----------

    /**
     * Revend un exemplaire d'une carte (jamais le dernier).
     *
     * @param {User} user
     * @param {{ id?: unknown }} input
     * @returns {Promise<ServiceResult>}
     */
    async sell(user, { id }) {
        const card = String(id ?? '');
        const wallet = walletOf(user);

        if (!CARD_BY_ID[card] || sellableCount(card, wallet.owned) <= 0) {
            return fail('card_unsellable');
        }

        const price = sellPrice(card);
        wallet.owned[card] -= 1;
        wallet.gems += price;
        bumpServerStat(user, 'sold');

        await this.#store(user, wallet);
        this.events.log('sell', user.pseudo, { card, price, gemsAfter: wallet.gems });

        return ok({ ok: true, wallet });
    }

    // ---------- récompenses ----------

    /**
     * Encaisse une quête finie, demandée par le jeu.
     *
     * @param {User} user
     * @param {object} claim
     * @returns {Promise<ServiceResult>}
     */
    async claim(user, claim) {
        // les victoires sont payées par le serveur, qui a arbitré la partie (payBotWin, payOnlineWin) : jamais sur demande
        const reward = claim?.kind === 'quest' ? rewardFor(claim) : null;
        if (!reward) {
            return fail('reward_invalid');
        }

        this.#ensureClaims(user);

        if (reward.key && user.claims[reward.key]) {
            return fail('reward_taken');
        }

        // la quête doit être accomplie dans le carnet tenu par le serveur (il compte les parties qu'il arbitre)
        const wallet = walletOf(user);
        const quest = readyQuest(wallet, Boolean(claim.week), String(claim.period), Number(claim.index));
        if (!quest) {
            return fail('reward_invalid');
        }

        quest.claimed = true;
        this.#give(wallet, reward);
        bumpServerStat(user, 'quests');

        user.claims[reward.key] = new Date().toISOString();

        await this.#store(user, wallet);
        this.events.log('reward', user.pseudo, {
            claim: reward.key,
            ...describe(reward),
            gemsAfter: wallet.gems,
        });

        return ok({ ok: true, wallet, gems: reward.gems, card: reward.card });
    }

    // ---------- quêtes ----------

    /**
     * Carnet de quêtes du joueur, mis à son jour d'aujourd'hui (le jeu le reprend tel quel).
     *
     * @param {User} user
     * @returns {Promise<ServiceResult>}
     */
    async quests(user) {
        const wallet = walletOf(user);
        const now = Date.now();
        const changedDay = refreshDay(wallet, dayKeyAt(now, user.tz ?? 0));
        const changedWeek = refreshWeek(wallet, weekKeyAt(now, user.tz ?? 0));

        if (changedDay || changedWeek) {
            await this.#store(user, wallet);
        }

        return ok({ wallet });
    }

    /**
     * Partie finie, arbitrée par le serveur : sa progression est ajoutée aux quêtes et aux hauts faits du joueur.
     *
     * @param {User} user
     * @param {import('../../src/game/game-tally.ts').GameTally} tally  Partie rejouée (src/game/game-tally.ts).
     */
    async recordGame(user, tally) {
        const wallet = walletOf(user);
        const now = Date.now();

        applyGame(wallet, tally, dayKeyAt(now, user.tz ?? 0), weekKeyAt(now, user.tz ?? 0));
        addTally(statsOf(user), tally);
        await this.#store(user, wallet);
    }

    /**
     * Change une quête du jour pas encore commencée (une fois par jour).
     *
     * @param {User} user
     * @param {{ day?: unknown, index?: unknown }} input  Jour du joueur et case de la quête.
     * @returns {Promise<ServiceResult>}
     */
    async rerollQuest(user, { day, index }) {
        const period = String(day ?? '');
        const wallet = walletOf(user);

        if (!isPlausiblePeriod(period, false, Date.now()) || !rerollIn(wallet, period, Number(index))) {
            return fail('reward_invalid');
        }

        await this.#store(user, wallet);

        return ok({ ok: true, wallet });
    }

    /**
     * Victoire d'une partie en ligne (arbitrée par le serveur) : le vainqueur reçoit ses gemmes.
     *
     * @param {User} user
     */
    async payOnlineWin(user) {
        const reward = rewardFor({ kind: 'win' });
        const wallet = walletOf(user);

        this.#give(wallet, reward);
        await this.#store(user, wallet);
    }

    /**
     * Victoire contre l'ordinateur (partie jouée sur le serveur) : récompense de 1re victoire du chapitre, du héros de
     * campagne ou du défi, sinon les gemmes d'une victoire ordinaire (rien pour un adversaire de campagne déjà battu).
     *
     * @param {User} user
     * @param {import('../domain/bot-game.mjs').BotStart} start
     * @returns {Promise<object|null>} Ce qui a été payé (gems, card, packs) et le porte-monnaie qui en résulte.
     */
    async payBotWin(user, start) {
        const claim = botWinClaim(start, this.claimsOf(user));
        const reward = claim ? rewardFor(claim) : null;
        if (!reward) {
            return null;
        }

        const wallet = walletOf(user);
        this.#give(wallet, reward);

        if (reward.key) {
            user.claims[reward.key] = new Date().toISOString();
        }

        await this.#store(user, wallet);
        this.events.log('reward', user.pseudo, {
            claim: reward.key ?? 'win',
            ...describe(reward),
            gemsAfter: wallet.gems,
        });

        return { gems: reward.gems, card: reward.card, packs: reward.packs, wallet };
    }

    /**
     * Récompenses uniques déjà touchées par ce joueur (clé → date).
     *
     * @param {User} user
     * @returns {Record<string, string>}
     */
    claimsOf(user) {
        this.#ensureClaims(user);

        return user.claims;
    }

    // ---------- comptes existants ----------

    /**
     * Une seule fois : note pour chaque compte les récompenses uniques déjà reçues avant cette version
     * (lues dans sa sauvegarde), pour qu'elles ne soient pas payées une 2e fois. Ajoute un champ, ne retire rien.
     */
    async migrateOnce() {
        await this.#noteOldClaims();
        await this.#giveBossCardsToPastWinners();
    }

    /** Récompenses uniques déjà reçues avant que le serveur ne les note. */
    async #noteOldClaims() {
        if (await this.flags.has(CLAIMS_MIGRATION_FLAG)) {
            return;
        }

        for (const user of await this.users.list()) {
            if (!user.claims) {
                user.claims = claimsFromSave(user.save);
                await this.users.save(user);
            }
        }

        await this.flags.set(CLAIMS_MIGRATION_FLAG);
    }

    /**
     * Un joueur qui avait battu un boss final avant que sa légendaire n'existe la reçoit maintenant.
     * On ajoute seulement : aucune carte ni gemme n'est retirée.
     */
    async #giveBossCardsToPastWinners() {
        if (await this.flags.has(BOSS_CARDS_MIGRATION_FLAG)) {
            return;
        }

        for (const user of await this.users.list()) {
            const cards = bossCardsWon(user);
            if (!cards.length) {
                continue;
            }

            const wallet = walletOf(user);
            cards.forEach((card) => this.#give(wallet, { gems: 0, packs: [], card }));
            await this.#store(user, wallet);
            this.events.log('reward', user.pseudo, { claim: 'migration-cartes-boss', cards });
        }

        await this.flags.set(BOSS_CARDS_MIGRATION_FLAG);
    }

    // ---------- aides internes ----------

    /** Tire un pack, l'ajoute au porte-monnaie, enregistre et note l'ouverture. */
    async #openPack(user, wallet, kind, { price, daily = false, reward = false }) {
        const cards = rollPack(kind, wallet.owned);

        // hauts faits : comme le jeu, les packs achetés et le cadeau du jour (pas ceux gagnés en récompense)
        if (!reward) {
            bumpServerStat(user, 'packs');
        }
        if (daily) {
            bumpServerStat(user, 'daily');
        }

        await this.#store(user, wallet);
        this.events.log('pack', user.pseudo, {
            kind,
            price,
            ...(daily ? { daily: true } : {}),
            ...(reward ? { reward: true } : {}),
            cards: cards.map((card) => ({ id: card.id, rarity: card.rarity, isNew: card.isNew })),
            gemsAfter: wallet.gems,
        });

        return ok({ ok: true, wallet, cards });
    }

    /** Ajoute une récompense au porte-monnaie. */
    #give(wallet, reward) {
        wallet.gems += reward.gems;
        wallet.pending.push(...reward.packs);

        if (reward.card && CARD_BY_ID[reward.card]) {
            wallet.owned[reward.card] = Math.max(1, wallet.owned[reward.card] ?? 0);
        }
    }

    /** Écrit le porte-monnaie dans la sauvegarde du compte et enregistre le compte. */
    async #store(user, wallet) {
        const stats = statsOf(user);
        stats.maxGems = Math.max(stats.maxGems, wallet.gems);

        writeWallet(user, wallet);
        await this.users.save(user);
    }

    /** Compte jamais passé par la reprise (ex. créé pendant) : ses récompenses déjà reçues sont lues maintenant. */
    #ensureClaims(user) {
        user.claims ??= claimsFromSave(user.save);
    }
}

/**
 * Le jour du joueur est-il plausible (au plus 2 jours d'écart avec le serveur, fuseaux horaires compris) ?
 *
 * @param {unknown} day
 */
function isPlausibleDay(day) {
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) {
        return false;
    }

    const date = Date.parse(`${day}T00:00:00Z`);

    return !Number.isNaN(date) && Math.abs(date - Date.now()) <= 2 * DAY_MS;
}

/**
 * Légendaires de boss que ce joueur a gagnées (boss final battu) mais ne possède pas encore.
 *
 * @param {User} user
 * @returns {string[]}
 */
function bossCardsWon(user) {
    const claims = user.claims ?? claimsFromSave(user.save);
    const owned = walletOf(user).owned;

    return Object.entries(BOSS_CARD)
        .filter(([boss, card]) => claims[`campaign:${boss}`] && !owned[card])
        .map(([, card]) => card);
}

/** Résumé d'une récompense pour le journal (sans les champs vides). */
function describe(reward) {
    return {
        gems: reward.gems,
        ...(reward.packs.length ? { packs: reward.packs } : {}),
        ...(reward.card ? { card: reward.card } : {}),
    };
}
